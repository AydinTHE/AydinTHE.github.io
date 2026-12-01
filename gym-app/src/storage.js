import { createClient } from '@supabase/supabase-js';

const namespace = 'training-log.v1';
const browseUrl = new URL('./', window.location.href);

export async function connectBackend() {
  const response = await fetch(new URL('config.json', browseUrl), { cache: 'no-cache' });
  if (!response.ok) throw new Error('The account configuration could not be loaded.');
  const config = await response.json();
  const { supabaseUrl, supabasePublishableKey, oauthProvider } = config;
  if (!supabaseUrl && !supabasePublishableKey) return {};
  if (!supabaseUrl || !supabasePublishableKey) throw new Error('The account configuration is incomplete.');
  if (!supabasePublishableKey.startsWith('sb_publishable_')) {
    throw new Error('Account configuration requires a Supabase publishable key.');
  }
  if (new URL(supabaseUrl).protocol !== 'https:') throw new Error('The account service must use HTTPS.');

  return {
    client: createClient(supabaseUrl, supabasePublishableKey),
    oauthProvider: ['github', 'google'].includes(oauthProvider) ? oauthProvider : '',
  };
}

export function authRedirect() {
  return browseUrl.href;
}

export function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`${namespace}.${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(key, value) {
  localStorage.setItem(`${namespace}.${key}`, JSON.stringify(value));
}

export const readDraft = (owner) => readLocal(`draft.${owner}`, null);
export const writeDraft = (owner, draft) => writeLocal(`draft.${owner}`, draft);

const sortable = (field) => (a, b) => b[field].localeCompare(a[field]) || b.id.localeCompare(a.id);
export const sortWorkouts = sortable('startedAt');
export const sortRoutines = sortable('updatedAt');

function localCollection(name, sort) {
  const key = `guest.${name}`;
  return {
    async list() { return readLocal(key, []).sort(sort); },
    async save(record) {
      const records = readLocal(key, []).filter((item) => item.id !== record.id);
      writeLocal(key, [record, ...records]);
    },
    async remove(id) {
      writeLocal(key, readLocal(key, []).filter((item) => item.id !== id));
    },
  };
}

function cloudCollection(client, userId, table, dateColumn, dateField) {
  const batch = 250;
  return {
    async list() {
      const records = [];
      for (let offset = 0; ; offset += batch) {
        const { data, error } = await client.from(table)
          .select(`id,name,exercises,${dateColumn}`).eq('user_id', userId)
          .order(dateColumn, { ascending: false }).order('id', { ascending: false })
          .range(offset, offset + batch - 1);
        if (error) throw error;
        records.push(...data.map((row) => ({
          id: row.id, name: row.name, exercises: row.exercises, [dateField]: new Date(row[dateColumn]).toISOString(),
        })));
        if (data.length < batch) return records;
      }
    },
    async save(record) {
      const { error } = await client.from(table).upsert({
        id: record.id, user_id: userId, name: record.name, exercises: record.exercises,
        [dateColumn]: record[dateField],
      }, { onConflict: 'user_id,id' });
      if (error) throw error;
    },
    async remove(id) {
      const { error } = await client.from(table).delete().eq('user_id', userId).eq('id', id);
      if (error) throw error;
    },
  };
}

export function collections(client, userId) {
  return userId ? {
    workouts: cloudCollection(client, userId, 'training_workouts', 'started_at', 'startedAt'),
    routines: cloudCollection(client, userId, 'training_routines', 'updated_at', 'updatedAt'),
  } : {
    workouts: localCollection('workouts', sortWorkouts),
    routines: localCollection('routines', sortRoutines),
  };
}
