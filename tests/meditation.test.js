import test from 'node:test';
import assert from 'node:assert/strict';
import {practices, recommendations, validateMeditations} from '../meditation.js';

test('all five practices have ordered bilingual scripts and mapped mood recommendations', () => {
  assert.deepEqual(practices.map(practice => practice.seconds),[60,180,180,300,120]);
  assert.equal(new Set(Object.values(recommendations)).size,5);
  for (const practice of practices) {
    assert.ok(Object.values(recommendations).includes(practice.id));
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
