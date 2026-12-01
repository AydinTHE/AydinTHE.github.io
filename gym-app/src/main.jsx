import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CloudOff } from 'lucide-react';
import Auth from './Auth.jsx';
import { History, Progress, Train } from './Dashboard.jsx';
import Workout from './Workout.jsx';
import { collections, connectBackend, readDraft, readLocal, sortRoutines, sortWorkouts, writeDraft, writeLocal } from './storage.js';
import { availableExercises, completedWorkout, makeDraft, starterRoutines } from './training.js';
import { Empty, Shell } from './ui.jsx';
import './styles.css';

function TrainingApp({ client, user, signOut }) {
  const owner = user?.id ?? 'guest';
  const repository = useMemo(() => collections(client, user?.id), [client, user?.id]);
  const [workouts, setWorkouts] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [draft, setDraft] = useState(() => readDraft(owner));
  const [page, setPage] = useState('train');
  const [editing, setEditing] = useState(() => Boolean(readDraft(owner)));
  const [load, setLoad] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [draftWarning, setDraftWarning] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([repository.workouts.list(), repository.routines.list()]).then(([workoutList, routineList]) => {
      if (!active) return;
      setWorkouts(workoutList);
      setRoutines(routineList);
      setLoad('ready');
    }).catch(() => { if (active) setLoad('error'); });
    return () => { active = false; };
  }, [repository, attempt]);

  function navigate(next) {
    setPage(next);
    if (next === 'train') setEditing(false);
    window.scrollTo(0, 0);
  }

  function update(next) {
    setDraft(next);
    try {
      writeDraft(owner, next);
      setDraftWarning('');
    } catch {
      setDraftWarning('This browser could not save the draft. Keep this tab open until you finish your workout.');
    }
  }

  function start(routine) {
    setFeedback(null);
    update(makeDraft(routine, workouts));
    setEditing(true);
    window.scrollTo(0, 0);
  }

  async function finish() {
    if (busy) return;
    const record = completedWorkout(draft);
    if (!record.exercises.length) return;
    setBusy(true);
    setFeedback(null);
    try {
      await repository.workouts.save(record);
      setWorkouts((previous) => [record, ...previous.filter((item) => item.id !== record.id)].sort(sortWorkouts));
      update(null);
      setEditing(false);
      navigate('history');
      setFeedback({ text: 'Workout saved.' });
    } catch {
      setFeedback({ text: 'Could not save the workout. Your draft is still open. Try again.', error: true });
    } finally {
      setBusy(false);
    }
  }

  async function saveRoutine(name) {
    if (busy) return false;
    const original = routines.find((routine) => routine.name.toLowerCase() === name.toLowerCase());
    const routine = {
      id: original?.id ?? crypto.randomUUID(),
      name, updatedAt: new Date().toISOString(),
      exercises: draft.exercises.map(({ id, name: exerciseName, bodyweight }) => ({ id, name: exerciseName, bodyweight })),
    };
    setBusy(true);
    setFeedback(null);
    try {
      await repository.routines.save(routine);
      setRoutines((previous) => [routine, ...previous.filter((item) => item.id !== routine.id)].sort(sortRoutines));
      setFeedback({ text: 'Routine saved.' });
      return true;
    } catch {
      setFeedback({ text: 'Could not save the routine. Try again.', error: true });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function removeWorkout(id) {
    await repository.workouts.remove(id);
    setWorkouts((previous) => previous.filter((item) => item.id !== id));
    setFeedback(null);
  }

  async function removeRoutine(id) {
    await repository.routines.remove(id);
    setRoutines((previous) => previous.filter((item) => item.id !== id));
  }

  const allRoutines = [...routines, ...starterRoutines];

  return <Shell page={page} navigate={(next) => { setFeedback(null); navigate(next); }} guest={!user} email={user?.email} signOut={signOut}>
    {load === 'loading' && <p className="loading" role="status">Loading your training log.</p>}
    {load === 'error' && <Empty icon={CloudOff} title="Could not open your training log" action={<button className="button secondary" onClick={() => { setLoad('loading'); setAttempt(attempt + 1); }}>Try again</button>}>Check your connection and try again.</Empty>}
    {load === 'ready' && <>
      {draftWarning && <p className="feedback error" role="alert">{draftWarning}</p>}
      {page === 'train' && (draft && editing
        ? <Workout draft={draft} workouts={workouts} catalog={availableExercises(workouts, allRoutines)} update={update} finish={finish} discard={() => { update(null); setEditing(false); setFeedback(null); }} saveRoutine={saveRoutine} busy={busy} feedback={feedback} />
        : <Train workouts={workouts} routines={allRoutines} draft={draft} start={start} resume={() => { setEditing(true); window.scrollTo(0, 0); }} viewHistory={() => navigate('history')} removeRoutine={removeRoutine} />)}
      {page === 'history' && <>
        {feedback && <p className="feedback success" role="status">{feedback.text}</p>}
        <History workouts={workouts} goTrain={() => navigate('train')} removeWorkout={removeWorkout} />
      </>}
      {page === 'progress' && <Progress workouts={workouts} goTrain={() => navigate('train')} />}
    </>}
  </Shell>;
}

function App() {
  const [backend, setBackend] = useState({});
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const [configError, setConfigError] = useState('');
  const [guest, setGuest] = useState(() => readLocal('guest.active', false));

  function toggleGuest(active) {
    try { writeLocal('guest.active', active); } catch { /* Storage may be unavailable. */ }
    setGuest(active);
  }

  useEffect(() => {
    let active = true;
    let subscription;
    connectBackend().then((setup) => {
      if (!active) return;
      setBackend(setup);
      if (!setup.client) { setLoading(false); return; }
      subscription = setup.client.auth.onAuthStateChange((event, nextSession) => {
        if (!active) return;
        if (event === 'PASSWORD_RECOVERY') setRecovering(true);
        if (event === 'SIGNED_OUT') setRecovering(false);
        if (nextSession) toggleGuest(false);
        setSession(nextSession);
        setLoading(false);
      }).data.subscription;
    }).catch(() => {
      if (!active) return;
      setConfigError('Accounts are unavailable right now. Guest mode is available.');
      setLoading(false);
    });
    return () => { active = false; subscription?.unsubscribe(); };
  }, []);

  async function signOut() {
    if (!session) { toggleGuest(false); return; }
    const { error } = await backend.client.auth.signOut({ scope: 'local' });
    if (error) {
      setConfigError('Could not sign out. Check your connection and try again.');
      return;
    }
    setConfigError('');
  }

  if (loading || recovering || (!session && !guest)) return <Auth backend={backend} configError={configError} loading={loading} recovering={recovering} finishRecovery={() => setRecovering(false)} onGuest={() => toggleGuest(true)} />;
  return <>{configError && session && <p className="global-feedback feedback error" role="alert">{configError}</p>}<TrainingApp key={session?.user.id ?? 'guest'} client={backend.client} user={session?.user} signOut={signOut} /></>;
}

createRoot(document.getElementById('root')).render(<App />);
