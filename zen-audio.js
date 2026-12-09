import {t} from './i18n.js';

const tracks = {
  'sacred-rain':'Sacred Rain',
  'natural-release':'Natural Release',
  'let-it-flow':'Let It Flow',
  'throne-symphony':'Throne Symphony',
  'inner-peace':'Inner Peace'
};
const storageKey = 'poopzen.audio.v1';
const defaults = {track:'sacred-rain',musicVolume:55,effectVolume:45,effects:false,fart:false,muted:false};
const fadeSeconds = .28;
const buffers = new Map();
let audio;
let musicBus;
let effectBus;
let source;
let request = 0;
let state = 'stopped';
let offset = 0;
let error = '';
let activation;
let cueGeneration = 0;
const zenSources = new Map();

function readPreferences() {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}'); } catch { saved = {}; }
  const result = {...defaults};
  for (const [field,initial] of Object.entries(defaults)) {
    const value = saved?.[field];
    if (typeof value !== typeof initial) continue;
    if (field === 'track' && !Object.hasOwn(tracks,value)) continue;
    if (typeof value === 'number' && (!Number.isFinite(value) || value < 0 || value > 100)) continue;
    result[field] = value;
  }
  return result;
}

const preferences = readPreferences();

function ramp(param, target, time, duration = fadeSeconds) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(time);
  else {
    const value = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(value,time);
  }
  param.linearRampToValueAtTime(target,time+duration);
}

function levels() {
  if (!audio) return;
  const now = audio.currentTime;
  ramp(musicBus.gain,preferences.muted ? 0 : preferences.musicVolume/100,now,.08);
  ramp(effectBus.gain,preferences.muted ? 0 : preferences.effectVolume/100,now,.08);
}

function save() {
  try {
    localStorage.setItem(storageKey,JSON.stringify(preferences));
    return true;
  } catch {
    setError('Audio preferences could not be saved.');
    return false;
  }
}

function setError(message) {
  error = message;
  syncControls();
}

function context() {
  if (audio) return audio;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) throw new Error('Audio context unavailable');
  audio = new Audio();
  musicBus = audio.createGain();
  effectBus = audio.createGain();
  musicBus.gain.value = preferences.muted ? 0 : preferences.musicVolume/100;
  effectBus.gain.value = preferences.muted ? 0 : preferences.effectVolume/100;
  musicBus.connect(audio.destination);
  effectBus.connect(audio.destination);
  audio.addEventListener('statechange', () => {
    if (audio.state === 'interrupted' && (state === 'playing' || state === 'loading')) pauseMusic();
  });
  return audio;
}

async function wake() {
  const ctx = context();
  if (ctx.state !== 'running') await ctx.resume();
  return ctx;
}

export function prepareAudio(kind) {
  if (preferences.muted || !preferences.effectVolume ||
      (!preferences.effects && !(kind === 'save' && preferences.fart))) return;
  // Call from the user gesture, before journal writes or timers schedule their effects.
  activation = wake().catch(() => {
    reportError();
    return null;
  });
}

function getBuffer(name,ctx) {
  if (!buffers.has(name)) {
    const download = fetch(`./audio/${name}.mp3`).then(response => {
      if (!response.ok) throw new Error('Audio asset unavailable');
      return response.arrayBuffer();
    }).then(data => ctx.decodeAudioData(data)).catch(reason => {
      buffers.delete(name);
      throw reason;
    });
    buffers.set(name,download);
  }
  return buffers.get(name);
}

function retireSource() {
  if (!source) return;
  const now = audio.currentTime;
  ramp(source.gain.gain,0,now);
  source.node.stop(now+fadeSeconds);
  source = null;
}

async function playMusic() {
  const id = ++request;
  const track = preferences.track;
  error = '';
  state = 'loading';
  syncControls();
  try {
    const ctx = await wake();
    if (id !== request) return;
    const buffer = await getBuffer(track,ctx);
    if (id !== request) return;
    for (const name of Object.keys(tracks)) {
      if (name !== track) buffers.delete(name);
    }
    const node = ctx.createBufferSource();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    node.buffer = buffer;
    node.loop = true;
    node.connect(gain).connect(musicBus);
    node.onended = () => { node.disconnect(); gain.disconnect(); };
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(1,now+fadeSeconds);
    const startOffset = offset % buffer.duration;
    node.start(now,startOffset);
    retireSource();
    source = {node,gain,track,started:now-startOffset};
    state = 'playing';
  } catch {
    if (id !== request) return;
    state = 'stopped';
    offset = 0;
    retireSource();
    error = 'Audio could not play. Try again or continue in silence.';
  }
  syncControls();
}

function pauseMusic() {
  ++request;
  if (source?.track === preferences.track) {
    offset = (audio.currentTime-source.started) % source.node.buffer.duration;
  }
  retireSource();
  state = 'paused';
  syncControls();
}

export function stopAmbient() {
  ++request;
  retireSource();
  state = 'stopped';
  offset = 0;
  syncControls();
}

function reportError() {
  setError('Audio could not play. Try again or continue in silence.');
  if (!document.getElementById('zen-audio-error')) {
    document.dispatchEvent(new CustomEvent('poopzen-audio-error',{detail:error}));
  }
}

export function cancelZenCues() {
  cueGeneration++;
  for (const [node,gain] of zenSources) {
    ramp(gain.gain,0,audio.currentTime,.08);
    node.stop(audio.currentTime+.08);
  }
  zenSources.clear();
}

export async function playCue(name,withFart = false) {
  if (preferences.muted || !preferences.effectVolume || !audio) return;
  const hints = preferences.effects ? [name] : [];
  if (withFart && preferences.fart) hints.push('fart');
  if (!hints.length) return;
  const zenCue = name !== 'save';
  const generation = cueGeneration;
  const current = () => !zenCue || (generation === cueGeneration && location.hash === '#zen');
  try {
    if (audio.state !== 'running') await activation;
    if (audio.state !== 'running' || !current()) return;
    const decoded = await Promise.all(hints.map(effect => getBuffer(effect,audio)));
    if (preferences.muted || !current()) return;
    let start = audio.currentTime;
    decoded.forEach((buffer,index) => {
      const enabled = hints[index] === 'fart' ? preferences.fart : preferences.effects;
      if (!enabled) return;
      const node = audio.createBufferSource();
      const gain = audio.createGain();
      node.buffer = buffer;
      node.connect(gain).connect(effectBus);
      if (zenCue) zenSources.set(node,gain);
      node.onended = () => { zenSources.delete(node); node.disconnect(); gain.disconnect(); };
      node.start(start);
      start += buffer.duration + .06;
    });
  } catch {
    if (current()) reportError();
  }
}

const statusText = {stopped:'Audio stopped',paused:'Audio paused',playing:'Ambient audio playing',loading:'Loading audio…'};
export function audioView() {
  return `<section class="card zen-audio" aria-labelledby="zen-audio-title">
    <div class="section-header"><div><h2 id="zen-audio-title">${t('Zen audio')}</h2>
      <p>${t('Optional soundscapes and cues. Play a soundscape with or without a meditation.')}</p></div></div>
    <div class="zen-audio-grid">
      <div><label for="zen-audio-track">${t('Soundscape')}</label>
        <select id="zen-audio-track" data-audio="track">${Object.entries(tracks).map(([id,label]) =>
          `<option value="${id}" ${preferences.track === id ? 'selected' : ''}>${t(label)}</option>`).join('')}</select>
        <div class="zen-actions">
          <button type="button" class="primary" data-audio="play">${t('Play audio')}</button>
          <button type="button" class="secondary" data-audio="pause">${t('Pause audio')}</button>
          <button type="button" class="secondary" data-audio="stop">${t('Stop audio')}</button>
          <button type="button" class="secondary" data-audio="mute" aria-pressed="${preferences.muted}">${t('Mute audio')}</button>
        </div><p class="hint" id="zen-audio-status" role="status"></p>
        <p id="zen-audio-error" role="status"></p></div>
      <div class="zen-audio-settings">
        <label for="zen-music-volume">${t('Ambient volume')}</label>
        <input id="zen-music-volume" data-audio="musicVolume" type="range" min="0" max="100" value="${preferences.musicVolume}">
        <label for="zen-effect-volume">${t('Sound effects volume')}</label>
        <input id="zen-effect-volume" data-audio="effectVolume" type="range" min="0" max="100" value="${preferences.effectVolume}">
        <label class="poop-check"><input type="checkbox" data-audio="effects" ${preferences.effects ? 'checked' : ''}>${t('Meditation and journal sounds')}</label>
        <label class="poop-check"><input type="checkbox" data-audio="fart" ${preferences.fart ? 'checked' : ''}>${t('Fart sound for new bowel movement entries')}</label>
      </div>
    </div>
  </section>`;
}

export function syncControls() {
  const panel = document.querySelector('.zen-audio');
  if (!panel) return;
  const actions = name => panel.querySelector(`[data-audio="${name}"]`);
  actions('play').disabled = state === 'playing' || state === 'loading';
  actions('pause').disabled = state !== 'playing' && state !== 'loading';
  actions('stop').disabled = state === 'stopped';
  actions('mute').setAttribute('aria-pressed',String(preferences.muted));
  panel.querySelector('#zen-audio-status').textContent = t(statusText[state]);
  panel.querySelector('#zen-audio-error').textContent = t(error);
}

document.addEventListener('click', event => {
  const action = event.target.closest('button[data-audio]')?.dataset.audio;
  if (action === 'play') playMusic();
  if (action === 'pause') pauseMusic();
  if (action === 'stop') stopAmbient();
  if (action === 'mute') {
    preferences.muted = !preferences.muted;
    error = '';
    save();
    levels();
    syncControls();
    if (!preferences.muted) prepareAudio('save');
  }
});

document.addEventListener('input', event => {
  const {audio:field} = event.target.dataset;
  if (field === 'musicVolume' || field === 'effectVolume') {
    preferences[field] = Number(event.target.value);
    levels();
  }
});

document.addEventListener('change', event => {
  const {audio:field} = event.target.dataset;
  if (!Object.hasOwn(preferences,field)) return;
  if (field === 'track') {
    preferences.track = event.target.value;
    offset = 0;
    if (state === 'playing' || state === 'loading') playMusic();
  }
  if (field === 'effects' || field === 'fart') {
    preferences[field] = event.target.checked;
    if (event.target.checked) prepareAudio('save');
  }
  save();
});

window.addEventListener('pagehide',() => { stopAmbient(); cancelZenCues(); });
