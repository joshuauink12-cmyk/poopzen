import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {phaseAt} from '../meditation.js';
import {voices,clipPath,narrationPlan,sharedLines} from '../narration.js';
import {sessions,scripts,timelines} from '../scripts/narration-catalog.mjs';

test('approved languages and voices cover every script with matching hashes in source and production',()=>{
  const catalog=JSON.parse(readFileSync('narration/manifest.json'));
  assert.deepEqual(catalog.scripts,scripts);
  assert.deepEqual(catalog.timelines,timelines);
  assert.equal(catalog.license,'Apache-2.0');
  assert.deepEqual(voices,{en:{female:'af_heart',male:'am_michael'},es:{female:'ef_dora',male:'em_alex'}});
  const hashes = new Set();
  for (const [language,choices] of Object.entries(voices)) {
    for (const [choice,id] of Object.entries(choices)) {
      const speaker=catalog.speakers[id];
      assert.equal(speaker.language,language);
      assert.equal(speaker.choice,choice);
      assert.equal(readdirSync('narration/'+id).length,Object.keys(scripts).length);
      for (const key of Object.keys(scripts)) {
        const file=speaker.files[key];
        assert.equal(file.path,clipPath(id,key));
        assert.ok(!hashes.has(file.sha256),'Duplicate recording '+file.path);
        hashes.add(file.sha256);
        for (const prefix of ['','dist/']) {
          const content=readFileSync(prefix+file.path);
          assert.equal(content.length,file.bytes);
          assert.equal(createHash('sha256').update(content).digest('hex'),file.sha256,file.path);
        }
      }
    }
  }
});

test('each spoken prompt fits its window, including all optional hold patterns and natural finishes',()=>{
  const catalog=JSON.parse(readFileSync('narration/manifest.json'));
  const used=new Set();
  assert.equal(sessions.length,24);
  for (const practice of sessions) {
    const plan=narrationPlan(practice);
    assert.equal(plan[0].at,0);
    assert.equal(plan.at(-1).until,practice.seconds);
    if (!practice.rhythm) {
      assert.deepEqual(plan.filter(e=>!sharedLines[e.clip]).map(e=>e.at),practice.steps.map(step=>step[0]));
    }
    for (const {clip,at,until} of plan) {
      used.add(clip);
      for (const speaker of Object.values(catalog.speakers)) {
        const {seconds,path}=speaker.files[clip];
        assert.ok(seconds>0 && seconds+.45<until-at,path+' at '+at);
      }
      if (['in','out','hold'].includes(clip)) {
        const phase=phaseAt(practice,at);
        assert.equal(phase.position,0);
        if (clip==='hold') assert.ok(practice.holds && ['full','empty'].includes(phase.name));
        else assert.equal(phase.name,clip);
      }
    }
    if (practice.rhythm) {
      for(let t=0;t<practice.pace[1];t++) {
        if (phaseAt(practice,t).position===0) assert.ok(plan.some(e=>e.at===t));
      }
    }
  }
  assert.deepEqual(used,new Set(Object.keys(scripts)));
});
