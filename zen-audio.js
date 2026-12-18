import {choose,sounds} from './ceremony.js';
import {track as award} from './hall-store.js';
import {language,t} from './i18n.js';
import {createNarrator,voices} from './narration.js';

const collections = {
  'Rain Collection': {'sacred-rain':'Gentle Rain','rainy-window':'Rainy Window','forest-rain':'Forest Rain','midnight-storm':'Midnight Storm'},
  'Nature Collection': {'natural-release':'Natural Release','let-it-flow':'Let It Flow','sacred-river':'Sacred River','cozy-fire':'Cozy Fire'},
  'Zen Collection': {'inner-peace':'Inner Peace','throne-symphony':'Throne Symphony','bamboo-spirit':'Bamboo Spirit','deep-zen':'Deep Zen'},
  'Stillness': {'japanese-garden':'Japanese Garden','deep-space':'Deep Space','brown-noise':'Brown Noise','soft-wind':'Soft Wind'}
};
const tracks = Object.assign({},...Object.values(collections));
const storageKey = 'poopzen.audio.v1';
const defaults = {voice:'off',voiceVolume:80,track:'inner-peace',globalTrack:'inner-peace',globalVolume:15,musicVolume:25,effectVolume:45,
  rewardTone:false,rewardTouch:false,effects:false,startEffect:true,completeEffect:true,breathingEffect:true,saveEffect:true,fart:false,muted:false,quickSoundtrack:true,guidedSoundtrack:true};
const fadeSeconds = .28;
const buffers = new Map();
let audio;
let musicBus;
let effectBus;
let source;
let silentAt = 0;
let owner = 'global';
let playingTrack;
let background;
let preview;
const statusText = {stopped:'Audio stopped',paused:'Audio paused',playing:'Ambient audio playing',loading:'Loading audio…'};
let request = 0;
let state = 'stopped';
let offset = 0;
let error = '';
let musicFailed = false;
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
    if (field==='voice' && !['off','female','male'].includes(value)) continue;
    if (['track','globalTrack'].includes(field) && !Object.hasOwn(tracks,value)) continue;
    if (typeof value === 'number' && (!Number.isFinite(value) || value < 0 || value > 100)) continue;
    result[field] = value;
  }
  return result;
}

const preferences = readPreferences();
playingTrack = preferences.globalTrack;
const volume = () => preferences[owner === 'global' ? 'globalVolume' : 'musicVolume'] / 100;
const soundEnabled = name => preferences.effects && preferences[{
  start:'startEffect',complete:'completeEffect',inhale:'breathingEffect',exhale:'breathingEffect',save:'saveEffect'
}[name]];

function ramp(param, target, time, duration = fadeSeconds) {
  if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(time);
  else {
    const value = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(value,time);
  }
  param.linearRampToValueAtTime(target,time+duration);
}

let ducked = false;
let speechError = false;
export const voiceEnabled = () => preferences.voice!=='off' && !preferences.muted && preferences.voiceVolume>0;
const narrator = createNarrator({
  wake,
  duck(value) {
    ducked = value;
    levels(value ? .12 : .75);
  },
  report(value) {
    speechError = value;
    syncControls();
  }
});

export function updateNarration(practice,time) {
  if (owner !== 'meditation' || meditationPaused || !voiceEnabled()) return;
  narrator.sync(practice,time,voices[language][preferences.voice],preferences.voiceVolume/100);
}

function levels(duration=.08) {
  if (!audio) return;
  const now = audio.currentTime;
  ramp(musicBus.gain,preferences.muted ? 0 : volume()*(ducked ? 10**(-8/20) : 1),now,duration);
  narrator.volume(voiceEnabled() ? preferences.voiceVolume/100 : 0);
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
  musicBus.gain.value = preferences.muted ? 0 : volume();
  effectBus.gain.value = preferences.muted ? 0 : preferences.effectVolume/100;
  musicBus.connect(audio.destination);
  effectBus.connect(audio.destination);
  audio.addEventListener('statechange', () => {
    if (audio.state === 'interrupted' || audio.state === 'suspended') {
      cancelReward();
      if (owner === 'meditation') {
        document.dispatchEvent(new Event('zen-interrupted'));
      }
      if (['playing','loading'].includes(state)) pauseMusic();
    }
  });
  return audio;
}

async function wake() {
  const ctx = context();
  if (ctx.state !== 'running') {
    let timeout;
    try {
      await Promise.race([ctx.resume(),new Promise((_,reject) => {
        timeout = setTimeout(() => reject(new Error('Audio activation timed out')),3500);
      })]);
    } finally { clearTimeout(timeout); }
  }
  return ctx;
}

export function prepareAudio(kind) {
  const enabled = kind === 'reward' ? preferences.rewardTone || preferences.saveEffect || preferences.fart :
    kind === 'save' ? preferences.saveEffect || preferences.fart :
    preferences.startEffect || preferences.breathingEffect || preferences.completeEffect;
  if (!(kind === 'meditation' && voiceEnabled()) &&
      (!preferences.effects || preferences.muted || !preferences.effectVolume || !enabled)) return;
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
      if (buffers.get(name) === download) buffers.delete(name);
      throw reason;
    });
    buffers.set(name,download);
    // Stale downloads must not accumulate when rapidly browsing or stopping.
    if (Object.hasOwn(tracks,name)) download.then(() => {
      if (![playingTrack,background?.track,preview?.saved.track].includes(name)) buffers.delete(name);
    },() => {});
  }
  return buffers.get(name);
}

function retireSource() {
  if (!source) return;
  const now = audio.currentTime;
  ramp(source.gain.gain,0,now);
  silentAt = now+fadeSeconds;
  source.node.stop(silentAt);
  source = null;
}

async function playMusic(track = playingTrack) {
  const id = ++request;
  playingTrack = track;
  error = '';
  musicFailed = false;
  state = 'loading';
  syncControls();
  try {
    const ctx = await wake();
    if (id !== request) return;
    const buffer = await getBuffer(track,ctx);
    if (id !== request) return;
    for (const name of Object.keys(tracks)) {
      if (name !== track && name !== background?.track && name !== preview?.saved.track) buffers.delete(name);
    }
    const node = ctx.createBufferSource();
    const gain = ctx.createGain();
    retireSource();
    const now = Math.max(ctx.currentTime,silentAt);
    levels();
    node.buffer = buffer;
    node.loop = true;
    node.connect(gain).connect(musicBus);
    node.onended = () => { node.disconnect(); gain.disconnect(); };
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(1,now+fadeSeconds);
    const startOffset = offset % buffer.duration;
    node.start(now,startOffset);
    award('sounds',{id:track});
    source = {node,gain,track,startAt:now,startOffset};
    state = 'playing';
  } catch {
    if (id !== request) return;
    state = 'stopped';
    musicFailed = true;
    offset = 0;
    retireSource();
    if (preview) endPreview();
    reportError();
  }
  syncControls();
}

function currentOffset() {
  if (!source || source.track !== playingTrack) return offset;
  return (source.startOffset + Math.max(0,audio.currentTime-source.startAt)) % source.node.buffer.duration;
}

function pauseMusic() {
  ++request;
  offset = currentOffset();
  retireSource();
  state = 'paused';
  syncControls();
}

export function pauseAmbientForBackground() {
  endPreview();
  if (state === 'playing' || state === 'loading') pauseMusic();
  cancelZenCues();
}

export function stopAmbient() {
  ++request;
  musicFailed = false;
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

let rewardGeneration=0, rewardSource, quietUntil=0, pendingSave=false;
export function cancelReward(){
  rewardGeneration++;
  if(!rewardSource) return;
  const {node,gain}=rewardSource;
  rewardSource=null;
  ramp(gain.gain,0,audio.currentTime,.018);
  quietUntil=audio.currentTime+.019;
  node.stop(quietUntil);
}
for(const event of ['pagehide','hashchange','poopzen-native-pause']) window.addEventListener(event,cancelReward);
document.addEventListener('visibilitychange',()=>{if(document.hidden) cancelReward();});

export async function revealFeedback(dialog){
  cancelReward();
  if(document.hidden || (owner==='meditation'&&!meditationPaused)) return;
  cancelZenCues();
  const native=window.Capacitor;
  if(preferences.rewardTouch && native?.getPlatform?.()==='android' && native.nativePromise){
    try{Promise.resolve(native.nativePromise('RewardTouch','tick',{})).catch(()=>{});}catch{/* optional */}
  }
  if(!preferences.rewardTone){
    pendingSave=true;
    try{await playCue('save',true);}
    finally{pendingSave=false;}
    return;
  }
  if(!preferences.effects||preferences.muted||!preferences.effectVolume||!audio) return;
  const token=rewardGeneration, since=performance.now();
  const live=()=>token===rewardGeneration&&dialog.open&&!document.hidden&&performance.now()-since<900;
  try{
    if(audio.state!=='running') await activation;
    if(!live()||audio.state!=='running') return;
    const response=await fetch('revelation/'+choose(sounds)+'.mp3');
    if(!response.ok||!live()) return;
    const buffer=await audio.decodeAudioData(await response.arrayBuffer());
    if(!live()||audio.state!=='running'||preferences.muted||!preferences.effects) return;
    const node=audio.createBufferSource(), gain=audio.createGain();
    node.buffer=buffer;
    node.connect(gain).connect(effectBus);
    node.onended=()=>{
      if(rewardSource?.node===node) rewardSource=null;
      node.disconnect();gain.disconnect();
    };
    node.start(audio.currentTime+.085);
    rewardSource={node,gain};
  }catch{/* A missing optional cue never blocks the card. */}
}

export function playHallCue(available) {
  if(pendingSave || !soundEnabled('save') || preferences.muted || !preferences.effectVolume) return;
  if(!audio && !navigator.userActivation?.hasBeenActive) return;
  prepareAudio('save');
  playCue('save',false,()=>available()&&!rewardSource);
}

export async function playCue(name,withFart = false,hallReady = null) {
  if (!preferences.effects || preferences.muted || !preferences.effectVolume || !audio) return;
  const hints = soundEnabled(name) ? [name] : [];
  if (withFart && preferences.fart) hints.push('fart');
  if (!hints.length) return;
  const zenCue = name !== 'save' || Boolean(hallReady);
  const generation = cueGeneration;
  const current = () => !zenCue || (generation === cueGeneration && (hallReady ? hallReady() : location.hash === '#zen'));
  try {
    if (audio.state !== 'running') await activation;
    if (audio.state !== 'running' || !current()) return;
    const decoded = await Promise.all(hints.map(effect => getBuffer(effect,audio)));
    if (!preferences.effects || preferences.muted || !current()) return;
    let start = hallReady ? Math.max(audio.currentTime,quietUntil) : audio.currentTime;
    decoded.forEach((buffer,index) => {
      const enabled = hints[index] === 'fart' ? preferences.fart : soundEnabled(name);
      if (!enabled) return;
      const node = audio.createBufferSource();
      const gain = audio.createGain();
      node.buffer = buffer;
      if(hallReady) gain.gain.value=.45;
      node.connect(gain).connect(effectBus);
      if (zenCue) zenSources.set(node,gain);
      node.onended = () => { zenSources.delete(node); node.disconnect(); gain.disconnect(); };
      node.start(start);
      start += buffer.duration + .06;
      if(withFart) quietUntil=start;
    });
  } catch {
    if (current()) reportError();
  }
}

function snapshot() {
  return {owner,track:playingTrack,offset:currentOffset(),state};
}

function restore(saved) {
  stopAmbient();
  if (!saved) return;
  owner = saved.owner;
  playingTrack = saved.track;
  offset = saved.offset;
  if (saved.state === 'playing' || saved.state === 'loading') playMusic();
  else {
    state = saved.state;
    syncControls();
  }
}

export function endPreview(restorePrevious = true) {
  if (!preview) return;
  const previous = preview;
  preview = null;
  clearTimeout(previous.timer);
  if (restorePrevious) restore(previous.saved);
}

let resumeMeditationMusic = false;
let meditationPaused = false;
let meditationSilent = false;
let meditationQuick = false;
const soundtrackEnabled = () => meditationQuick ? preferences.quickSoundtrack : preferences.guidedSoundtrack;
export function startMeditationAudio(track,quick = false) {
  narrator.stop();
  speechError = false;
  endPreview();
  if (!background) background = snapshot();
  stopAmbient();
  owner = 'meditation';
  meditationQuick = quick;
  meditationSilent = track === 'silent' || !soundtrackEnabled();
  playingTrack = track && track !== 'silent' ? track : preferences.track;
  resumeMeditationMusic = false;
  meditationPaused = false;
  if (!meditationSilent && !preferences.muted) playMusic();
  else syncControls();
}

export function pauseMeditationAudio() {
  narrator.pause();
  endPreview();
  meditationPaused = true;
  resumeMeditationMusic = owner === 'meditation' && !meditationSilent &&
    (['playing','loading'].includes(state) || (soundtrackEnabled() && (resumeMeditationMusic || musicFailed)));
  if (resumeMeditationMusic) pauseMusic();
}

export function resumeMeditationAudio() {
  meditationPaused = false;
  if (owner === 'meditation' && resumeMeditationMusic) playMusic();
  resumeMeditationMusic = false;
}

export function finishMeditationAudio() {
  narrator.stop();
  speechError = false;
  endPreview();
  meditationPaused = false;
  if (!background) return;
  const saved = background;
  background = null;
  restore(saved);
}

const options = (selected,grouped = false) => Object.entries(collections).map(([group,members]) => {
  const choices = Object.entries(members).map(([id,label]) =>
    `<option value="${id}" ${selected === id ? 'selected' : ''}>${t(label)}</option>`).join('');
  return grouped ? `<optgroup label="${t(group)}">${choices}</optgroup>` : choices;
}).join('');

export const soundscapeOptions = selected => options(selected,true);

const transport = (action,label,primary = false) =>
  `<button type="button" class="${primary ? 'primary' : 'secondary'}" data-audio="${action}">${t(label)}</button>`;

const slider = (field,id,label) =>
  `<label for="${id}">${t(label)}</label><input id="${id}" data-audio="${field}" type="range" min="0" max="100" value="${preferences[field]}">`;

const toggle = (field,label) =>
  `<label class="poop-check"><input type="checkbox" data-audio="${field}" ${preferences[field] ? 'checked' : ''}>${t(label)}</label>`;

export function rewardSettings(){
  const android=window.Capacitor?.getPlatform?.()==='android';
  return `<section class="card settings-card"><h2>${t('Reward experience')}</h2>
    ${toggle('rewardTone','Ceremonial sound')}
    <p class="hint">${t('With meditation and journal sounds enabled in Zen Corner, a short fanfare replaces the save and comic effects for new rewards.')}</p>
    ${android?toggle('rewardTouch','Gentle haptic feedback'):''}</section>`;
}

export function voiceView() {
  const choices = {off:'No narration',female:'Female voice',male:'Male voice'};
  return `<fieldset class="voice-panel"><legend>${t('Spoken guidance')}</legend>
    <div><label for="zen-voice">${t('Synthetic voice')}</label>
    <select id="zen-voice" data-audio="voice">${Object.entries(choices).map(([id,name]) =>
      `<option value="${id}" ${preferences.voice===id?'selected':''}>${t(name)}</option>`).join('')}</select></div>
    <div>${slider('voiceVolume','zen-voice-volume','Narration volume')}</div>
    <p class="hint">${t('Uses the app language. Spoken directions replace matching sound cues.')}</p>
    <p class="audio-error" id="voice-error" role="status"></p></fieldset>`;
}

export function sessionAudioView() {
  return `<div class="session-audio-controls">
    ${voiceView()}
    <label for="active-meditation-track">${t('Meditation soundtrack')}</label>
    <select id="active-meditation-track" data-audio="sessionTrack"><option value="silent">${t('Silence')}</option>${options(playingTrack,true)}</select>
    ${slider('musicVolume','active-meditation-volume','Meditation volume')}
    <div class="zen-actions">${transport('mute','Mute audio')}<span class="hint" id="zen-audio-status" role="status"></span></div>
    <p id="zen-audio-error" role="status"></p>
    <details class="zen-audio-settings"><summary>${t('Audio cues')}</summary>
      ${toggle('effects','Meditation and journal sounds')}
      ${slider('effectVolume','session-cue-volume','Sound effects volume')}
      ${toggle('startEffect','Start bell')}${toggle('breathingEffect','Breathing cues')}${toggle('completeEffect','Completion chime')}
    </details>
  </div>`;
}

export function globalAudioView() {
  return `<summary>${t('Background music')}</summary><div data-audio-scope="global" class="global-audio-controls">
    <label for="global-track">${t('Background soundtrack')}</label>
    <select id="global-track" data-audio="globalTrack">${options(preferences.globalTrack,true)}</select>
    <div class="zen-actions">${transport('play','Play background',true)}${transport('pause','Pause background')}
      ${transport('mute','Mute audio')}</div>
    ${slider('globalVolume','global-volume','Background volume')}
    <p class="hint" data-audio-status role="status"></p><p class="audio-error" data-audio-error role="status"></p>
  </div>`;
}

export function audioView() {
  return `<section class="card zen-audio" data-audio-scope="zen" aria-labelledby="zen-audio-title">
    <div class="section-header"><div><h2 id="zen-audio-title" tabindex="-1">${t('Soundscapes')}</h2>
      <p>${t('Optional soundscapes and cues. Play a soundscape with or without a meditation.')}</p></div></div>
    <label for="zen-audio-track">${t('Soundscape')}</label>
    <select id="zen-audio-track" data-audio="track">${options(preferences.track,true)}</select>
    <div class="zen-actions">
      ${transport('previous','Previous soundscape')}${transport('play','Play audio',true)}
      ${transport('pause','Pause audio')}${transport('stop','Stop audio')}${transport('next','Next soundscape')}
      ${transport('mute','Mute audio')}
    </div>
    <p class="hint" id="zen-audio-status" data-audio-status role="status"></p>
    <p id="zen-audio-error" data-audio-error class="audio-error" role="status"></p>
    <div class="audio-library">${Object.entries(collections).map(([group,members]) =>
      `<details><summary>${t(group)}</summary><ul>${Object.entries(members).map(([id,label]) =>
        `<li><span>${t(label)}</span><button type="button" class="secondary" data-audio="preview" data-track="${id}" aria-label="${t('Preview soundscape')} · ${t(label)}">${t('Preview')}</button></li>`).join('')}</ul></details>`).join('')}</div>
    <details class="zen-audio-settings"><summary>${t('Advanced audio settings')}</summary>
      ${slider('musicVolume','zen-music-volume','Ambient volume')}
      ${slider('effectVolume','zen-effect-volume','Sound effects volume')}
      ${toggle('guidedSoundtrack','Play soundtrack when meditation starts')}
      ${toggle('quickSoundtrack','Play soundtrack for quick practices')}
      ${toggle('effects','Meditation and journal sounds')}
      <div class="cue-options">${toggle('startEffect','Start bell')}${toggle('breathingEffect','Breathing cues')}
        ${toggle('completeEffect','Completion chime')}${toggle('saveEffect','Journal save sound')}</div>
      ${toggle('fart','Fart sound for new bowel movement entries')}
    </details>
    <a class="text-link audio-credits" href="about.html#audio-credits" target="_blank" rel="noopener">${t('Audio credits')}</a>
  </section>`;
}

export function syncControls() {
  const warning = document.getElementById('voice-error');
  const message = speechError ? t('Voice clip unavailable. Follow the text while the session continues.') : '';
  if (warning && warning.textContent!==message) warning.textContent = message;
  const activeTrack = document.getElementById('active-meditation-track');
  if (activeTrack && owner === 'meditation') {
    activeTrack.value = meditationSilent ? 'silent' : playingTrack;
    document.getElementById('zen-audio-status').textContent = t(statusText[state]);
    document.getElementById('zen-audio-error').textContent = t(error);
    document.querySelector('.session-audio-controls [data-audio="mute"]').setAttribute('aria-pressed',String(preferences.muted));
  }
  for (const panel of document.querySelectorAll('[data-audio-scope]')) {
    const global = panel.dataset.audioScope === 'global';
    const active = ['playing','loading'].includes(state);
    const actions = name => panel.querySelector(`[data-audio="${name}"]`);
    actions('play').disabled = global && Boolean(background) || owner === 'meditation' && meditationPaused || active && !preview && (global ? owner === 'global' : owner !== 'global');
    actions('pause').disabled = !active || global && Boolean(background);
    if (actions('stop')) actions('stop').disabled = state === 'stopped' && !preview;
    actions('mute').setAttribute('aria-pressed',String(preferences.muted));
    const status = panel.querySelector('[data-audio-status]');
    const message = t(global && background ? 'Background controls return when the meditation ends.' : statusText[state]);
    if (status.textContent !== message) status.textContent = message;
    const errorNode = panel.querySelector('[data-audio-error]');
    if (errorNode.textContent !== t(error)) errorNode.textContent = t(error);
    if (!global) {
      panel.querySelector('#zen-audio-track').value = preferences.track;
      for (const button of panel.querySelectorAll('[data-track]')) {
        button.setAttribute('aria-pressed',String(Boolean(preview && playingTrack === button.dataset.track)));
      }
    }
  }
}

export function selectMeditationTrack(track) {
  if (!Object.hasOwn(tracks,track)) return;
  preferences.track = track;
  const menu = document.getElementById('zen-audio-track');
  if (menu) menu.value = track;
  save();
  if (owner === 'meditation') {
    const leavingSilence = meditationSilent;
    meditationSilent = false;
    offset = 0;
    if (['playing','loading'].includes(state) || (leavingSilence && !meditationPaused)) playMusic(track);
    else {
      playingTrack = track;
      if (leavingSilence && meditationPaused) {
        resumeMeditationMusic = true;
        state = 'paused';
      }
    }
    syncControls();
  }
}

function changeTrack(field,track) {
  endPreview();
  if (field === 'track') selectMeditationTrack(track);
  else {
    preferences.globalTrack = track;
    save();
    if (background?.owner === 'global') {
      background.track = track;
      background.offset = 0;
    }
  }
  if ((field === 'globalTrack' && owner === 'global') || (field === 'track' && owner === 'zen')) {
    offset = 0;
    if (['playing','loading'].includes(state)) playMusic(track);
    else playingTrack = track;
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-audio]');
  if (!button) return;
  const action = button.dataset.audio;
  const global = button.closest('[data-audio-scope]')?.dataset.audioScope === 'global';
  if (action === 'play') {
    endPreview();
    if (owner === 'meditation') meditationSilent = false;
    if (owner !== 'meditation') {
      const next = global ? 'global' : 'zen';
      const track = preferences[global ? 'globalTrack' : 'track'];
      if (next !== owner || track !== playingTrack) offset = 0;
      owner = next;
      playingTrack = track;
    }
    playMusic();
  }
  if (action === 'pause') { if (preview) endPreview(); else pauseMusic(); }
  if (action === 'stop') { if (preview) endPreview(); else stopAmbient(); }
  if (action === 'mute') {
    preferences.muted = !preferences.muted;
    if (preferences.muted) narrator.stop();
    error = '';
    save();
    levels();
    syncControls();
    if (!preferences.muted) {
      prepareAudio(owner === 'meditation' ? 'meditation' : 'save');
      if (owner === 'meditation' && !meditationSilent && state === 'stopped') {
        if (meditationPaused) resumeMeditationMusic = true;
        else playMusic();
      }
    }
  }
  if (action === 'previous' || action === 'next') {
    const list = Object.keys(tracks);
    const index = list.indexOf(preferences.track);
    changeTrack('track',list[(index + (action === 'next' ? 1 : list.length-1)) % list.length]);
  }
  if (action === 'preview') {
    if (preview && playingTrack === button.dataset.track) return endPreview();
    const saved = preview?.saved ?? snapshot();
    endPreview(false);
    owner = 'preview';
    offset = 0;
    preview = {saved,timer:setTimeout(endPreview,12000)};
    playMusic(button.dataset.track);
  }
});

document.addEventListener('input', event => {
  const {audio:field} = event.target.dataset;
  if (['musicVolume','globalVolume','effectVolume','voiceVolume'].includes(field)) {
    preferences[field] = Number(event.target.value);
    if (field==='voiceVolume' && !preferences.voiceVolume) narrator.stop();
    for (const slider of document.querySelectorAll(`input[data-audio="${field}"]`)) {
      if (slider !== event.target) slider.value = event.target.value;
    }
    levels();
  }
});

document.addEventListener('change', event => {
  const {audio:field} = event.target.dataset;
  if (field === 'voice') {
    if (!['off','female','male'].includes(event.target.value)) return;
    preferences.voice = event.target.value;
    narrator.stop();
    speechError = false;
    if (owner==='meditation' && !meditationPaused && voiceEnabled()) {
      cancelZenCues();
      prepareAudio('meditation');
    }
    save();
    syncControls();
    return;
  }
  if (field === 'sessionTrack') {
    endPreview();
    if (event.target.value === 'silent') {
      meditationSilent = true;
      resumeMeditationMusic = false;
      stopAmbient();
    } else changeTrack('track',event.target.value);
    return;
  }
  if (!Object.hasOwn(preferences,field)) return;
  if (field === 'track' || field === 'globalTrack') {
    changeTrack(field,event.target.value);
    return;
  }
  if (event.target.type === 'checkbox') {
    preferences[field] = event.target.checked;
    if(field==='fart'&&preferences.fart) award('fart');
    if (!event.target.checked && ['effects','breathingEffect'].includes(field)) cancelZenCues();
    if (event.target.checked && !['rewardTone','rewardTouch'].includes(field)) prepareAudio(owner === 'meditation' ? 'meditation' : 'save');
  }
  save();
});

// Transport state stays in memory. A fresh page requires an explicit Play gesture.
window.addEventListener('pagehide',() => { narrator.stop(); endPreview(false); stopAmbient(); cancelZenCues(); });
