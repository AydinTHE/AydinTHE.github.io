import { useState } from 'react';
import { Check, ClipboardList, Dumbbell, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { draftExercise, exercise, formatSet, getLastExercise, makeSet, validSet } from './training.js';
import { Empty, Modal } from './ui.jsx';

function AddExercise({ catalog, current, onAdd, onClose }) {
  const [name, setName] = useState('');
  const [mode, setMode] = useState('weighted');
  const [error, setError] = useState('');
  const existing = catalog.find((item) => item.id === exercise(name).id);

  function add(event) {
    event.preventDefault();
    const movement = existing ?? exercise(name, mode === 'bodyweight');
    if (!movement.name) return setError('Enter an exercise name.');
    if (current.some(({ id }) => id === movement.id)) return setError('This exercise is already in your workout.');
    onAdd(movement);
  }

  return <Modal title="Add exercise" onClose={onClose}>
    <form className="stack-form" onSubmit={add}>
      <label>Exercise name<input autoFocus name="exercise" list="exercises" value={name} onChange={(event) => { setName(event.target.value); setError(''); }} required maxLength={60} placeholder="e.g. Preacher curl" /></label>
      <datalist id="exercises">{catalog.filter((item) => !current.some(({ id }) => id === item.id)).map((item) => <option key={item.id} value={item.name} />)}</datalist>
      <label>Tracking type<select value={existing ? existing.bodyweight ? 'bodyweight' : 'weighted' : mode} onChange={(event) => setMode(event.target.value)} disabled={Boolean(existing)}>
        <option value="weighted">Weight and reps</option><option value="bodyweight">Bodyweight reps</option>
      </select></label>
      {error && <p className="feedback error" role="alert">{error}</p>}
      <button className="button primary full"><Plus size={18} />Add exercise</button>
    </form>
  </Modal>;
}

function ExerciseCard({ movement, last, onChange, onRemove }) {
  const [warning, setWarning] = useState('');

  function updateSet(id, patch) {
    setWarning('');
    onChange(movement.sets.map((set) => set.id === id ? { ...set, ...patch } : set));
  }

  function toggle(set) {
    if (!set.done && !validSet(set, movement)) {
      setWarning(movement.bodyweight ? 'Enter a valid rep count to log the set.' : 'Enter a valid weight and rep count to log the set.');
      return;
    }
    updateSet(set.id, { done: !set.done });
  }

  return <section className="panel exercise-card" aria-label={movement.name}>
    <div className="section-heading exercise-heading">
      <div className="heading-with-icon"><span className="routine-icon"><Dumbbell size={18} /></span><h2>{movement.name}</h2></div>
      <button type="button" className="icon-button" onClick={onRemove} aria-label={`Remove ${movement.name}`} title="Remove exercise"><Trash2 size={17} /></button>
    </div>
    {last && <div className="previous-sets">
      <div><strong>Last session</strong><span>{last.sets.map((set) => formatSet(set, movement)).join('  �  ')}</span></div>
      {movement.sets.some(({ done }) => !done) && <button className="text-link" type="button" onClick={() => {
        setWarning('');
        onChange(movement.sets.map((set, i) => !set.done && last.sets[i] ? { ...set, weight: last.sets[i].weight ?? '', reps: last.sets[i].reps } : set));
      }}><RotateCcw size={14} /> Reuse</button>}
    </div>}
    <div className={`set-grid ${movement.bodyweight ? 'bodyweight' : ''}`}>
      <div className="set-grid-header"><span>Set</span>{!movement.bodyweight && <span>Weight (kg)</span>}<span>Reps</span><span>Done</span><span /></div>
      {movement.sets.map((set, i) => <div className={`set-row ${set.done ? 'set-done' : ''}`} key={set.id}>
        <span className="set-number">{i + 1}</span>
        {!movement.bodyweight && <input aria-label={`${movement.name}, set ${i + 1} weight`} type="number" inputMode="decimal" min="0" max="9999" step="any" placeholder="-" value={set.weight} onChange={(event) => updateSet(set.id, { weight: event.target.value, done: false })} />}
        <input aria-label={`${movement.name}, set ${i + 1} reps`} type="number" inputMode="numeric" min="1" max="999" placeholder="-" value={set.reps} onChange={(event) => updateSet(set.id, { reps: event.target.value, done: false })} />
        <button type="button" className="set-check" aria-label={`Mark ${movement.name} set ${i + 1} ${set.done ? 'incomplete' : 'done'}`} aria-pressed={set.done} onClick={() => toggle(set)}><Check size={19} /></button>
        <button type="button" className="icon-button remove-set" aria-label={`Remove ${movement.name} set ${i + 1}`} onClick={() => { setWarning(''); onChange(movement.sets.filter((item) => item.id !== set.id)); }}><X size={15} /></button>
      </div>)}
    </div>
    {warning && <p className="feedback error" role="alert">{warning}</p>}
    <button type="button" className="text-link add-set" disabled={movement.sets.length >= 20} onClick={() => onChange([...movement.sets, makeSet(movement.sets.at(-1))])}><Plus size={17} /> Add set</button>
  </section>;
}

export default function Workout({ draft, workouts, catalog, update, finish, discard, saveRoutine, busy, feedback }) {
  const [dialog, setDialog] = useState('');
  const [routineName, setRoutineName] = useState(draft.name);
  const count = draft.exercises.reduce((total, movement) => total + movement.sets.filter((set) => set.done).length, 0);
  const canAdd = draft.exercises.length < 20;

  function changeExercise(id, sets) {
    update({ ...draft, exercises: draft.exercises.map((item) => item.id === id ? { ...item, sets } : item) });
  }

  return <>
    <div className="page-header"><div><p className="eyebrow"><span className="active-dot" /> Workout in progress</p><h1>Log your workout</h1><p>{count} {count === 1 ? 'set' : 'sets'} completed</p></div>
      <button type="button" className="button secondary" disabled={busy} onClick={() => setDialog('discard')}>Discard</button>
    </div>
    <label className="workout-name">Workout name<input maxLength={80} value={draft.name} onChange={(event) => update({ ...draft, name: event.target.value })} /></label>
    <div className="exercise-list">
      {draft.exercises.map((movement) => <ExerciseCard key={movement.id} movement={movement} last={getLastExercise(workouts, movement)} onChange={(sets) => changeExercise(movement.id, sets)} onRemove={() => update({ ...draft, exercises: draft.exercises.filter((item) => item.id !== movement.id) })} />)}
    </div>
    {!draft.exercises.length && <Empty title="Choose your first exercise" icon={ClipboardList}>Pick an exercise to start logging your sets.</Empty>}
    <div className="workout-actions">
      <button type="button" className="button secondary" disabled={!canAdd || busy} onClick={() => setDialog('add')}><Plus size={19} />Add exercise</button>
      {draft.exercises.length > 0 && <button type="button" className="text-link" disabled={busy} onClick={() => { setRoutineName(draft.name); setDialog('routine'); }}>Save as routine</button>}
    </div>
    {feedback && <p className={`feedback ${feedback.error ? 'error' : 'success'}`} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    <div className="finish-bar"><div><strong>{count} {count === 1 ? 'set' : 'sets'} completed</strong><span>Completed sets are saved to your history.</span></div><button type="button" className="button primary" disabled={busy || !count} onClick={finish}><Check size={19} />{busy ? 'Saving.' : 'Finish workout'}</button></div>

    {dialog === 'add' && <AddExercise catalog={catalog} current={draft.exercises} onClose={() => setDialog('')} onAdd={(movement) => {
      update({ ...draft, exercises: [...draft.exercises, draftExercise(movement, workouts)] });
      setDialog('');
    }} />}
    {dialog === 'discard' && <Modal title="Discard this workout?" onClose={() => setDialog('')}><p className="modal-copy">The sets from this session will be lost.</p><div className="modal-actions"><button className="button secondary" onClick={() => setDialog('')}>Keep workout</button><button className="button danger" onClick={discard}>Discard workout</button></div></Modal>}
    {dialog === 'routine' && <Modal title="Save as a routine" onClose={() => { if (!busy) setDialog(''); }}><form className="stack-form" onSubmit={async (event) => {
      event.preventDefault();
      if (routineName.trim() && await saveRoutine(routineName.trim())) setDialog('');
    }}><label>Routine name<input autoFocus value={routineName} onChange={(event) => setRoutineName(event.target.value)} maxLength={80} required /></label><p className="modal-copy">The exercise list will be available when starting a workout.</p>{feedback?.error && <p className="feedback error" role="alert">{feedback.text}</p>}<button className="button primary" disabled={busy || !routineName.trim()}>{busy ? 'Saving.' : 'Save routine'}</button></form></Modal>}
  </>;
}
