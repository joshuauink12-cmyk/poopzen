import {t} from './i18n.js';
import {dateFormat, durationText} from './views.js';
import {audioView, cancelZenCues, playCue, startMeditationAudio, pauseMeditationAudio,
  resumeMeditationAudio, finishMeditationAudio, sessionAudioView, soundscapeOptions} from './zen-audio.js';
import {localized, practices, moods, recommendations, meditationRecords,
  mergeMeditations, updateMeditationMood} from './meditation.js';

const quick = [
  {id:'quick-breathing',track:'sacred-river',label:'Guided breathing',seconds:60,cues:['Breathe in gently.','Breathe out gently.'],breathing:true},
  {id:'quick-relaxation',track:'sacred-rain',label:'Relaxation',seconds:120,cues:['Let your shoulders settle.','Soften your jaw and rest your hands.']},
  {id:'quick-mindfulness',track:'natural-release',label:'Mindfulness',seconds:180,cues:['Notice what you can hear.','Notice the points where your body is supported.','Let your attention return to a natural breath.']}
];
const title = practice => practice.title ? localized(practice.title) : t(practice.label);
const options = Object.entries(moods).map(([id,label]) => ({id,label}));
const moodSelect = (field,label) => `<label for="${field}">${t(label)}</label>
  <select id="${field}"><option value="">${t('Skip mood tracking')}</option>
  ${options.map(({id,label}) => `<option value="${id}" ${(field === 'zen-before' ? before : after) === id ? 'selected' : ''}>${t(label)}</option>`).join('')}</select>`;
function find(id) { return practices.find(practice => practice.id === id); }
let exercise;
let selected;
let setupTrack;
let before = '';
let after = '';
let recommendation = '';
let result;
let error = '';

function sessionView() {
  const {practice} = exercise;
  return `<section class="card zen-session" aria-labelledby="zen-session-heading">
    <h2 id="zen-session-heading" tabindex="-1">${title(practice)}</h2>
    <div class="zen-orb" aria-hidden="true"><img src="mascot.svg" alt="" width="90" height="90"></div>
    <p class="zen-cue" role="status"></p>
    <p class="hint" id="zen-breath-phase"></p>
    <strong class="zen-clock" role="timer" aria-label="${t('Time remaining')}"></strong>
    <progress id="zen-progress" max="${practice.seconds}" value="0" aria-label="${t('Meditation progress')}"></progress>
    <div class="zen-actions"><button class="primary" data-action="zen-toggle">${t(exercise.started == null ? 'Resume' : 'Pause')}</button>
      ${practice.title ? `<button class="secondary" data-action="zen-restart">${t('Restart')}</button>` : ''}
      <button class="secondary" data-action="zen-stop">${t('Stop')}</button></div>
    ${sessionAudioView()}
    </section>`;
}

function historyView() {
  let records;
  try { records = meditationRecords().sort((a,b) => b.date.localeCompare(a.date)); }
  catch { return `<p class="audio-error" role="status">${t('Meditation history is unavailable.')}</p>`; }
  const total = records.reduce((sum,record) => sum + record.seconds,0);
  const pairs = records.filter(record => record.before && record.after);
  const moodText = id => id ? t(moods[id]) : '—';
  return `<details class="card zen-history"><summary>${t('Meditation history')}</summary>
    <dl class="zen-totals"><div><dt>${t('Completed sessions')}</dt><dd>${records.length}</dd></div>
      <div><dt>${t('Total meditation minutes')}</dt><dd>${total/60}</dd></div>
      <div><dt>${t('Sessions with both moods')}</dt><dd>${pairs.length}</dd></div></dl>
    ${pairs.length ? `<table class="mood-table"><thead><tr><th scope="col">${t('Mood')}</th><th scope="col">${t('Before')}</th><th scope="col">${t('After')}</th></tr></thead>
      <tbody>${options.map(({id,label}) => `<tr><th scope="row">${t(label)}</th><td>${pairs.filter(record => record.before === id).length}</td>
        <td>${pairs.filter(record => record.after === id).length}</td></tr>`).join('')}</tbody></table>` : ''}
    ${records.length ? `<ul class="breakdown">${records.slice(0,30).map(record => `<li><span><strong>${title(find(record.practice))}</strong><br>
      ${dateFormat(new Date(record.date),{dateStyle:'medium',timeStyle:'short'})}</span>
      <span>${durationText(record.seconds)}<br>${moodText(record.before)} / ${moodText(record.after)}</span></li>`).join('')}</ul>` :
      `<p class="hint">${t('No completed meditations yet.')}</p>`}
    ${records.length > 30 ? `<p class="hint">${t('Showing the 30 most recent sessions. Your JSON backup includes every session.')}</p>` : ''}
    ${records.length ? `<button class="secondary" data-action="clear-meditations">${t('Delete meditation history')}</button>` : ''}
    </details>`;
}

export function zenView() {
  return `<div class="page-heading"><h1 tabindex="-1">${t('Zen Corner')}</h1><p>${t('Leave the toilet first, then choose a short practice.')}</p></div>
    ${exercise ? sessionView() : ''}
    ${result ? `<section class="card zen-session"><h2>${t('Practice complete.')}</h2><p>${title(result.practice)}</p>
      ${result.saved ? moodSelect('zen-after','How do you feel after the meditation?') : ''}
      <button type="button" class="secondary" data-action="zen-done">${t('Done')}</button></section>` : ''}
    ${error ? `<p class="audio-error" role="status">${t(error)}</p>` : ''}
    ${selected && !exercise ? `<section class="card zen-session" aria-labelledby="zen-setup-title">
      <h2 id="zen-setup-title" tabindex="-1">${title(selected)}</h2>
      ${moodSelect('zen-before','How do you feel before the meditation?')}
      <label for="zen-session-track">${t('Meditation soundtrack')}</label>
      <select id="zen-session-track"><option value="silent" ${setupTrack === 'silent' ? 'selected' : ''}>${t('Silence')}</option>${soundscapeOptions(setupTrack)}</select>
      <p class="hint">${t('The suggested soundscape is selected. Choose Silence to practice without music.')}</p>
      <button class="primary" data-action="zen-begin">${t('Begin meditation')}</button></section>` : ''}
    <div class="stats insights-grid">${practices.map(practice => `<section class="card">
      <div class="section-header"><div><h2>${title(practice)}</h2><p>${durationText(practice.seconds)}</p></div></div>
      <button class="secondary" data-action="zen-select" data-exercise="${practice.id}" aria-label="${t('Choose meditation')} · ${title(practice)}">${t('Choose meditation')}</button>
    </section>`).join('')}
    <section class="card"><h2>${t('Find a practice')}</h2>
      <label for="zen-recommend">${t('How are you feeling?')}</label>
      <select id="zen-recommend"><option value="">${t('Choose a mood')}</option>
      ${options.map(({id,label}) => `<option value="${id}" ${recommendation === id ? 'selected' : ''}>${t(label)}</option>`).join('')}</select>
      <p class="hint">${t('Optional suggestions for general wellbeing.')}</p>
      <p id="zen-recommendation" role="status"></p>
      <button class="secondary" data-action="zen-recommended" ${recommendation ? '' : 'hidden'}>${t('Choose suggested meditation')}</button>
    </section></div>
    ${audioView()}
    ${historyView()}
    <details class="card zen-history" id="zen-quick" ${exercise && !exercise.practice.title ? 'open' : ''}><summary>${t('Quick practices')}</summary>
      <div class="zen-actions">${quick.map(({id,label}) =>
        `<button class="secondary" data-action="zen-start" data-exercise="${id}" aria-label="${t('Start')} · ${t(label)}">${t(label)}</button>`).join('')}</div>
      <h3>${t('A short walk')}</h3><p>${t('If it’s comfortable, take a short walk and notice what you can see and hear.')}</p></details>
    <p class="hint">${t('Go at your own pace. Breathe naturally whenever you like.')}</p>
    <p class="hint" id="zen-summary"></p>`;
}

function launch(practice,track,initialMood) {
  cancelZenCues();
  result = null;
  error = '';
  after = '';
  exercise = {practice,track,initialMood,started:performance.now(),elapsed:0,lastCue:0};
  selected = null;
  startMeditationAudio(track,!practice.title);
  playCue('start');
}

export function zenAction(action,id) {
  const now = performance.now();
  if (action === 'zen-select' || action === 'zen-recommended') {
    selected = find(action === 'zen-select' ? id : recommendations[recommendation]);
    if (exercise) {
      cancelZenCues();
      finishMeditationAudio();
      exercise = null;
    }
    result = null;
    setupTrack = selected.track;
    before = action === 'zen-recommended' ? recommendation : '';
    return '#zen-setup-title';
  }
  if (action === 'zen-begin' && selected) {
    launch(selected,setupTrack,before || null);
    return '#zen-session-heading';
  }
  if (action === 'zen-start') {
    const practice = quick.find(item => item.id === id);
    if (practice) launch(practice,practice.track,null);
    return '#zen-session-heading';
  }
  if (action === 'zen-toggle' && exercise) {
    if (exercise.started == null) {
      exercise.started = now;
      resumeMeditationAudio();
    } else {
      cancelZenCues();
      exercise.elapsed += now-exercise.started;
      exercise.started = null;
      pauseMeditationAudio();
    }
    return '[data-action="zen-toggle"]';
  }
  if (action === 'zen-restart' && exercise) {
    launch(exercise.practice,exercise.track,exercise.initialMood);
    return '#zen-session-heading';
  }
  if (action === 'zen-stop') {
    cancelZenCues();
    finishMeditationAudio();
    exercise = null;
  }
  if (action === 'zen-done' && result) {
    if (result.saved) {
      try { updateMeditationMood(result.id,after || null); }
      catch { error = 'Meditation history could not be saved.'; }
    }
    result = null;
  }
  return 'h1';
}

export function pauseZenForBackground() {
  if (exercise?.started == null) return false;
  zenAction('zen-toggle');
  return true;
}

export function updateZen(onComplete) {
  const suggestion = document.getElementById('zen-recommendation');
  if (suggestion && recommendation && !suggestion.textContent) {
    suggestion.textContent = title(find(recommendations[recommendation]));
  }
  if (!exercise) return;
  const {practice,started} = exercise;
  const elapsed = Math.floor((exercise.elapsed + (started == null ? 0 : performance.now()-started))/1000);
  if (elapsed >= practice.seconds) {
    if (practice.title) {
      const id = crypto.randomUUID();
      result = {id,practice,saved:false};
      try {
        mergeMeditations([{id,practice:practice.id,date:new Date().toISOString(),seconds:practice.seconds,
          before:exercise.initialMood,after:null}]);
        result.saved = true;
      } catch { error = 'Meditation history could not be saved.'; }
    }
    exercise = null;
    cancelZenCues();
    finishMeditationAudio();
    playCue('complete');
    onComplete(t('Practice complete.'));
    return;
  }
  const cue = document.querySelector('.zen-cue');
  if (!cue) return;
  const phase = Math.floor(elapsed/4)%2;
  const message = practice.steps
    ? localized(practice.steps.findLast(([second]) => second <= elapsed).slice(1))
    : t(practice.cues[Math.floor(elapsed/(practice.breathing ? 4 : 20))%practice.cues.length]);
  if (practice.breathing && started != null && exercise.lastCue !== phase) {
    exercise.lastCue = phase;
    playCue(phase ? 'exhale' : 'inhale');
  }
  if (cue.textContent !== message) cue.textContent = message;
  if (practice.title && practice.breathing) {
    document.getElementById('zen-breath-phase').textContent = t(phase ? 'Breathe out gently.' : 'Breathe in gently.');
  }
  document.querySelector('.zen-clock').textContent = durationText(practice.seconds-elapsed);
  document.getElementById('zen-progress').value = elapsed;
  document.querySelector('.zen-orb').dataset.phase = practice.breathing ? (phase ? 'out' : 'in') : '';
}

document.addEventListener('change',event => {
  const {id,value} = event.target;
  if (exercise && ['track','sessionTrack'].includes(event.target.dataset.audio)) exercise.track = value;
  if (id === 'zen-before') before = value;
  if (id === 'zen-session-track') setupTrack = value;
  if (id === 'zen-after') {
    after = value;
    if (result?.saved) {
      try { updateMeditationMood(result.id,after || null); }
      catch { error = 'Meditation history could not be saved.'; }
    }
  }
  if (id === 'zen-recommend') {
    recommendation = value;
    document.getElementById('zen-recommendation').textContent = value ? title(find(recommendations[value])) : '';
    document.querySelector('[data-action="zen-recommended"]').hidden = !value;
  }
});
