import {keepAwake} from './wake.js';
import {track as award} from './hall-store.js';
import {t} from './i18n.js';
import {dateFormat, durationText} from './views.js';
import {voiceEnabled, voiceView, updateNarration, audioView, cancelZenCues, playCue, startMeditationAudio, pauseMeditationAudio,
  resumeMeditationAudio, finishMeditationAudio, sessionAudioView, soundscapeOptions} from './zen-audio.js';
import {quick, quickSession, phaseAt, localized, practices, moods, recommendations, meditationRecords,
  mergeMeditations, updateMeditationMood} from './meditation.js';

const title = practice => practice.title ? localized(practice.title) : localized(practice.label);
const options = Object.entries(moods).map(([id,label]) => ({id,label}));
const moodSelect = (field,label) => `<label for="${field}">${t(label)}</label>
  <select id="${field}"><option value="">${t('Skip mood tracking')}</option>
  ${options.map(({id,label}) => `<option value="${id}" ${(field === 'zen-before' ? before : after) === id ? 'selected' : ''}>${t(label)}</option>`).join('')}</select>`;
function find(id) { return practices.find(practice => practice.id === id); }
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let exercise;
let selected;
let setupTrack;
let before = '';
let after = '';
let recommendation = '';
let result;
let error = '';

const safety = () => `<p class="hint">${t('Breathe naturally. Stop if you feel dizzy or uncomfortable.')}</p>`;
const paths = [
  'M4 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M5 16h4a3 3 0 1 1-3 3',
  'M12 3C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-12ZM8 15q0 3 3 3',
  'M2 20 9 6l4 8 3-5 6 11ZM6 12l3 1 2-3',
  'M12 20Q2 20 2 10q8 0 10 10Q14 10 22 10 22 20 12 20ZM7 11Q7 7 12 3q5 4 5 8',
  'M3 8q4-4 9 0t9 0M3 13q4-4 9 0t9 0M3 18q4-4 9 0t9 0',
  'M3 20Q3 3 21 3q0 17-18 17Zm0 0L15 9',
  'M12 3a9 9 0 1 1-6 2',
  'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 3v6m-3-3h6'
];
const symbol = index => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[index]}"/></svg>`;
const clock = seconds => [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
function sessionView() {
  const {practice} = exercise;
  return `<section class="card zen-session zen-player" aria-labelledby="zen-session-heading">
    <p class="eyebrow">${t(practice.title ? 'Guided meditations' : 'Quick exercises')} · ${practice.seconds/60} min</p>
    <h1 id="zen-session-heading" tabindex="-1">${title(practice)}</h1>
    <div class="zen-orb" aria-hidden="true">${symbol(practice.title ? practices.indexOf(practice) : practice.pace ? 0 : 3)}</div>
    <p id="zen-breath-phase"><strong role="status"></strong> <span></span></p>
    <p class="zen-cue" role="status"></p>
    ${practice.id==='ground' ? `<p class="hint">${t('Pause for more time or skip ahead.')}</p><button class="secondary" data-action="zen-next">${t('Next sense')}</button>` : ''}
    <div class="zen-clock" role="timer"><span>${t('Elapsed')} <b></b></span><span>${t('Remaining')} <b></b></span></div>
    <progress id="zen-progress" max="${practice.seconds}" value="0" aria-label="${t('Meditation progress')}"></progress>
    <div class="zen-actions zen-transport"><button class="primary" data-action="zen-toggle">${t(exercise.started == null ? 'Resume' : 'Pause')}</button>
      <button class="secondary" data-action="zen-restart">${t('Restart')}</button>
      <button class="secondary" data-action="zen-stop">${t('Stop')}</button></div>
    ${safety()}${sessionAudioView()}
    <span id="zen-summary"></span></section>`;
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

function library() {
  return `<div class="zen-library">
    <div class="zen-banner"><div><h1 tabindex="-1">${t('Zen Corner')}</h1>
      <p>${t('A little space to breathe. Leave the throne first.')}</p></div>
      <img src="mascot.svg" width="82" height="82" alt=""></div>
    <div class="zen-jump">${[['guided','Guided meditations'],['quick','Quick exercises'],['audio-title','Soundscapes']].map(([key,label]) =>
      `<button class="secondary" data-jump="zen-${key}">${t(label)}</button>`).join('')}</div>
    ${voiceView()}
    <h2 tabindex="-1" id="zen-guided">${t('Guided meditations')}</h2>
    <div class="zen-grid">${practices.map((practice,i) => `<article class="card zen-choice">
      ${symbol(i)}<div><h3>${title(practice)}</h3><p class="hint">${localized(practice.summary)}</p></div>
      <button data-action="zen-select" data-exercise="${practice.id}" aria-label="${t('Choose meditation')} · ${title(practice)}" aria-describedby="minutes-${i}"><span id="minutes-${i}">${practice.seconds/60} min</span> ›</button>
    </article>`).join('')}</div>
    <section class="zen-suggest">
      <label for="zen-recommend">${t('Find a practice')} · ${t('How are you feeling?')}</label>
      <select id="zen-recommend"><option value="">${t('Choose a mood')}</option>
      ${options.map(({id,label}) => `<option value="${id}" ${recommendation === id ? 'selected' : ''}>${t(label)}</option>`).join('')}</select>
      <p id="zen-recommendation" role="status"></p>
      <button class="secondary" data-action="zen-recommended" ${recommendation ? '' : 'hidden'}>${t('Choose suggested meditation')}</button>
    </section>
    ${historyView()}
    <h2 tabindex="-1" id="zen-quick">${t('Quick exercises')}</h2>${safety()}
    <div class="zen-grid">${quick.map(item => `<article class="card zen-short">
      <div><h3>${title(item)}</h3><p class="hint">${localized(item.summary)}</p></div>
      ${item.id==='box' ? `<label class="poop-check"><input id="zen-holds" type="checkbox">${t('Optional four-second holds')}</label>` : ''}
      <div class="zen-actions">${item.minutes.length===1 ? `<span>${item.minutes[0]} min</span>` :
        `<select id="length-${item.id}" aria-label="${title(item)} · ${t('Duration')}">${item.minutes.map(m=>`<option value="${m}">${m} min</option>`).join('')}</select>`}
      <button class="secondary" data-action="zen-start" data-exercise="${item.id}" aria-label="${t('Start')} · ${title(item)}">${t('Start')} ›</button></div>
    </article>`).join('')}</div>
    ${audioView()}</div>`;
}

document.addEventListener('click',event => {
  const jump = event.target.closest('[data-jump]');
  if (!jump) return;
  const heading = document.getElementById(jump.dataset.jump);
  heading.focus({preventScroll:true});
  heading.scrollIntoView();
});

export function zenView() {
  if (exercise) return sessionView();
  if (!selected && !result) return (error ? `<p role="status">${t(error)}</p>` : '') + library();
  return `${result ? `<section class="card zen-session"><h1 tabindex="-1">${t('Practice complete.')}</h1><p>${title(result.practice)}</p>
      ${result.saved ? moodSelect('zen-after','How do you feel after the meditation?') : ''}
      <button type="button" class="secondary" data-action="zen-done">${t('Done')}</button></section>` : ''}
    ${error ? `<p class="audio-error" role="status">${t(error)}</p>` : ''}
    ${selected && !exercise ? `<section class="card zen-session" aria-labelledby="zen-setup-title">
      <h1 id="zen-setup-title" tabindex="-1">${title(selected)}</h1>
      <p>${localized(selected.summary)} · ${selected.seconds/60} min</p>${safety()}
      ${voiceView()}
      ${moodSelect('zen-before','How do you feel before the meditation?')}
      <label for="zen-session-track">${t('Meditation soundtrack')}</label>
      <select id="zen-session-track"><option value="silent" ${setupTrack === 'silent' ? 'selected' : ''}>${t('Silence')}</option>${soundscapeOptions(setupTrack)}</select>
      <p class="hint">${t('The suggested soundscape is selected. Choose Silence to practice without music.')}</p>
      <button class="secondary" data-action="zen-stop">${t('Cancel')}</button>
      <button class="primary" data-action="zen-begin">${t('Begin meditation')}</button></section>` : ''}`;
}

function launch(practice,track,initialMood) {
  cancelZenCues();
  result = null;
  error = '';
  after = '';
  exercise = {practice,track,initialMood,started:performance.now(),elapsed:0,lastCue:practice.pace?.[0]===0 ? 0 : null};
  selected = null;
  keepAwake(true);
  startMeditationAudio(track,!practice.title);
  if (!voiceEnabled()) playCue('start');
}

export function zenAction(action,id) {
  const now = performance.now();
  if (action === 'zen-select' || action === 'zen-recommended') {
    selected = find(action === 'zen-select' ? id : recommendations[recommendation]);
    if (exercise) {
      cancelZenCues();
      keepAwake(false);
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
    if (practice) {
      const minutes = Number(document.getElementById('length-'+id)?.value || practice.minutes[0]);
      launch(quickSession(practice,minutes,document.getElementById('zen-holds').checked),practice.track,null);
    }
    return '#zen-session-heading';
  }
  if (action === 'zen-next' && exercise?.practice.id === 'ground') {
    const current = exercise.elapsed+(exercise.started == null ? 0 : now-exercise.started);
    const next = exercise.practice.steps.find(([second]) => second*1000>current);
    if (next) {
      exercise.elapsed = next[0]*1000;
      if (exercise.started != null) exercise.started = now;
    }
    return '#zen-session-heading';
  }
  if (action === 'zen-toggle' && exercise) {
    if (exercise.started == null) {
      exercise.started = now;
      keepAwake(true);
      resumeMeditationAudio();
    } else {
      cancelZenCues();
      exercise.elapsed += now-exercise.started;
      exercise.started = null;
      keepAwake(false);
      pauseMeditationAudio();
    }
    return '[data-action="zen-toggle"]';
  }
  if (action === 'zen-restart' && exercise) {
    launch(exercise.practice,exercise.track,exercise.initialMood);
    return '#zen-session-heading';
  }
  if (action === 'zen-stop') {
    const focus = selected?.id || exercise?.practice.id;
    selected = null;
    cancelZenCues();
    keepAwake(false);
    finishMeditationAudio();
    exercise = null;
    return focus ? `[data-exercise="${focus}"]` : 'h1';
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
  const suggestion = recommendation && document.getElementById('zen-recommendation');
  if (suggestion && recommendation && !suggestion.textContent) {
    suggestion.textContent = title(find(recommendations[recommendation]));
  }
  if (!exercise) return;
  const {practice,started} = exercise;
  const exact = (exercise.elapsed + (started == null ? 0 : performance.now()-started))/1000;
  const elapsed = Math.floor(exact);
  if (elapsed >= practice.seconds) {
    keepAwake(false);
    award(practice.title?'guided':'quick',{id:practice.id,seconds:practice.seconds});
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
  if (started != null) updateNarration(practice,exact);
  const cue = document.querySelector('.zen-cue');
  if (!cue) return;
  if (cue.dataset.second === String(elapsed) && cue.dataset.reduced === String(reduceMotion.matches)) return;
  cue.dataset.second = elapsed;
  cue.dataset.reduced = reduceMotion.matches;
  const phase = phaseAt(practice,exact);
  const message = localized(practice.steps.findLast(([second]) => second <= elapsed).slice(1));
  if (cue.textContent !== message) cue.textContent = message;
  const orb = document.querySelector('.zen-orb');
  const label = document.querySelector('#zen-breath-phase strong');
  const name = phase?.name || '';
  const token = phase ? Math.round(exact-phase.position) : null;
  if (started != null && exercise.lastCue !== token) {
    exercise.lastCue = token;
    cancelZenCues();
    if (!voiceEnabled() && phase && phase.position < .75 && ['in','out'].includes(name)) playCue(name==='in'?'inhale':'exhale');
  }
  const motion = Boolean(phase && orb.animate && !reduceMotion.matches);
  if (orb.dataset.phase !== name || orb.dataset.motion !== String(motion) || orb.dataset.token !== String(token)) {
    orb.dataset.phase = name;
    orb.dataset.token = token;
    orb.dataset.motion = String(motion);
    label.textContent = phase ? t({in:'Inhale',out:'Exhale',full:'Rest after inhaling',empty:'Rest after exhaling'}[name])+' · '+phase.duration+' s' : '';
    orb.getAnimations?.().forEach(animation => animation.cancel());
    if (motion) {
      const small = {transform:'scale(.78)'}, large = {transform:'scale(1.16)'};
      const frames = {in:[small,large],out:[large,small],full:[large,large],empty:[small,small]};
      const animation = orb.animate(frames[name],{duration:phase.duration*1000,easing:'ease-in-out',fill:'both'});
      if (started == null) animation.pause();
      animation.currentTime = phase.position*1000;
    }
  }
  const progress = document.getElementById('zen-progress');
  if (progress.dataset.second !== String(elapsed)) {
    progress.dataset.second = elapsed;
    progress.value = elapsed;
    document.querySelector('#zen-breath-phase span').textContent = phase ? ' · '+t('Remaining')+' '+Math.ceil(phase.duration-phase.position)+' s' : '';
    const times = document.querySelectorAll('.zen-clock b');
    times[0].textContent = clock(elapsed);
    times[1].textContent = clock(practice.seconds-elapsed);
    const next = document.querySelector('[data-action="zen-next"]');
    if (next) next.disabled = elapsed >= practice.steps.at(-1)[0];
  }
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
