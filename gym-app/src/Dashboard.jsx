import { useState } from 'react';
import { Activity, BarChart3, CalendarDays, ClipboardList, Dumbbell, Play, Trash2 } from 'lucide-react';
import { formatSet, fullDate, number, progressPoints, shortDate } from './training.js';
import { Empty, Modal, StartButton, TrainingChart } from './ui.jsx';

const countSets = (workout) => workout.exercises.reduce((sum, movement) => sum + movement.sets.length, 0);

export function Train({ workouts, routines, draft, start, resume, viewHistory, removeRoutine }) {
  const [selected, setSelected] = useState(null);

  return <>
    <div className="page-header"><div><p className="eyebrow">{fullDate(new Date())}</p><h1>Train</h1><p>Start a session and log the work you put in.</p></div></div>
    {draft ? <section className="train-hero"><div><span className="subtle"><span className="active-dot" /> In progress</span><h2>{draft.name}</h2><p>{draft.exercises.length} {draft.exercises.length === 1 ? 'exercise' : 'exercises'} in this session</p></div><button type="button" className="button primary" onClick={resume}><Play size={18} />Resume workout</button></section>
      : <section className="train-hero"><div><span className="subtle"><Activity size={16} /> Quick start</span><h2>Start from scratch</h2><p>Build a session one exercise at a time.</p></div><StartButton onClick={() => start()} /></section>}

    <section className="dashboard-section">
      <div className="section-heading"><h2>Routines</h2></div>
      <div className="routine-grid">
        {routines.map((routine) => <article className="panel routine-card" key={routine.id}>
          <div className="section-heading"><span className="routine-icon"><Dumbbell size={19} /></span>{routine.updatedAt && <button type="button" className="icon-button" aria-label={`Delete ${routine.name} routine`} onClick={() => setSelected(routine)}><Trash2 size={17} /></button>}</div>
          <h3>{routine.name}</h3><p>{routine.exercises.map((item) => item.name).join(' � ')}</p>
          <button type="button" className="button secondary" disabled={Boolean(draft)} onClick={() => start(routine)}><Play size={15} />Use routine</button>
        </article>)}
      </div>
    </section>

    <section className="dashboard-section">
      <div className="section-heading"><h2>Last workout</h2>{workouts.length > 0 && <button className="text-link" onClick={viewHistory}>View history</button>}</div>
      {workouts.length ? <div className="panel latest-row"><span className="routine-icon"><CalendarDays size={19} /></span><div><strong>{workouts[0].name}</strong><p>{shortDate(workouts[0].startedAt)} � {countSets(workouts[0])} sets</p></div></div>
        : <div className="panel latest-row"><span className="routine-icon"><CalendarDays size={19} /></span><p>Your first completed workout will appear here.</p></div>}
    </section>

    {selected && <RemoveDialog name={selected.name} kind="routine" close={() => setSelected(null)} remove={async () => { await removeRoutine(selected.id); setSelected(null); }} />}
  </>;
}

function RemoveDialog({ name, kind, close, remove }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <Modal title={`Delete this ${kind}?`} onClose={() => { if (!busy) close(); }}>
    <p className="modal-copy">{name} will be removed from your {kind === 'routine' ? 'routines' : 'workout history'}.</p>
    {error && <p className="feedback error" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="button secondary" disabled={busy} onClick={close}>Cancel</button><button type="button" className="button danger" disabled={busy} onClick={async () => {
      setBusy(true);
      try { await remove(); } catch { setError(`Could not delete the ${kind}. Try again.`); setBusy(false); }
    }}>{busy ? 'Deleting.' : `Delete ${kind}`}</button></div>
  </Modal>;
}

export function History({ workouts, goTrain, removeWorkout }) {
  const [selected, setSelected] = useState(null);
  return <>
    <div className="page-header"><div><h1>History</h1><p>Review the sets you logged in each workout.</p></div></div>
    {!workouts.length ? <Empty icon={CalendarDays} title="No completed workouts yet" action={<StartButton onClick={goTrain}>Go to training</StartButton>}>Finish a workout to see it here.</Empty>
      : <div className="history-list">{workouts.map((workout) => <details key={workout.id} className="panel history-item">
        <summary><div className="heading-with-icon"><span className="routine-icon"><ClipboardList size={18} /></span><div><h2>{workout.name}</h2><p>{shortDate(workout.startedAt)} � {workout.exercises.length} {workout.exercises.length === 1 ? 'exercise' : 'exercises'} � {countSets(workout)} sets</p></div></div></summary>
        <div className="history-details">
          {workout.exercises.map((movement) => <div key={movement.id} className="history-exercise"><strong>{movement.name}</strong><p>{movement.sets.map((set) => formatSet(set, movement)).join('  �  ')}</p></div>)}
          <button type="button" className="text-link muted" onClick={() => setSelected(workout)}><Trash2 size={16} /> Delete workout</button>
        </div>
      </details>)}</div>}
    {selected && <RemoveDialog name={selected.name} kind="workout" close={() => setSelected(null)} remove={async () => { await removeWorkout(selected.id); setSelected(null); }} />}
  </>;
}

export function Progress({ workouts, goTrain }) {
  const [selection, setSelection] = useState('');
  const entries = new Map();
  for (const workout of workouts) for (const item of workout.exercises) entries.set(item.id, item);
  const movements = [...entries.values()].sort((a, b) => a.name.localeCompare(b.name));
  const movement = entries.get(selection) ?? movements[0];
  const points = movement ? progressPoints(workouts, movement) : [];
  const best = points.reduce((top, item) => !top || item.value > top.value || (item.value === top.value && item.set.reps > top.set.reps) ? item : top, null);
  const latest = points.at(-1);
  const unit = movement?.bodyweight ? 'reps' : 'kg';

  return <>
    <div className="page-header"><div><h1>Progress</h1><p>See how your best set changes from session to session.</p></div></div>
    {!points.length ? <Empty icon={BarChart3} title="No exercise history yet" action={<StartButton onClick={goTrain}>Go to training</StartButton>}>Log a set in a completed workout to start tracking an exercise.</Empty> : <>
      <label className="workout-name">Exercise<select value={movement.id} onChange={(event) => setSelection(event.target.value)}>{movements.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <div className="stats-grid"><div className="panel stat"><span>Best set</span><strong>{formatSet(best.set, movement)}</strong></div><div className="panel stat"><span>Latest set</span><strong>{formatSet(latest.set, movement)}</strong></div><div className="panel stat"><span>Sessions</span><strong>{number(points.length)}</strong></div></div>
      <section className="panel progress-panel"><div className="section-heading"><div><h2>{movement.name}</h2><p>{movement.bodyweight ? 'Most reps per workout' : 'Heaviest set per workout (kg)'}</p></div><span className="routine-icon"><Activity size={20} /></span></div>
        <TrainingChart points={points} unit={unit} label={`${movement.name}: best ${unit} per session, from ${number(points[0].value)} to ${number(latest.value)} ${unit}`} />
      </section>
      <section className="dashboard-section"><div className="section-heading"><h2>Session breakdown</h2></div><div className="panel breakdown">{points.toReversed().map((point) => <div key={point.id}><span>{fullDate(point.date)}</span><strong>{formatSet(point.set, movement)}</strong></div>)}</div></section>
    </>}
  </>;
}
