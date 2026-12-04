import test from 'node:test';
import assert from 'node:assert/strict';
import {csv, dayStart, decodeDuration, localDay, mergeEntries, metrics, readBackup} from '../data.js';

test('duration fields preserve exact seconds, distinguish missing from zero and reject invalid values', () => {
  assert.equal(decodeDuration('0','50'),50);
  assert.equal(decodeDuration('2','00'),120);
  assert.equal(decodeDuration('',''),null);
  assert.equal(decodeDuration('','0'),0);
  for (const [m,s] of [['-1','1'],['0','60'],['1.5','2'],['2e3','1'],['','2.1'],['999999999999999999','0']]) {
    assert.throws(() => decodeDuration(m,s));
  }
});

test('metrics exclude mood-only entries and incomplete pairs but include zero durations and flat mood', () => {
  const sample = [
    {poop:true,duration:0,before:0,mood:2},
    {poop:true,duration:null,before:null,mood:4},
    {poop:true,duration:60,before:2,mood:2},
    {poop:true,duration:30,before:2,mood:1},
    {poop:false,duration:500,before:0,mood:4}
  ];
  assert.deepEqual(metrics(sample),{count:4,total:90,average:30,paired:3,improved:1,change:1/3});
  assert.deepEqual(metrics([{poop:true}]),{count:1,total:null,average:null,paired:0,improved:0,change:null});
});

test('day boundaries follow browser-local calendar days through DST', () => {
  const previous = process.env.TZ;
  try {
    process.env.TZ = 'Europe/Amsterdam';
    assert.equal(localDay(new Date('2026-03-28T23:30:00Z')),'2026-03-29');
    const noon = new Date('2026-03-29T12:00:00Z');
    assert.equal(dayStart(noon,1)-dayStart(noon),23*3600000);
    const autumn = new Date('2026-10-25T12:00:00Z');
    assert.equal(dayStart(autumn,1)-dayStart(autumn),25*3600000);
    process.env.TZ = 'America/Los_Angeles';
    assert.equal(localDay(new Date('2026-03-29T00:30:00Z')),'2026-03-28');
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

const base = {id:'sample',date:'2026-12-01T10:00:00.000Z',notes:'=SUM(1,2)',type:null,mood:0,poop:true,duration:0};
const backup = (entry,version=2) => JSON.stringify({version,entries:[entry]});

test('imports v2 exports, rejects malformed or unsupported records and keeps existing IDs on merge', () => {
  const imported = readBackup(backup(base));
  assert.equal(imported[0].duration,0);
  assert.equal(imported[0].type,null);
  assert.equal(imported[0].mood,0);
  assert.deepEqual(mergeEntries(imported,imported),imported);
  assert.equal(mergeEntries(imported,[{...imported[0],id:'distinct'}]).length,2);
  assert.equal(readBackup(backup({...base,type:0},3))[0].type,0);
  for (const source of ['{',backup(base,4),backup({...base,duration:-1}),backup({...base,type:8}),
    backup({...base,date:'2026-02-30T00:00:00.000Z'}),backup({...base,mood:'0'}),backup({...base,notes:42})]) {
    assert.throws(() => readBackup(source));
  }
});

test('CSV preserves quoting and neutralizes spreadsheet formulas', () => {
  const samples = ['=SUM(1,2)',' +cmd','-x','@x','\t=1','＝1','text "quoted"'];
  const output = csv(samples.map(notes => ({...base,notes})),['Date','Poop','Bristol','Duration','Before','After','Relief','Notes']);
  for (const dangerous of samples.slice(0,-1)) assert.ok(output.includes(`"'${dangerous}"`));
  assert.ok(output.includes('"text ""quoted"""'));
});
