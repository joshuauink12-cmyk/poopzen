import {hallSettings,hallView,flush,setRegistering} from './hall.js';
import {snapshot,track,migrate,restoreHall} from './hall-store.js';
import {hallKey,validateHall} from './hall-engine.js';
import {openWisdom, prepareWisdom} from './wisdom.js';
import {t, language, setLanguage} from './i18n.js';
import {isPoop, localDay, decodeDuration, validateEntries, readBackup, mergeEntries, csv, csvColumns, gutAlert} from './data.js';
import {locations} from './locations.js';
import {bristolOptions} from './bristol.js';
import {dashboard, insights, journal, journalResults, settings, dateFormat, recommendation, durationText, moods, faces} from './views.js';
import {zenView, zenAction, updateZen, pauseZenForBackground} from './zen.js';
import {rewardSettings,endPreview, globalAudioView, pauseAmbientForBackground, playCue, prepareAudio, syncControls} from './zen-audio.js';
import {meditationRecords, mergeMeditations, validateMeditations} from './meditation.js';

const key = 'poopzen.entries.v1';
const sessionKey = 'poopzen.session.v1';
const themeKey = 'poopzen.theme.v1';
const languageKey = 'poopzen.language.v1';
const gutPreferenceKey = 'poopzen.gut-alert-enabled.v1';
const gutEpisodeKey = 'poopzen.gut-alert-episode.v1';
const pages = ['dashboard','journal','insights','zen','hall','settings'];
const icons = {
  cup:'<path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v6m-5 0h10"/>',
  zen: '<path d="M12 20C3 20 3 12 3 10c4 0 7 2 9 6 2-4 5-6 9-6 0 2 0 10-9 10Zm-4-8c0-4 2-7 4-9 2 2 4 5 4 9"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  book: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6m-6 4h6"/>',
  chart: '<path d="M4 3v17h17M9 15v-3m5 3V8m5 7V5"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="white"/><circle cx="15" cy="17" r="2" fill="white"/>',
  drop: '<path d="M12 3c-2 4-6 7-6 11a6 6 0 0 0 12 0c0-4-4-7-6-11Z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/>',
  edit: '<path d="m4 20 4-.8L20 7l-4-4L4 15zM13 6l4 4"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/>'
};
const $ = selector => document.querySelector(selector);
const icon = name => `<i data-icon="${name}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg></i>`;
const entryDialog = $('#entry-dialog');
const confirmDialog = $('#confirm-dialog');
let preparedExport;
let savingAndroidExport = false;
const native = window.Capacitor;
const isAndroid = native?.getPlatform?.() === 'android' && typeof native.nativePromise === 'function';
let reminderEnabled = false;
let updatingReminder = false;
let reminderRequest = 0;
if (isAndroid) document.documentElement.classList.add('native-android');
let importRevision = 0;
const entryForm = $('#entry-form');
let entries = [];
let editingId = null;
let finishingId = null;
let session = null;
let pendingDelete = null;
let statusTimer;
let storageError = false;

let activeEdit = null;
let editorRevision = 0;
let range = 7;
let geographyRange = 7;
let pendingGutAlert = false;
const defaultFilters = () => ({query:'',date:'',mood:'',type:''});
let filters = defaultFilters();
let pendingImport = null;

function readEntries() {
  return validateEntries(JSON.parse(localStorage.getItem(key) ?? '[]'))
    .sort((a,b) => Date.parse(b.date) - Date.parse(a.date));
}

// Serialize journal and session writes across tabs where Web Locks are available.
function withWrite(operation) {
  return navigator.locks ? navigator.locks.request('poopzen-write', operation) : Promise.resolve().then(operation);
}

function reload() {
  try {
    entries = readEntries();
    const active = readSession();
    session = entries.some(entry => entry.id === active?.id) ? null : active;
    storageError = false;
  } catch {
    storageError = true;
  }
}

function readSession() {
  const active = JSON.parse(localStorage.getItem(sessionKey) ?? 'null');
  if (active && (typeof active.id !== 'string' || !Number.isFinite(active.startedAt) ||
      ![0,1,2,3,4].includes(active.before) || (active.endedAt !== null &&
      (!Number.isFinite(active.endedAt) || active.endedAt < active.startedAt)))) {
    throw new Error('Invalid session');
  }
  return active;
}

function updateSession(change) {
  const active = readSession();
  const next = change(active && !readEntries().some(entry => entry.id === active.id) ? active : null);
  if (next) localStorage.setItem(sessionKey, JSON.stringify(next));
  else localStorage.removeItem(sessionKey);
  session = next;
}

// Compare normalized fields because freshly saved records and reloaded records
// can have different property order and optional fields.
function requireUnchanged(saved,original) {
  const latest = saved.find(item => item.id === original.id);
  if (!latest || JSON.stringify(latest) !== JSON.stringify(validateEntries([original])[0])) {
    throw new Error('stale-entry');
  }
}

function persist(change) {
  const next = change(readEntries()).sort((a,b) => new Date(b.date) - new Date(a.date));
  localStorage.setItem(key, JSON.stringify(next));
  clearExport();
  entries = next;
  storageError = false;
}

function notify(message) {
  clearTimeout(statusTimer);
  $('#status').textContent = message;
  flush();
  statusTimer = setTimeout(() => { $('#status').textContent = ''; flush(); }, 4500);
}

function localDateTime(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0,16);
}

function elapsed(active) {
  return Math.max(0, Math.floor(((active.endedAt ?? Date.now()) - active.startedAt) / 1000));
}

function updateClock() {
  const clock = $('#session-clock');
  if (!clock || !session) return;
  const seconds = elapsed(session);
  clock.textContent = [Math.floor(seconds / 60), seconds % 60].map(unit => String(unit).padStart(2,'0')).join(':');
}

function render() {
  setRegistering(Boolean(session));
  const hash = location.hash.slice(1);
  const page = pages.includes(hash) ? hash : 'dashboard';
  $('#today').textContent = dateFormat(new Date(),{weekday:'long',month:'long',day:'numeric'});
  document.querySelectorAll('nav a').forEach(link => {
    if (link.dataset.page === page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  if(['hall','insights','settings'].includes(page)&&$('#page').dataset.route!==page) track(page);
  $('#page').dataset.route=page;
  const views = {
    hall:hallView,
    dashboard: () => dashboard(entries,session),
    journal: () => journal(entries,filters,icon),
    insights: () => insights(entries,range,geographyRange),
    zen: zenView,
    settings: () => settings(document.documentElement.dataset.theme === 'dark',gutEnabled(),isAndroid ? reminderEnabled : null)+rewardSettings()+hallSettings()
  };
  const error = storageError ? `<p class="card" role="alert">${t('PoopZen could not read your saved entries. Check whether browser storage is available.')}</p>` : '';
  $('#page').innerHTML = error + views[page]();
  if ($('#global-audio').dataset.lang !== document.documentElement.lang) {
    $('#global-audio').innerHTML = globalAudioView();
    $('#global-audio').dataset.lang = document.documentElement.lang;
  }
  if (page === 'settings') {
    showExport();
    renderReminderPreference();
  }
  else clearExport();
  syncControls();
  updateClock();
  updateZen(completeZen);
  flush();
}

function completeZen(message) {
  if ($('#zen-summary')) { render(); $('#page h1')?.focus(); }
  notify(message);
}

function gutEnabled() {
  try { return localStorage.getItem(gutPreferenceKey) !== 'false'; }
  catch { return false; }
}

function renderReminderPreference() {
  const checkbox = $('#inactivity-enabled');
  if (checkbox) {
    checkbox.checked = reminderEnabled;
    checkbox.disabled = updatingReminder;
  }
}

async function syncReminder() {
  if (!isAndroid || updatingReminder) return;
  const request = ++reminderRequest;
  try {
    const {enabled} = await native.nativePromise('InactivityReminder','sync',{language});
    if (request !== reminderRequest) return;
    reminderEnabled = Boolean(enabled);
    renderReminderPreference();
  } catch { /* Older native shells can still use the journal. */ }
}

async function setReminder(enabled) {
  if (!isAndroid || updatingReminder) return;
  reminderRequest++;
  updatingReminder = true;
  renderReminderPreference();
  try {
    const response = await native.nativePromise('InactivityReminder','setEnabled',{enabled});
    reminderEnabled = Boolean(response.enabled);
    if (enabled && !reminderEnabled) notify(t('Allow notifications in Android settings to enable the reminder.'));
  } catch {
    notify(t('Could not update the Android reminder.'));
  } finally {
    updatingReminder = false;
    renderReminderPreference();
    syncReminder();
  }
}

function checkGutAlert(id) {
  if (!gutEnabled()) return;
  try {
    const prior = JSON.parse(localStorage.getItem(gutEpisodeKey) ?? 'null');
    const result = gutAlert(entries,Date.now(),prior,id);
    if (!result) return;
    localStorage.setItem(gutEpisodeKey,JSON.stringify({at:result.at,ids:result.ids}));
    return result.show;
  } catch { /* The journal save is already complete. */ }
}

function setBowelFields() {
  const enabled = entryForm.elements.poop.checked;
  $('#bristol-field').hidden = !enabled;
  $('#bristol-field').disabled = !enabled;
  $('#bowel-fields').hidden = !enabled;
  $('#bowel-fields').querySelectorAll('input,select').forEach(field => { field.disabled = !enabled; });
  const custom = enabled && entryForm.elements.location.value === 'other';
  $('#location-other').hidden = !custom;
  entryForm.elements.locationText.disabled = !custom;
}

function openEntry(entry, active) {
  if (!entry) prepareWisdom();
  entryForm.reset();
  editorRevision++;
  editingId = entry?.id ?? null;
  finishingId = active?.id ?? null;
  activeEdit = entry ?? null;
  const draft = active?.draft ?? {};
  $('#entry-title').textContent = active ? `${t('The debrief')} · ${durationText(elapsed(active))}` : t(entry ? 'Edit entry' : 'Manual log');
  $('#entry-error').textContent = '';
  const fields = entryForm.elements;
  fields.date.value = localDateTime(new Date(active?.startedAt ?? entry?.date ?? Date.now()));
  fields.date.readOnly = Boolean(active);
  fields.poop.checked = active || !entry ? true : isPoop(entry);
  fields.poop.disabled = Boolean(active);
  fields.type.value = String(draft.type ?? entry?.type ?? '');
  fields.before.value = String(draft.before ?? active?.before ?? entry?.before ?? '');
  fields.mood.value = String(draft.mood ?? entry?.mood ?? '');
  const duration = active ? elapsed(active) : entry?.duration;
  fields.minutes.value = draft.minutes ?? (duration == null ? '' : Math.floor(duration / 60));
  fields.seconds.value = draft.seconds ?? (duration == null ? '' : duration % 60);
  fields.relief.value = draft.relief ?? entry?.relief ?? '';
  fields.location.value = draft.location ?? entry?.location ?? '';
  fields.locationText.value = draft.locationText ?? entry?.locationText ?? '';
  fields.notes.value = draft.notes ?? entry?.notes ?? '';
  setBowelFields();
  entryDialog.showModal();
  entryDialog.scrollTop = 0;
}

entryForm.addEventListener('input', () => {
  setBowelFields();
  if (!finishingId || !entryDialog.open) return;
  const id = finishingId;
  const form = new FormData(entryForm);
  const draft = Object.fromEntries(['type','before','mood','minutes','seconds','relief','notes','location','locationText']
    .map(field => [field,form.get(field) ?? '']));
  withWrite(() => updateSession(active => active?.id === id ? {...active,draft} : active))
    .catch(() => notify(t('Could not save your session draft.')));
});

entryForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!entryDialog.open) return;
  const form = new FormData(entryForm);
  const error = $('#entry-error');
  const before = form.get('before') ? Number(form.get('before')) : null;
  const mood = form.get('mood') ? Number(form.get('mood')) : null;
  const poop = Boolean(finishingId || form.has('poop'));
  const type = poop && form.get('type') ? Number(form.get('type')) : null;
  const relief = poop && form.get('relief') ? Number(form.get('relief')) : null;
  const recordedLocation = poop ? form.get('location') : '';
  const locationText = recordedLocation === 'other' ? form.get('locationText')?.trim() : '';
  let duration;
  try {
    if (poop && [entryForm.elements.minutes,entryForm.elements.seconds].some(field => field.validity.badInput)) throw new Error('duration');
    duration = poop ? decodeDuration(form.get('minutes'),form.get('seconds')) : null;
  } catch {
    error.textContent = t('Enter whole minutes and 0–59 seconds.');
    const {minutes,seconds} = entryForm.elements;
    (seconds.validity.badInput || !/^\d*$/.test(seconds.value) || Number(seconds.value)>59 ? seconds : minutes).focus();
    return;
  }
  const date = new Date(form.get('date'));
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(form.get('date')) ||
      !Number.isFinite(date.getTime()) || localDateTime(date) !== form.get('date')) {
    error.textContent = t('Choose a valid date and time.');
    entryForm.elements.date.focus();
    return;
  }
  if (finishingId && mood === null) {
    error.textContent = t('Choose an after mood to finish the session.');
    $('#after-options input[value="0"]').focus();
    return;
  }
  if (poop && type === null && (!activeEdit || !isPoop(activeEdit) || activeEdit.type !== null)) {
    error.textContent = t('Choose a Bristol type or Unable to identify.');
    $('#bristol-options input').focus();
    return;
  }
  if (!poop && before === null && mood === null) {
    error.textContent = t('Choose a mood for this check-in.');
    $('#before-options input').focus();
    return;
  }
  const finish = finishingId;
  const edit = editingId;
  const id = finish ?? edit ?? crypto.randomUUID();
  const revision = editorRevision;
  const originalDate = activeEdit?.date;
  const unchangedDate = originalDate && localDateTime(new Date(originalDate)) === form.get('date');
  const submit = entryForm.querySelector('[type=submit]');
  if (submit.disabled) return;
  prepareAudio(poop && !edit ? 'reward' : 'save');
  submit.disabled = true;
  withWrite(() => {
    if (!entryDialog.open || revision !== editorRevision) return;
    const active = finish ? readSession() : null;
    if (finish && active?.id !== finish) {
      error.textContent = t('This session is no longer active.');
      return;
    }
    const entry = {id,date:active ? new Date(active.startedAt).toISOString() : unchangedDate ? originalDate : date.toISOString(),
      type,before,mood,relief,duration,poop,notes:form.get('notes'),
      ...(recordedLocation ? {location:recordedLocation} : {}),...(locationText ? {locationText} : {})};
    persist(saved => {
      const previous = saved.find(item => item.id === id);
      if (edit) requireUnchanged(saved,activeEdit);
      if (finish && previous) throw new Error('Entry changed');
      return [...saved.filter(item => item.id !== id), {...entry,timed:Boolean(active || previous?.timed)}];
    });
    if (active) {
      session = null;
      try { localStorage.removeItem(sessionKey); } catch { /* Saved ID prevents restoring a stale timer. */ }
    }
    entryDialog.close();
    track('entry',{row:{...entry,timed:Boolean(active)},edit:Boolean(edit)});
    if(!poop || edit) playCue('save');
    if (poop && !edit) {
      const [title,copy] = recommendation(entry);
      $('#recap-title').textContent = title;
      $('#recap-copy').textContent = copy;
      pendingGutAlert = checkGutAlert(id);
      openWisdom();
      // Render only once the modal owns focus so Hall notices stay queued.
      render();
    } else {
      render();
      $('#main').focus();
      notify(t(edit ? 'Entry updated.' : 'Entry saved.'));
    }
  }).catch(reason => {
    error.textContent = reason.message === 'stale-entry' ? t('This entry changed elsewhere. Reopen it before making changes.') : t('Could not save this entry. Check browser storage or reopen the journal.');
  }).finally(() => { submit.disabled = false; });
});

$('#start-form').addEventListener('submit', event => {
  event.preventDefault();
  const before = new FormData(event.currentTarget).get('before');
  if (before === null) {
    $('#start-error').textContent = t('Choose a before mood to start.');
    $('#start-options input').focus();
    return;
  }
  withWrite(() => {
    if (!$('#start-dialog').open) return;
    updateSession(active => active ?? {id:crypto.randomUUID(),startedAt:Date.now(),endedAt:null,before:Number(before)});
    $('#start-dialog').close();
    render();
    $('#main').focus();
  }).catch(() => { $('#start-error').textContent = t('Could not start the timer. Check browser storage.'); });
});

function finishSession() {
  withWrite(() => {
    updateSession(active => active ? {...active,endedAt:active.endedAt ?? Math.max(active.startedAt,Date.now())} : null);
    render();
    if (session && !entryDialog.open) openEntry(null,session);
  }).catch(() => notify(t('Could not stop the timer. Check browser storage.')));
}

function applyTheme() {
  try {
    document.documentElement.dataset.theme = localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light';
  } catch {
    document.documentElement.dataset.theme = 'light';
  }
  if (isAndroid) {
    native.nativePromise('SystemBars','setStyle',{
      style:document.documentElement.dataset.theme === 'dark' ? 'DARK' : 'LIGHT'
    }).catch(() => {});
  }
}

function toggleTheme() {
  try {
    localStorage.setItem(themeKey, document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    applyTheme();
    if(document.documentElement.dataset.theme==='dark') track('dark');
    render();
    $('[data-action="theme"]')?.focus();
  } catch {
    notify(t('Could not save your theme preference.'));
  }
}

function openConfirmation(kind,id = null) {
  pendingDelete = id;
  $('#confirm-form').dataset.kind = kind;
  const messages = {
    discard:['Discard this session?','The timer and draft will be removed.'],
    delete:['Delete this entry?','This entry will be permanently removed.'],
    clear:['Delete all entries?','This permanently removes the journal and any active session from this browser.'],
    'clear-meditations':['Delete meditation history?','This removes completed meditation sessions and their moods from this browser.'],
    replace:['Replace journal?',pendingImport?.achievements ? 'This replaces the journal, meditation history and Hall of Shit with the backup.' : pendingImport?.meditations ?
      'This replaces saved journal entries and meditation history with the selected backup.' :
      'This replaces all saved entries with the selected backup.']
  };
  const [title,copy] = messages[kind];
  $('#confirm-title').textContent = t(title);
  $('#confirm-copy').textContent = t(copy);
  $('#confirm-submit').textContent = t(kind === 'replace' ? 'Replace' : kind === 'discard' ? 'Discard' : 'Delete');
  $('#confirm-error').textContent = '';
  confirmDialog.showModal();
  confirmDialog.querySelector('[data-action="close"]').focus();
}

function importBackup({journal:incoming,meditations,achievements},replace) {
  const keys=[key,'poopzen.meditations.v1',hallKey];
  const previous=keys.map(k=>localStorage.getItem(k));
  let added = 0;
  persist(saved => {
    const current = replace ? [] : saved;
    const next = mergeEntries(current,incoming);
    added = next.length-current.length;
    return next;
  });
  let addedMeditations = 0;
  try {
    if(meditations) addedMeditations=mergeMeditations(meditations,replace);
    restoreHall(achievements,replace,entries,meditationRecords());
  } catch(error) {
    keys.forEach((k,i)=>{
      if(previous[i]===null) localStorage.removeItem(k);
      else if(localStorage.getItem(k)!==previous[i]) localStorage.setItem(k,previous[i]);
    });
    reload();
    throw error;
  }
  reload();
  const journalMessage = `${t('Entries imported')}: ${added}. ${t('Duplicates skipped')}: ${incoming.length-added}.`;
  return meditations?.length
    ? `${journalMessage} ${t('Meditations imported')}: ${addedMeditations}. ${t('Duplicate meditations skipped')}: ${meditations.length-addedMeditations}.`
    : journalMessage;
}

$('#confirm-form').addEventListener('submit', event => {
  event.preventDefault();
  const kind = event.currentTarget.dataset.kind;
  const target = pendingDelete;
  const id = kind === 'delete' ? target.id : target;
  withWrite(() => {
    if (!confirmDialog.open || pendingDelete !== target || $('#confirm-form').dataset.kind !== kind) return;
    let message;
    if (kind === 'replace') {
      message = importBackup(pendingImport,true);
      pendingImport = null;
    } else if (kind === 'discard') {
      updateSession(active => active?.id === id ? null : active);
      message = t('Session discarded.');
    } else if (kind === 'clear-meditations') {
      mergeMeditations([],true);
      message = t('Meditation history deleted.');
    } else if (kind === 'clear') {
      localStorage.removeItem(gutEpisodeKey);
      localStorage.removeItem(sessionKey);
      localStorage.removeItem(key);
      clearExport();
      reload();
      message = t('Journal cleared.');
    } else {
      persist(saved => {
        requireUnchanged(saved,target);
        return saved.filter(entry => entry.id !== id);
      });
      message = t('Entry deleted.');
    }
    confirmDialog.close();
    render();
    $('#main').focus();
    notify(message);
  }).catch(reason => {
    if (reason.message === 'stale-entry') {
      $('#confirm-error').textContent = t('This entry changed elsewhere. Reopen it before making changes.');
      return;
    }
    $('#confirm-error').textContent = t(kind === 'replace' ? 'Could not import the backup. Check browser storage.' :
      'Could not delete the entries. Check browser storage.');
  });
});

$('#import-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const revision = importRevision;
  const isCurrent = () => revision === importRevision && $('#import-dialog').open;
  const file = form.elements.backup.files[0];
  const pasted = form.elements.backupText.value.trim();
  const mode = form.elements.mode.value;
  const error = $('#import-error');
  const submit = form.querySelector('[type=submit]');
  if (file && pasted) {
    error.textContent = t('Choose a file or paste backup text, using one method at a time.');
    return;
  }
  if ((!file && !pasted) || (file?.size ?? new Blob([pasted]).size) >= 10000000) {
    error.textContent = t('Choose a supported PoopZen JSON backup under 10 MB.');
    return;
  }
  submit.disabled = true;
  try {
    let incoming;
    try {
      const text = file ? await file.text() : pasted;
      if (!isCurrent()) return;
      const journal = readBackup(text);
      const backup = JSON.parse(text);
      incoming = {journal,achievements:Object.hasOwn(backup,'achievements')?validateHall(backup.achievements):null,meditations:Object.hasOwn(backup,'meditations') ? validateMeditations(backup.meditations) : null};
    } catch {
      if (isCurrent()) error.textContent = t('This backup is invalid or unsupported. Your journal was not changed.');
      return;
    }
    if (!isCurrent()) return;
    if (mode === 'replace') {
      $('#import-dialog').close();
      pendingImport = incoming;
      openConfirmation('replace');
    } else {
      const result = await withWrite(() => isCurrent() ? importBackup(incoming,false) : null);
      if (result === null || !isCurrent()) return;
      $('#import-dialog').close();
      render();
      $('#main').focus();
      notify(result);
    }
  } catch {
    if (isCurrent()) error.textContent = t('Could not import the backup. Check browser storage.');
  } finally {
    if (revision === importRevision) submit.disabled = false;
  }
});

function clearExport() {
  if (preparedExport) URL.revokeObjectURL(preparedExport.url);
  preparedExport = undefined;
}

function showExport() {
  if (!preparedExport) return;
  const {url,filename,content} = preparedExport;
  const link = $('#export-download');
  link.href = url;
  link.download = filename;
  $('#export-text').value = content;
  $('#export-result').hidden = false;
}

function exportEntries(format) {
  try {
    const saved = readEntries();
    const meditations = meditationRecords();
    const content = format === 'csv' ? csv(saved,csvColumns.map(t),meditations,t) :
      JSON.stringify({version:3,entries:saved,meditations,achievements:snapshot()},null,2);
    const mime = format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json';
    const fileContent = (format === 'csv' ? '\uFEFF' : '') + content;
    const url = URL.createObjectURL(new Blob([fileContent],{type:mime}));
    clearExport();
    preparedExport = {url,content,fileContent,filename:`poopzen-${localDay(new Date())}.${format}`};
    showExport();
    track(format==='csv'?'csv':'export');
    // Use the attached link and keep its blob available for browsers and previews that
    // ignore scripted downloads or need more time before opening the file.
    if (isAndroid) saveAndroidExport();
    else $('#export-download').click();
  } catch {
    notify(t('Could not export entries from browser storage.'));
  }
}

async function saveAndroidExport() {
  if (!preparedExport || savingAndroidExport) return;
  savingAndroidExport = true;
  const {filename,fileContent} = preparedExport;
  try {
    const {saved} = await native.nativePromise('BackupFiles','save',{filename,content:fileContent});
    if (saved) notify(t('Backup file saved.'));
  } catch {
    notify(t('Could not save the file. You can try again or copy the backup text.'));
  } finally {
    savingAndroidExport = false;
  }
}

if (isAndroid) {
  document.addEventListener('click',event => {
    if (!event.target.closest('#export-download')) return;
    event.preventDefault();
    saveAndroidExport();
  });
  window.addEventListener('poopzen-native-back',event => {
    const dialog = $('dialog[open]');
    if (!dialog) return;
    dialog.close();
    event.preventDefault();
  });
  const pauseAudio = () => {
    const changed = pauseZenForBackground();
    pauseAmbientForBackground();
    if (changed) render();
  };
  window.addEventListener('poopzen-native-pause',pauseAudio);
  window.addEventListener('poopzen-native-resume',syncReminder);
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) pauseAudio();
  });
}

async function copyExport() {
  const field = $('#export-text');
  try {
    await navigator.clipboard.writeText(field.value);
    track('copy');
    notify(t('Export text copied.'));
  } catch {
    field.focus();
    field.select();
    notify(t('Copy the selected text using your browser controls.'));
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const entry = entries.find(item => item.id === button.dataset.id);
  switch (button.dataset.action) {
    case 'add': openEntry(); break;
    case 'start':
      $('#start-form').reset();
      $('#start-error').textContent = '';
      $('#start-dialog').showModal();
      break;
    case 'finish': finishSession(); break;
    case 'discard': if (session) openConfirmation('discard',session.id); break;
    case 'theme': toggleTheme(); break;
    case 'edit': if (entry) openEntry(entry); break;
    case 'delete': if (entry) openConfirmation('delete',entry); break;
    case 'clear': openConfirmation('clear'); break;
    case 'clear-meditations': openConfirmation('clear-meditations'); break;
    case 'close': button.closest('dialog').close(); break;
    case 'export': exportEntries('json'); break;
    case 'csv': exportEntries('csv'); break;
    case 'copy-export': copyExport(); break;
    case 'import':
      importRevision++;
      $('#import-form').reset();
      $('#import-form button[type="submit"]').disabled = false;
      $('#import-error').textContent = '';
      $('#import-dialog').showModal();
      break;
    case 'reset-filters':
      filters = defaultFilters();
      render();
      $('#filter-query').focus();
      break;
    case 'zen-select':
    case 'zen-recommended':
    case 'zen-begin':
    case 'zen-restart':
    case 'zen-done':
    case 'zen-start':
    case 'zen-next':
    case 'zen-toggle':
    case 'zen-stop': {
      if (['zen-begin','zen-restart','zen-start','zen-toggle'].includes(button.dataset.action)) prepareAudio('meditation');
      const focus = zenAction(button.dataset.action,button.dataset.exercise);
      render();
      $(focus)?.focus();
      break;
    }
  }
});

function moodOptions(name, optional) {
  const choices = moods.map((mood,index) =>
    `<label><input type="radio" name="${name}" value="${index}"><span aria-hidden="true">${faces[index]}</span>${t(mood)}</label>`).join('');
  return (optional ? `<label><input type="radio" name="${name}" value="" checked>${t('Skip')}</label>` : '') + choices;
}

// Keep the existing document shell and localize its text, including native control labels.
const staticText = [];
const walker = document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  if (node.textContent.trim() && !node.parentElement.closest('script, option[lang]')) staticText.push([node,node.textContent]);
}
const staticAttributes = [...document.querySelectorAll('[aria-label],[placeholder]')].flatMap(element =>
  ['aria-label','placeholder'].filter(name => element.hasAttribute(name)).map(name => [element,name,element.getAttribute(name)]));

function applyLanguage() {
  try { setLanguage(localStorage.getItem(languageKey)); } catch { setLanguage('en'); }
  document.documentElement.lang = language;
  syncReminder();
  document.title = `PoopZen — ${t('Let that shit go.')}`;
  $('meta[name="description"]').content = t('A private journal for your gut and your mood.');
  $('#language').value = language;
  for (const [node,original] of staticText) {
    // Dialog titles and feedback are assigned when opened.
    if (!node.parentElement || ['entry-title','recap-title'].includes(node.parentElement.id)) continue;
    node.textContent = original.replace(original.trim(),t(original.trim()));
  }
  for (const [element,name,original] of staticAttributes) element.setAttribute(name,t(original));
  $('#start-options').innerHTML = moodOptions('before',false);
  $('#before-options').innerHTML = moodOptions('before',true);
  $('#after-options').innerHTML = moodOptions('mood',true);
  $('#bristol-options').innerHTML = bristolOptions();
  const locationSelect = $('#entry-location');
  locationSelect.replaceChildren(new Option(t('Skip'),''), ...locations.map(([id,icon,label]) => new Option(icon + ' ' + t(label),id)));
}

$('#language').addEventListener('change', event => {
  try {
    localStorage.setItem(languageKey,event.target.value);
    if(language!==event.target.value) track('language');
    applyLanguage();
    render();
  } catch {
    notify(t('Could not save your language preference.'));
  }
});

function updateFilters(event) {
  if (!event.target.id.startsWith('filter-')) return;
  filters[event.target.name] = event.target.value;
  $('#journal-results').innerHTML = journalResults(entries,filters,icon);
}

document.addEventListener('input', updateFilters);
document.addEventListener('change', event => {
  if (event.target.id === 'insight-range') {
    range = Number(event.target.value);
    render();
    $('#insight-range').focus();
  } else if (event.target.id === 'geography-range') {
    geographyRange = Number(event.target.value);
    render();
    $('#geography-range').focus();
  } else if (event.target.id === 'inactivity-enabled') {
    setReminder(event.target.checked);
  } else if (event.target.id === 'gut-enabled') {
    try { localStorage.setItem(gutPreferenceKey,String(event.target.checked)); }
    catch { event.target.checked = gutEnabled(); notify(t('Could not save your wellbeing preference.')); }
  } else updateFilters(event);
});

document.querySelectorAll('i[data-icon]').forEach(element => { element.outerHTML = icon(element.dataset.icon); });
$('#recap-dialog').addEventListener('close', () => {
  $('#main').focus();
  if (pendingGutAlert) $('#gut-dialog').showModal();
  pendingGutAlert = false;
});
confirmDialog.addEventListener('close', () => { pendingImport = null; });
document.addEventListener('zen-interrupted',() => { if (pauseZenForBackground()) render(); });
document.addEventListener('poopzen-audio-error',event => notify(t(event.detail)));
window.addEventListener('hashchange', () => {
  if (location.hash !== '#zen') {
    endPreview();
    pauseZenForBackground();
  }
  render();
  $('#main').focus();
  window.scrollTo(0,0);
});
let languagePending = false;
document.addEventListener('close', () => {
  if (languagePending && !document.querySelector('dialog[open]')) {
    languagePending = false;
    applyLanguage();
    render();
  }
},true);

window.addEventListener('storage', event => {
  if(event.key===hallKey){
    if(location.hash==='#hall') render();
    if(!event.newValue||!snapshot().alerts) document.dispatchEvent(new Event('hall-clear'));
    return;
  }
  if (![key,sessionKey,themeKey,languageKey,gutPreferenceKey,null].includes(event.key)) return;
  if (event.key === languageKey || event.key === null) {
    // Rebuilding translated radio groups would erase an in-progress form.
    languagePending = Boolean(document.querySelector('dialog[open]'));
    if (!languagePending) applyLanguage();
  }
  applyTheme();
  reload();
  render();
});
applyTheme();
applyLanguage();
reload();
if(!storageError) migrate(entries);
render();
let renderedDay = localDay(new Date());
setInterval(() => {
  const day = localDay(new Date());
  if (day !== renderedDay) {
    renderedDay = day;
    render();
  }
  updateClock();
  updateZen(completeZen);
},250);
