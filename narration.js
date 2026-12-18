import {phaseAt} from './meditation.js';

export const voices = {
  en:{female:'af_heart',male:'am_michael'},
  es:{female:'ef_dora',male:'em_alex'}
};

export const sharedLines = {
  in:['Breathe in.','Inhala.'],
  out:['Breathe out.','Exhala.'],
  hold:['Pause if comfortable.','Pausa si te resulta cómodo.'],
  free:['Return to your own rhythm.','Vuelve a tu propio ritmo.'],
  done:['Your practice is complete.','La práctica ha terminado.']
};

// Timings are session seconds. The same schedule drives the player and the
// recording manifest. Talk through each quick breath, but leave quiet space
// around the longer spoken paragraphs in paced meditations.
export function narrationPlan(practice) {
  const events = [];
  const add = (at,clip) => events.push({at,clip});
  if (!practice.rhythm) {
    practice.steps.forEach(([at],i) => add(at,practice.id+'-'+i));
  }
  if (practice.pace) {
    const [start,end] = practice.pace;
    for (let at=start; at<end;) {
      const phase = phaseAt(practice,at);
      if (practice.rhythm || practice.spokenCycles?.some(second => at>=second && at<second+10)) {
        add(at,['in','out'].includes(phase.name) ? phase.name : 'hold');
      }
      at += phase.duration;
    }
    if (practice.rhythm && end < practice.seconds) add(end,'free');
  }
  events.sort((a,b)=>a.at-b.at);
  if (practice.seconds-events.at(-1).at >= 6) add(practice.seconds-3,'done');
  return events.map((event,i)=>({...event,until:events[i+1]?.at ?? practice.seconds}));
}

export const clipPath = (voice,clip) => 'narration/'+voice+'/'+clip+'.mp3';

// One transport per app. Invalidate pending work on every discontinuity.
// Store only a few decoded prompts, including repeated breath directions.
export function createNarrator({wake,duck,report}) {
  const cache = new Map();
  let active, plan, current, generation = 0, voice, practice, resume, pendingOffset;
  let bus;
  function load(ctx,path) {
    if (!cache.has(path)) {
      if (cache.size >= 5) cache.delete(cache.keys().next().value);
      const pending = fetch(path).then(response => {
        if (!response.ok) throw Error('Missing narration');
        return response.arrayBuffer();
      }).then(data => ctx.decodeAudioData(data));
      cache.set(path,pending);
      pending.catch(()=>{ if (cache.get(path)===pending) cache.delete(path); });
    }
    return cache.get(path);
  }

  function cancel() {
    generation++;
    if (active) {
      active.node.onended = null;
      active.node.stop();
      active.node.disconnect();
      active = null;
      duck(false);
    }
    current = null;
    pendingOffset = null;
  }

  function pause() {
    if (active) {
      resume = {event:current,offset:active.offset + Math.max(0,active.node.context.currentTime-active.start)};
    } else if (pendingOffset != null) {
      resume = {event:current,offset:pendingOffset};
    }
    cancel();
  }

  function stop() {
    cancel();
    practice = plan = voice = resume = null;
    cache.clear();
  }

  function volume(value) {
    if (bus) bus.gain.setTargetAtTime(value,bus.context.currentTime,.018);
  }

  async function speak(event,time,level) {
    const token = generation;
    const requested = performance.now();
    const offset = resume?.event===event ? resume.offset : 0;
    resume = null;
    pendingOffset = offset;
    try {
      const ctx = await wake();
      if (generation !== token) return;
      const buffer = await load(ctx,clipPath(voice,event.clip));
      if (generation !== token) return;
      const remaining = event.until-time-(performance.now()-requested)/1000;
      // Do not play a delayed download into the next prompt or jump into
      // the tail of a word when enabling narration during quiet time.
      if (offset >= buffer.duration) return;
      if (remaining < buffer.duration-offset-.03) {
        report(true);
        return;
      }
      if (!bus) {
        bus = ctx.createGain();
        bus.gain.value = level;
        bus.connect(ctx.destination);
      }
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(bus);
      node.onended = () => {
        node.disconnect();
        if (active?.node === node) {
          active = null;
          duck(false);
        }
      };
      const start = ctx.currentTime;
      node.start(start,offset,Math.min(buffer.duration-offset,remaining));
      active = {node,start,offset};
      duck(true);
      report(false);
    } catch {
      if (generation===token) report(true);
    } finally {
      if (generation===token) pendingOffset = null;
    }
  }

  function sync(session,time,selected,level) {
    const changed = session !== practice || voice !== selected;
    if (changed) {
      stop();
      practice = session;
      voice = selected;
      plan = narrationPlan(session);
    }
    const index = plan.findLastIndex(event=>event.at<=time);
    const event = plan[index];
    if (!event || time>=event.until) return;
    if (event !== current) {
      cancel();
      current = event;
      if (time-event.at<.75 || resume?.event===event || (changed && !session.rhythm && !sharedLines[event.clip])) {
        speak(event,time,level);
      }
    }
    const next = plan[index+1];
    if (bus && next && next.at-time<=1.5) {
      const path = clipPath(voice,next.clip);
      if (!cache.has(path)) load(bus.context,path).catch(()=>{});
    }
  }
  return {sync,pause,stop,volume};
}
