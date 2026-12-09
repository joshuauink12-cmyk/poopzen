import {t} from './i18n.js';
import {durationText} from './views.js';
import {audioView, cancelZenCues, playCue} from './zen-audio.js';

const exercises = [
  {label:'Guided breathing',seconds:60,cues:['Breathe in gently.','Breathe out gently.']},
  {label:'Relaxation',seconds:120,cues:['Let your shoulders settle.','Soften your jaw and rest your hands.']},
  {label:'Mindfulness',seconds:180,cues:['Notice what you can hear.','Notice the points where your body is supported.','Let your attention return to a natural breath.']}
];
let exercise = null;
export function zenView() {
  return `<div class="page-heading"><h1>${t('Zen Corner')}</h1><p>${t('Leave the toilet first, then choose a short practice.')}</p></div>
    <div class="stats insights-grid">${exercises.map(({label,seconds},id) => `<section class="card">
    <div class="section-header"><div><h2>${t(label)}</h2><p>${durationText(seconds)}</p></div></div>
    ${exercise?.id === id ? `<div class="zen-orb" aria-hidden="true"></div>
      <p class="zen-cue" role="status"></p><strong class="zen-clock" role="timer" aria-label="${t('Time remaining')}"></strong>
      <div class="zen-actions"><button class="primary" data-action="zen-toggle">${t(exercise.started == null ? 'Resume' : 'Pause')}</button>
      <button class="secondary" data-action="zen-stop">${t('Stop')}</button></div>` :
      `<button class="secondary" data-action="zen-start" data-exercise="${id}" aria-label="${t('Start')} · ${t(label)}">${t('Start')}</button>`}
    </section>`).join('')}
    <section class="card"><h2>${t('A short walk')}</h2><p>${t('If it’s comfortable, take a short walk and notice what you can see and hear.')}</p></section></div>
    <p class="hint">${t('Go at your own pace. Breathe naturally whenever you like.')}</p>
    <p class="hint" id="zen-summary"></p>${audioView()}`;
}

export function zenAction(action,id) {
  const now = performance.now();
  if (action === 'zen-start' && exercises[id]) {
    cancelZenCues();
    exercise = {id,started:now,elapsed:0,lastCue:0};
    playCue('start');
  }
  if (action === 'zen-toggle' && exercise) {
    if (exercise.started == null) exercise.started = now;
    else {
      cancelZenCues();
      exercise.elapsed += now-exercise.started;
      exercise.started = null;
    }
  }
  if (action === 'zen-stop') {
    cancelZenCues();
    exercise = null;
  }
}

export function updateZen(onComplete) {
  if (!exercise) return;
  const {cues,seconds} = exercises[exercise.id];
  const elapsed = Math.floor((exercise.elapsed + (exercise.started == null ? 0 : performance.now()-exercise.started))/1000);
  if (elapsed >= seconds) {
    exercise = null;
    cancelZenCues();
    playCue('complete');
    onComplete(t('Practice complete.'));
    return;
  }
  const cue = document.querySelector('.zen-cue');
  if (!cue) return;
  const index = Math.floor(elapsed / (exercise.id === 0 ? 4 : 20)) % cues.length;
  if (exercise.id === 0 && exercise.started != null && exercise.lastCue !== index) {
    exercise.lastCue = index;
    playCue(index ? 'exhale' : 'inhale');
  }
  const message = t(cues[index]);
  if (cue.textContent !== message) cue.textContent = message;
  document.querySelector('.zen-clock').textContent = durationText(seconds-elapsed);
  document.querySelector('.zen-orb').dataset.phase = exercise.id === 0 ? (index ? 'out' : 'in') : '';
}
