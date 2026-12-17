import {locationLabel} from './locations.js';
import {t, locale, decimal, language} from './i18n.js';
import {geography, dayStart, localDay, isPoop, metrics, moodChange} from './data.js';
import {typeLabel} from './bristol.js';

export const moods = ['Rough','Low','Okay','Good','Great'];
export const faces = ['😫','😕','😐','🙂','😄'];
export const dateFormat = (date, options) => new Intl.DateTimeFormat(locale(),options).format(date);
export const jokes = ['Your gut has entered the chat.','Inner peace. Outer relief.',
  'Made for human beings with digestive systems.','A moment of silence for what was lost.',
  'The throne keeps office hours. You don’t have to.','A brief meeting with your digestive department.',
  'The agenda is short.','Today’s paperwork is between you and the plumbing.'];

export function recommendation(entry) {
  const change = moodChange(entry);
  if (change < 0 || (entry.mood != null && entry.mood <= 1) || (entry.relief != null && entry.relief <= 2)) {
    return ['Take a quiet moment','Step away from the screen and take a moment to relax.'].map(t);
  }
  if ([1,2,6,7].includes(entry.type)) {
    return ['A gentle reset','If appropriate for you, have some water and take a quiet break.'].map(t);
  }
  if (change > 0) return ['The throne has spoken.','Take a short walk if you feel up to it. The throne can manage without you.'].map(t);
  if (entry.relief >= 4) return ['A respectable exit','Try a gentle stretch and carry on with your day. No acceptance speech required.'].map(t);
  return ['Mission accomplished.','Take one easy breath and relax your shoulders. The porcelain committee is adjourned.'].map(t);
}

export const durationText = seconds => seconds == null ? '—' :
  `${Math.floor(seconds / 60) ? Math.floor(seconds / 60) + ' min ' : ''}${seconds % 60} s`;
const countFormat = value => new Intl.NumberFormat(locale()).format(value);
const percent = value => new Intl.NumberFormat(locale(),{style:'percent',maximumFractionDigits:0}).format(value);
const stat = (label,value,hint = '') => `<div class="card"><div class="stat-label">${t(label)}</div>
  <strong class="stat-value">${value}</strong>${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
const empty = text => `<p class="empty">${t(text)}</p>`;
const heading = (title,subtitle = '') => `<div class="page-heading"><h1>${t(title)}</h1>${subtitle ? `<p>${t(subtitle)}</p>` : ''}</div>`;

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[character]);
}

function frequency(items, days) {
  const now = new Date();
  const byPeriod = new Map();
  const bucket = date => days === 0 ? localDay(date).slice(0,7) :
    days === 90 ? localDay(dayStart(date,-((date.getDay()+6)%7))) : localDay(date);
  for (let offset = days - 1; offset >= 0; offset--) byPeriod.set(bucket(dayStart(now,-offset)),0);
  for (const entry of items.filter(isPoop)) {
    const key = bucket(new Date(entry.date));
    byPeriod.set(key,(byPeriod.get(key) ?? 0)+1);
  }
  return [...byPeriod].sort(([a],[b]) => a.localeCompare(b)).map(([key,count]) => {
    const date = new Date(`${key.length === 7 ? key + '-01' : key}T12:00:00`);
    return {count,label:dateFormat(date,key.length === 7 ? {month:'short',year:'numeric'} : {month:'short',day:'numeric'})};
  });
}

function weekly(items) {
  const series = frequency(items,7);
  const max = Math.max(4,...series.map(point => point.count));
  const label = series.map(point => `${point.label}, ${point.count}`).join(', ');
  return `<div class="chart" role="img" aria-label="${t('Bowel movements')}. ${label}">
    <div class="plot" aria-hidden="true">${series.map(({count}) =>
      `<div class="bar" style="--height:${count ? count / max * 100 + '%' : '4px'}" ${count ? '' : 'data-zero'}>${count || ''}</div>`).join('')}</div>
    <div class="chart-labels" aria-hidden="true">${series.map(({label}) => `<span>${label}</span>`).join('')}</div></div>`;
}

export function entryList(items, full = false, icon) {
  if (!items.length) return empty('Nothing to report. Yet.');
  return `<ul class="entries">${items.map(entry => {
    const label = isPoop(entry) ? typeLabel(entry.type) : t('Mood check-in');
    const change = moodChange(entry);
    const details = [
      entry.before != null ? `${t('Before')} ${faces[entry.before]} ${t(moods[entry.before])}` : '',
      entry.mood != null ? `${t('After')} ${faces[entry.mood]} ${t(moods[entry.mood])}` : '',
      change != null ? `${decimal(change,true)} ${t('points')}` : '',
      entry.duration != null ? durationText(entry.duration) : '',
      full && entry.location ? `${t('Location')}: ${escapeHtml(locationLabel(entry,t))}` : '',
      entry.relief != null ? `${t('Relief')} ${entry.relief}/5` : ''
    ].filter(Boolean).join(' · ');
    const id = escapeHtml(entry.id);
    return `<li><div class="entry-content"><h3>${label}</h3>
      <time class="hint" datetime="${escapeHtml(entry.date)}">${dateFormat(new Date(entry.date),full ? {timeStyle:'short'} : {dateStyle:'medium',timeStyle:'short'})}</time>
      ${details ? `<p class="hint">${details}</p>` : ''}
      ${full && isPoop(entry) ? `<p class="recommendation">${recommendation(entry)[1]}</p>` : ''}
      ${full && entry.notes ? `<p>${escapeHtml(entry.notes)}</p>` : ''}</div>
      ${full ? `<div class="entry-actions"><button class="icon-button" data-action="edit" data-id="${id}" aria-label="${t('Edit entry')}">${icon('edit')}</button>
      <button class="icon-button" data-action="delete" data-id="${id}" aria-label="${t('Delete entry')}">${icon('trash')}</button></div>` : ''}</li>`;
  }).join('')}</ul>`;
}

export function dashboard(entries,session) {
  const now = new Date();
  const daily = metrics(entries.filter(entry => localDay(new Date(entry.date)) === localDay(now)));
  const recent = entries.filter(entry => new Date(entry.date) >= dayStart(now,-6) && new Date(entry.date) < dayStart(now,1));
  const action = session ? session.endedAt === null ? 'Finish poop' : 'Save check-in' : 'Start a poop';
  const copy = session ? session.endedAt === null ? 'The throne is occupied.' :
    'Timer stopped. Finish the debrief when you’re ready.' : jokes[now.getDate() % jokes.length];
  return `<section class="hero"><div class="hero-copy"><p class="eyebrow">${t('THE DAILY CHECK-IN')}</p>
    <h1>${t('Let that shit go.')}</h1><p>${t(copy)}</p>
    ${session ? `<strong class="timer" id="session-clock" role="timer" aria-label="${t('Session elapsed time')}"></strong>` : ''}
    <div class="hero-actions"><button class="primary" data-action="${session ? 'finish' : 'start'}">${t(action)}</button>
    <button class="secondary" data-action="${session ? 'discard' : 'add'}">${t(session ? 'Discard session' : 'Manual log')}</button></div></div>
    <div class="hero-art" aria-hidden="true"><img src="mascot.svg" alt=""></div></section>
    <div class="stats session-stats">
      ${stat('Daily poop count',countFormat(daily.count),t('Today'))}
      ${stat('Average duration',durationText(daily.average),t('Today · known durations'))}
      ${stat('Total bathroom time',durationText(daily.total),t('Today · known durations'))}
      ${stat('Average mood change',daily.change == null ? '—' : decimal(daily.change,true),t(daily.change == null ? 'No paired mood check-ins yet.' : 'points'))}
    </div>
    <div class="dashboard-grid">
      <section class="card"><div class="section-header"><div><h2>${t('Weekly rhythm')}</h2><p>${t('Bowel movements over the last 7 days')}</p></div><a class="text-link" href="#insights">${t('Insights')}</a></div>${weekly(recent)}</section>
      <section class="card"><div class="section-header"><div><h2>${t('Recent entries')}</h2><p>${t('What came out and how you felt')}</p></div><a class="text-link" href="#journal">${t('Journal')}</a></div>${entryList(entries.slice(0,3))}</section>
    </div>`;
}

const ranges = [[7,'Last 7 days'],[30,'Last 30 days'],[90,'Last 90 days'],[0,'All time']];
const selectOption = (value,label,selected) => `<option value="${value}" ${String(value) === String(selected) ? 'selected' : ''}>${label}</option>`;
const distribution = rows => `<ul class="breakdown">${rows.map(([label,count]) => `<li><span>${label}</span><strong>${countFormat(count)}</strong></li>`).join('')}</ul>`;
function frequencyTable(items,range) {
  if (!items.length) return empty('No bowel movements in this period.');
  const series = frequency(items,range);
  const max = series.reduce((value,point) => Math.max(value,point.count),1);
  return `<div class="frequency-scroll" tabindex="0" role="region" aria-label="${t('Frequency')}"><table class="frequency-table">
    <thead><tr><th scope="col">${t('Period')}</th><th scope="col">${t('Bowel movements')}</th></tr></thead><tbody>
    ${series.map(({label,count}) => `<tr><th scope="row">${label}</th><td>${countFormat(count)}<span aria-hidden="true" class="frequency-bar" style="width:${count/max*100}%"></span></td></tr>`).join('')}</tbody></table></div>`;
}

export function insights(entries,range,geoRange = 7) {
  const now = new Date();
  const start = range ? dayStart(now,1-range) : null;
  const items = entries.filter(entry => isPoop(entry) && (!start || (new Date(entry.date) >= start && new Date(entry.date) < dayStart(now,1))));
  const {count,total,average,paired,improved,change} = metrics(items);
  const rows = items.some(entry => entry.before != null || entry.mood != null);
  const relief = items.some(entry => entry.relief != null);
  const wisdom = paired < 3 ? t('Log more sessions with both moods to see a pattern. The throne values peer review.') :
    language === 'es'
      ? `El ánimo mejoró en ${improved} de ${paired} sesiones con ambos registros. El trono observa los datos y se guarda el veredicto.`
      : `Mood improved after ${improved} of ${paired} sessions with both moods recorded. The throne observes the numbers and withholds its verdict.`;
  return `${heading('Insights')}<label for="insight-range">${t('Time range')}</label>
    <select id="insight-range">${ranges.map(([value,label]) => selectOption(value,t(label),range)).join('')}</select>
    <div class="stats session-stats">
      ${stat('Bowel movements',countFormat(count))}${stat('Total bathroom time',durationText(total))}
      ${stat('Average duration',durationText(average))}${stat('Mood improved',paired ? percent(improved/paired) : '—',t('Paired mood entries only'))}
      ${stat('Average mood change',change == null ? '—' : decimal(change,true),t(change == null ? 'No paired mood check-ins yet.' : 'points'))}
    </div>
    <section class="card"><h2>${t('Frequency')}</h2>${frequencyTable(items,range)}</section>
    ${geographyView(entries,geoRange)}
    <div class="stats insights-grid">
      <section class="card"><h2>${t('Bristol distribution')}</h2>${count ? distribution([1,2,3,4,5,6,7,0,null].map(type =>
        [typeLabel(type),items.filter(entry => entry.type === type).length])) : empty('No Bristol classifications in this period.')}</section>
      <section class="card"><h2>${t('Mood comparison')}</h2>${rows ? `<table class="mood-table"><thead><tr><th scope="col">${t('Mood')}</th><th scope="col">${t('Before')}</th><th scope="col">${t('After')}</th></tr></thead><tbody>
        ${moods.map((mood,index) => `<tr><th scope="row">${t(mood)}</th><td>${items.filter(entry => entry.before === index).length}</td><td>${items.filter(entry => entry.mood === index).length}</td></tr>`).join('')}</tbody></table>` : empty('No mood data in this period.')}</section>
      <section class="card"><h2>${t('Relief distribution')}</h2>${relief ? distribution([1,2,3,4,5].map(score => [`${score}/5`,items.filter(entry => entry.relief === score).length])) : empty('No relief scores in this period.')}</section>
      <section class="card"><h2>${t('The Wisdom of the Throne')}</h2><p class="hint">${wisdom}</p></section>
    </div>`;
}

function geographyView(entries,range) {
  const {rows,unlocated} = geography(entries,range);
  const total = rows.reduce((sum,row) => sum + row.count,0);
  const label = row => escapeHtml(locationLabel(row.entry,t));
  return `<section class="card settings-card" aria-labelledby="geography-title">
    <h2 id="geography-title">${t('Poop Geography')}</h2>
    <label for="geography-range">${t('Location history period')}</label>
    <select id="geography-range">${ranges.filter(([days]) => [7,30,0].includes(days)).map(([days,name]) => selectOption(days,t(name),range)).join('')}</select>
    <p class="hint">${t('Records with a location')}: ${countFormat(total)} · ${t('Records without a location')}: ${countFormat(unlocated)}</p>
    ${rows.length ? `<p>${t('Favorite Throne')}: <strong>${label(rows[0])}</strong></p>
      <p>${t('Distinct locations')}: ${countFormat(rows.length)}</p>
      <ul class="breakdown">${rows.map(row => `<li><span>${label(row)}</span><strong>${countFormat(row.count)} · ${percent(row.count/total)}</strong></li>`).join('')}</ul>` :
      empty('No bowel movement locations in this period.')}
    </section>`;
}

export function journalResults(entries,filters,icon) {
  const groups = new Map();
  const needle = filters.query.trim().toLocaleLowerCase(locale());
  for (const entry of entries) {
    const date = localDay(new Date(entry.date));
    if (filters.date && filters.date !== date) continue;
    if (filters.mood !== '' && ![entry.before,entry.mood].includes(Number(filters.mood))) continue;
    if (filters.type !== '' && (!isPoop(entry) || (filters.type === 'legacy' ? entry.type !== null : entry.type !== Number(filters.type)))) continue;
    if (needle && !entry.notes.toLocaleLowerCase(locale()).includes(needle)) continue;
    if (!groups.has(date)) groups.set(date,[]);
    groups.get(date).push(entry);
  }
  if (!groups.size) return empty(entries.length ? 'No entries match these filters.' : 'Nothing to report. Yet.');
  return [...groups].map(([key,items]) => `<section class="journal-group"><h2>${dateFormat(new Date(key + 'T12:00:00'),{dateStyle:'full'})}</h2>${entryList(items,true,icon)}</section>`).join('');
}

export function journal(entries,filters,icon) {
  return `${heading('Journal','Your bowel movements, moods, and notes.')}
  <div class="filters">
    <label>${t('Search notes')}<input id="filter-query" name="query" type="search" value="${escapeHtml(filters.query)}"></label>
    <label>${t('Filter by date')}<input id="filter-date" name="date" type="date" value="${escapeHtml(filters.date)}"></label>
    <label>${t('Filter by mood')}<select id="filter-mood" name="mood">${selectOption('',t('Any mood'),filters.mood)}${moods.map((mood,index) => selectOption(index,t(mood),filters.mood)).join('')}</select></label>
    <label>${t('Filter by Bristol type')}<select id="filter-type" name="type">${selectOption('',t('Any Bristol type'),filters.type)}${[1,2,3,4,5,6,7,0,null].map(type => selectOption(type ?? 'legacy',typeLabel(type),filters.type)).join('')}</select></label>
  </div><button class="secondary" data-action="reset-filters">${t('Clear filters')}</button>
  <section class="card journal-results" aria-label="${t('Journal entries')}" id="journal-results">${journalResults(entries,filters,icon)}</section>`;
}

export function settings(dark,gutEnabled = true,reminder = null) {
  const privacy = [
    'Journal entries, meditation history, session drafts, and preferences stay in this browser profile. PoopZen sends no journal data to a server and uses no accounts or trackers. Your hosting provider can receive ordinary page requests.',
    'Clearing browser data or switching browsers can make entries inaccessible. Export a backup or delete your journal here. Exported files may contain sensitive personal information.',
    'PoopZen is for personal tracking and general wellbeing. It cannot diagnose medical conditions.',
    'For persistent or concerning symptoms, contact a healthcare professional. For severe or sudden symptoms, seek urgent medical care.'
  ];
  return `<div class="page-heading"><h1>${t('Settings')}</h1><p>PoopZen 1.4.0 — ${t('Words of Shitdom')}</p></div>
  <section class="card settings-card"><div class="section-header"><div><h2>${t('Appearance')}</h2><p>${t('Dim the lights. The toilet has seen enough.')}</p></div></div><button class="secondary" data-action="theme" aria-pressed="${dark}">${t('Dark mode')}</button></section>
  <section class="card settings-card"><h2>${t('Wellbeing preferences')}</h2>
    <label class="poop-check"><input id="gut-enabled" type="checkbox" ${gutEnabled ? 'checked' : ''}> ${t('Gut Health Check alerts')}</label>
    ${reminder === null ? '' : `<label class="poop-check"><input id="inactivity-enabled" type="checkbox" ${reminder ? 'checked' : ''}> ${t('24-hour inactivity reminder')}</label>
      <p class="hint">${t('Android may deliver the reminder later to save battery.')}</p>`}
    </section>
  <section class="card settings-card"><div class="section-header"><h2>${t('Your data')}</h2></div><div class="settings-actions">
    <button class="secondary" data-action="export">${t('Export JSON')}</button><button class="secondary" data-action="csv">${t('Export CSV')}</button>
    <button class="secondary" data-action="import">${t('Import JSON backup')}</button></div>
    <div id="export-result" hidden>
      <p class="hint" role="status">${t('Your export is ready. If the download was blocked, use the link or copy the text below.')}</p>
      <a class="secondary" id="export-download">${t('Download file')}</a>
      <details id="export-text-details"><summary>${t('Copy export text')}</summary>
        <label for="export-text">${t('Export contents')}</label>
        <textarea id="export-text" rows="5" readonly spellcheck="false"></textarea>
        <button class="secondary" type="button" data-action="copy-export">${t('Copy text')}</button>
      </details>
    </div></section>
  <section class="card settings-card"><div class="section-header"><h2>${t('Privacy and wellness')}</h2></div>${privacy.map(text => `<p>${t(text)}</p>`).join('')}
    <div class="footer-links"><a href="privacy.html">${t('Privacy policy')}</a><a href="about.html">${t('About & audio credits')}</a></div></section>
  <section class="card settings-card"><div class="section-header"><h2>${t('Clear journal')}</h2></div><button class="danger" data-action="clear">${t('Delete all entries')}</button></section>`;
}
