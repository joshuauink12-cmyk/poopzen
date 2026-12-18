import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {revelations,frames,sounds} from '../ceremony.js';

test('twenty independent bilingual proclamations, five frames and no additions to either deck',()=>{
  const quotes=JSON.parse(readFileSync('wisdom/quotes.json'));
  assert.equal(quotes.length,500);
  assert.equal(revelations.length,20);
  for(const [index,lang] of ['en','es'].entries()){
    const phrases=revelations.map(p=>p[index]);
    assert.equal(new Set(phrases).size,20);
    assert.ok(phrases.every(x=>x.trim()&&x.length<64&&!quotes.some(q=>q[lang]===x)));
  }
  assert.equal(new Set(frames).size,5);
});

test('each ceremony recording is packaged locally with its matching hash and headroom',()=>{
  const manifest=JSON.parse(readFileSync('revelation/manifest.json'));
  assert.equal(manifest.length,6);
  assert.deepEqual(manifest.map(r=>r.id),sounds);
  assert.equal(new Set(manifest.map(r=>r.sha256)).size,6);
  assert.equal(readdirSync('dist/revelation').filter(x=>x.endsWith('.mp3')).length,6);
  for(const r of manifest){
    assert.ok(r.seconds>=1&&r.seconds<=2&&r.truePeakDb<=-3&&Math.abs(r.lufs+21)<1);
    for(const dir of ['','dist/']){
      const content=readFileSync(dir+'revelation/'+r.id+'.mp3');
      assert.equal(content.length,r.bytes);
      assert.equal(createHash('sha256').update(content).digest('hex'),r.sha256);
    }
  }
});
