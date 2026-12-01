export const exercise = (name, bodyweight = false) => ({
  id: name.trim().toLowerCase().replace(/\s+/g, ' '),
  name: name.trim().replace(/\s+/g, ' '),
  bodyweight,
});

const standalone = [exercise('Incline dumbbell press'), exercise('Machine chest press'), exercise('Pec deck fly'), exercise('Rope pushdown'), exercise('Pull-up', true), exercise('Lat pulldown'), exercise('Seated cable row'), exercise('Preacher curl'), exercise('Shoulder press'), exercise('Lateral raise'), exercise('Hammer curl'), exercise('Leg press'), exercise('Leg curl'), exercise('Calf raise'), exercise('Hanging knee raise', true)];

export const starterRoutines = [
  { id: 'starter-push', name: 'Chest & triceps', exercises: standalone.slice(0, 4) },
  { id: 'starter-pull', name: 'Back & biceps', exercises: standalone.slice(4, 8) },
  { id: 'starter-shoulders', name: 'Shoulders & arms', exercises: [...standalone.slice(8, 11), standalone[3]] },
  { id: 'starter-legs', name: 'Legs & core', exercises: standalone.slice(11) },
];

const displayDate = new Intl.DateTimeFormat('en', { weekday: 'short', day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' });
const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

export const shortDate = (value) => displayDate.format(new Date(value));
export const fullDate = (value) => longDate.format(new Date(value));
export const number = (value) => decimal.format(value);
export const formatSet = (set, movement) => movement.bodyweight
  ? `${number(set.reps)} reps`
  : `${number(set.weight)} kg x ${number(set.reps)}`;

export function getLastExercise(workouts, movement) {
  for (const workout of workouts) {
    const match = workout.exercises.find((item) => item.id === movement.id && item.bodyweight === movement.bodyweight);
    if (match) return match;
  }
  return null;
}

export function makeSet(previous) {
  return { id: crypto.randomUUID(), weight: previous?.weight ?? '', reps: previous?.reps ?? '', done: false };
}

export function draftExercise(movement, workouts) {
  const last = getLastExercise(workouts, movement);
  const sets = last?.sets.length ? last.sets : [null, null, null];
  return { ...movement, sets: sets.map(makeSet) };
}

export function makeDraft(routine, workouts) {
  return {
    id: crypto.randomUUID(),
    startedAt: new Date().toISOString(),
    name: routine?.name ?? 'Workout',
    exercises: (routine?.exercises ?? []).map((movement) => draftExercise(movement, workouts)),
  };
}

export function validSet(set, movement) {
  const reps = Number(set.reps);
  const weight = Number(set.weight);
  return Number.isInteger(reps) && reps >= 1 && reps <= 999
    && (movement.bodyweight || (set.weight !== '' && Number.isFinite(weight) && weight >= 0 && weight <= 9999));
}

export function completedWorkout(draft) {
  const exercises = draft.exercises.flatMap((movement) => {
    const sets = movement.sets.filter((set) => set.done && validSet(set, movement)).map((set) => ({
      id: set.id,
      reps: Number(set.reps),
      weight: movement.bodyweight ? null : Number(set.weight),
    }));
    return sets.length ? [{ ...movement, sets }] : [];
  });

  return { id: draft.id, name: draft.name.trim() || 'Workout', startedAt: draft.startedAt, exercises };
}

export function availableExercises(workouts, routines) {
  const catalog = new Map(standalone.map((movement) => [movement.id, movement]));
  for (const record of [...routines, ...workouts]) {
    for (const movement of record.exercises) {
      catalog.set(movement.id, { id: movement.id, name: movement.name, bodyweight: movement.bodyweight });
    }
  }
  return [...catalog.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function progressPoints(workouts, movement) {
  return workouts.toReversed().flatMap((workout) => {
    const match = workout.exercises.find((item) => item.id === movement.id && item.bodyweight === movement.bodyweight);
    if (!match?.sets.length) return [];
    const set = match.sets.reduce((best, next) => {
      const primary = movement.bodyweight ? next.reps - best.reps : next.weight - best.weight;
      return primary > 0 || (primary === 0 && next.reps > best.reps) ? next : best;
    });
    return [{ id: workout.id, date: workout.startedAt, set, value: movement.bodyweight ? set.reps : set.weight }];
  });
}
