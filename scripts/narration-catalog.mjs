import {practices,quick,quickSession} from '../meditation.js';
import {sharedLines,narrationPlan,voices,clipPath} from '../narration.js';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export const scripts = {...sharedLines};
for (const practice of practices) {
  practice.steps.forEach(([,en,es],i)=>{ scripts[practice.id+'-'+i] = [en,es]; });
}
for (const item of quick.filter(item=>!item.rhythm)) {
  item.lines.forEach((line,i)=>{ scripts[item.id+'-'+i] = line; });
}

export const sessions = [...practices,...quick.flatMap(item=>item.minutes.flatMap(minutes=>
  (item.id==='box' ? [false,true] : [false]).map(holds=>quickSession(item,minutes,holds))))];

export const timelines = sessions.map(session=>({
  id:session.id, seconds:session.seconds, holds:Boolean(session.holds),
  events:narrationPlan(session).map(({at,clip})=>[at,clip])
}));

const original = 'https://huggingface.co/hexgrad/Kokoro-82M/blob/f3ff3571791e39611d31c381e3a41a3af07b4987/';
const graph = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/blob/1939ad2a8e416c0acfeecc08a694d14ef25f2231/';
const speeds = {af_heart:.78,am_michael:.81,ef_dora:.82,em_alex:.82};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const voiceHashes = {
  af_heart:'0ab5709b8ffab19bfd849cd11d98f75b60af7733253ad0d67b12382a102cb4ff',
  am_michael:'9a443b79a4b22489a5b0ab7c651a0bcd1a30bef675c28333f06971abbd47bd37',
  ef_dora:'d9d69b0f8a2b87a345f269d89639f89dfbd1a6c9da0c498ae36dd34afcf35530',
  em_alex:'5eac53f767c3f31a081918ba531969aea850bed18fe56419b804d642c6973431'
};

async function catalog() {
  const result = {
    model:'hexgrad Kokoro-82M v1.0',modelCard:original+'README.md',voiceTable:original+'VOICES.md',
    graph:graph+'onnx/model.onnx',graphCard:graph+'README.md',
    graphSha256:'8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb',
    license:'Apache-2.0',licenseUrl:'https://www.apache.org/licenses/LICENSE-2.0',
    rights:'Both model repositories declare Apache-2.0. Voice packs use the original repository declaration. No separate per-voice license, output-specific restrictions or required credit for rendered MP3s found. No independent speaker releases verified. See NARRATION.md.',
    credit:'Synthetic speech generated locally with Kokoro-82M v1.0 by hexgrad.',
    generation:'Full precision ONNX Runtime CPU 1.32.0. US English and Latin American Spanish phoneme input. Trimmed with edge padding and fades, 65 Hz high-pass, -19 LUFS mono target before smoothed peak limiting, 24 kHz mono MP3 at 48 kb/s.',
    speakers:{},layout:'Paths relative to app root. Scripts are [English, Spanish]. Timeline events are [second, script key]. Each speaker maps script keys to individual files.',
    scripts,timelines
  };
  for (const [language,choices] of Object.entries(voices)) {
    for (const [choice,id] of Object.entries(choices)) {
      const files = {};
      result.speakers[id]={language,choice,source:original+'voices/'+id+'.pt',sha256:voiceHashes[id],
        speed:speeds[id],license:'Apache-2.0 (repository declaration)',files};
      for (const key of Object.keys(scripts)) {
        const path = clipPath(id,key);
        const bytes = await readFile(path);
        const pcm = execFileSync('ffmpeg',['-v','error','-xerror','-i',path,'-ar','24000','-ac','1','-f','f32le','-'],{maxBuffer:4000000});
        const seconds = pcm.length/96000;
        const peak = new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length/4).reduce((max,x)=>Math.max(max,Math.abs(x)),0);
        if (!(seconds>.3 && peak>.02 && peak<1)) throw Error('Invalid recording '+path);
        files[key]={path,seconds,bytes:bytes.length,sha256:sha256(bytes)};
      }
    }
  }
  await writeFile('narration/manifest.json',JSON.stringify(result,null,2)+'\n');
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--scripts')) console.log(JSON.stringify(scripts,null,2));
  else await catalog();
}
