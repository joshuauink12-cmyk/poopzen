export const isPoop = entry => entry.poop ?? (entry.type != null);
export const moodChange = entry => entry.before == null || entry.mood == null ? null : entry.mood - entry.before;
export function metrics(items) {
  const poops = items.filter(isPoop);
  const durations = poops.map(entry => entry.duration).filter(value => value != null);
  const changes = poops.map(moodChange).filter(value => value != null);
  const total = durations.reduce((sum,value) => sum + value,0);
  return {
    count:poops.length, total:durations.length ? total : null,
    average:durations.length ? Math.round(total / durations.length) : null,
    paired:changes.length, improved:changes.filter(value => value > 0).length,
    change:changes.length ? changes.reduce((sum,value) => sum + value,0) / changes.length : null
  };
}

export function localDay(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0,10);
}

export function dayStart(date, offset = 0) {
  return new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset);
}

export function decodeDuration(minutes, seconds) {
  if (minutes === '' && seconds === '') return null;
  const m = Number(minutes);
  const s = Number(seconds);
  const total = m * 60 + s;
  if (!/^\d*$/.test(minutes) || !/^\d*$/.test(seconds) ||
      s > 59 || !Number.isSafeInteger(total)) throw new Error('duration');
  return total;
}

function validTimestamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(value) || !Number.isFinite(Date.parse(value))) return false;
  const day = value.slice(0,10);
  const midnight = new Date(day + 'T00:00:00Z');
  return Number.isFinite(midnight.getTime()) && midnight.toISOString().slice(0,10) === day;
}

export function validateEntries(items) {
  if (!Array.isArray(items)) throw new Error('backup');
  return items.map(entry => {
    if (!entry || typeof entry.id !== 'string' || !entry.id.trim() || entry.id.length > 200 ||
        !validTimestamp(entry.date) ||
        typeof entry.notes !== 'string' || entry.notes.length > 1000 ||
        (entry.type != null && ![0,1,2,3,4,5,6,7].includes(entry.type)) ||
        [entry.mood, entry.before].some(value => value != null && ![0,1,2,3,4].includes(value)) ||
        (entry.relief != null && ![1,2,3,4,5].includes(entry.relief)) ||
        (entry.duration != null && (!Number.isSafeInteger(entry.duration) || entry.duration < 0)) ||
        ['poop','timed'].some(field => entry[field] !== undefined && typeof entry[field] !== 'boolean')) {
      throw new Error('backup');
    }
    const {id,date,notes,type,before,mood,relief,duration,poop,timed} = entry;
    return {id,date:new Date(date).toISOString(),notes,type:type ?? null,before:before ?? null,mood:mood ?? null,
      relief:relief ?? null,duration:duration ?? null,poop:poop ?? isPoop(entry),timed:timed ?? false};
  });
}

export function readBackup(source) {
  const data = JSON.parse(source);
  if (!data || ![1,2,3].includes(data.version)) throw new Error('backup');
  return validateEntries(data.entries);
}

export function mergeEntries(existing, incoming) {
  const ids = new Set(existing.map(entry => entry.id));
  const added = [];
  for (const entry of incoming) {
    if (ids.has(entry.id)) continue;
    ids.add(entry.id);
    added.push(entry);
  }
  return [...existing,...added];
}

function csvCell(value) {
  let safe = String(value ?? '');
  if (/^[\s\uFEFF]*[=+\-@＝＋－＠]|^[\t\r\n]/u.test(safe)) safe = "'" + safe;
  return '"' + safe.replaceAll('"','""') + '"';
}

export const csvColumns = ['Date and time','Bowel movements','Bristol stool type','Duration (seconds)',
  'Mood before (1–5)','Mood after (1–5)','Relief','Notes','Record type','Meditation',
  'Meditation mood before','Meditation mood after'];

export function csv(items, headers, meditations = []) {
  const rows = items.map(entry => [
    entry.date,isPoop(entry),entry.type,entry.duration,
    entry.before == null ? null : entry.before+1,entry.mood == null ? null : entry.mood+1,
    entry.relief,entry.notes,isPoop(entry) ? 'bowel_movement' : 'mood','','',''
  ]);
  const sessions = meditations.map(entry => [
    entry.date,'','',entry.seconds,'','','','','meditation',entry.practice,entry.before,entry.after
  ]);
  return [headers,...rows,...sessions].map(row => row.map(csvCell).join(',')).join('\r\n');
}
