import test from 'node:test';
import assert from 'node:assert/strict';
import {practices, recommendations, validateMeditations} from '../meditation.js';

test('all eight practices have ordered bilingual scripts and mapped mood recommendations', () => {
  assert.deepEqual(practices.map(practice => practice.seconds),[120,300,300,600,180,300,600,600]);
  assert.equal(new Set(Object.values(recommendations)).size,5);
  for (const practice of practices) {
    if (practice.legacy) assert.ok(Object.values(recommendations).includes(practice.id));
    assert.equal(practice.steps[0][0],0);
    assert.ok(practice.steps.at(-1)[0] < practice.seconds);
    assert.ok(practice.steps.at(-1)[0] > practice.seconds * .8);
    assert.ok(practice.steps.every(([offset,en,es],index) =>
      (!index || offset > practice.steps[index-1][0]) && en.length > 10 && es.length > 10 && en !== es));
  }
});

test('meditation backup accepts skipped moods, rejects unknown practices and invalid moods', () => {
  const record = {id:'sample',practice:'let-go',seconds:60,date:'2026-12-09T10:00:00.000Z',before:null,after:'happy'};
  assert.deepEqual(validateMeditations([record]),[record]);
  assert.throws(() => validateMeditations([{...record,practice:'unknown'}]));
  assert.throws(() => validateMeditations([{...record,seconds:0}]));
  assert.throws(() => validateMeditations([{...record,after:'invalid'}]));
});

import {quick, quickSession, phaseAt} from '../meditation.js';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';

test('legacy history remains valid without changing total minutes', () => {
  for (const practice of practices) {
    for (const seconds of [practice.legacy,practice.seconds].filter(Boolean)) {
      const row = {id:practice.id,practice:practice.id,seconds,date:new Date().toISOString(),before:'happy',after:null};
      assert.deepEqual(validateMeditations([row]),[row]);
    }
  }
});

test('every selectable timeline has readable bilingual prompts, complete cycles and exact boundaries', () => {
  assert.deepEqual(quick.map(item=>item.minutes),[[1,3,5],[1,3,5],[1,3,5],[3,5],[3],[5]]);
  for (const item of quick) assert.throws(()=>quickSession(item,2));
  const timelines = [...practices,...quick.flatMap(item=>item.minutes.flatMap(m=>
    (item.id==='box'?[true,false]:[false]).map(hold=>quickSession(item,m,hold))))];
  for (const session of timelines) {
    assert.equal(session.steps[0][0],0);
    for (const [i,[start,en,es]] of session.steps.entries()) {
      const end = session.steps[i+1]?.[0] ?? session.seconds;
      assert.ok(en && es && en!==es && end-start >= 4,session.id);
    }
    assert.equal(phaseAt(session,session.seconds),null);
    if (!session.pace) continue;
    const [start,end] = session.pace;
    let pos = start;
    while (pos < end) {
      const cycle = session.holds ? ['in','full','out','empty'] : ['in','out'];
      for (const name of cycle) {
        const duration = name==='out' && session.rhythm!=='box' ? 6 : 4;
        assert.deepEqual(phaseAt(session,pos),{name,duration,position:0});
        pos += duration;
        assert.equal(phaseAt(session,pos-.01).name,name);
      }
    }
    assert.equal(pos,end);
    assert.equal(phaseAt(session,end),null);
  }
});

test('manifest covers every master and cue, attribution, measured level and exact shipped bytes', () => {
  const manifest = JSON.parse(readFileSync('audio/manifest.json'));
  assert.equal(manifest.length,22);
  assert.deepEqual(manifest.map(r=>r.id+'.mp3').sort(),readdirSync('audio').filter(f=>f.endsWith('.mp3')).sort());
  const credits = readFileSync('about.html','utf8');
  for (const record of manifest) {
    const bytes = readFileSync('audio/'+record.id+'.mp3');
    assert.equal(bytes.length,record.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);
    assert.ok(record.sources.length && record.modifications && record.seconds>0 && record.truePeakDBTP < -1);
    if (record.seconds>2) assert.ok(Math.abs(record.lufs+24)<2 && record.seamDeltaSigma<3);
    for (const source of record.sources) {
      assert.ok(source.licenseUrl.startsWith('https://') && source.attribution && source.license);
      assert.ok(credits.includes(source.creator));
      if (source.creator !== 'PoopZen') assert.ok(source.revision && credits.includes(source.url));
    }
  }
});
