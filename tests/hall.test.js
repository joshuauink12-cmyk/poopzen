import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,tiers,categories} from '../hall-catalog.js';
import {fresh,validateHall,mergeHall,evaluate,progress,collections} from '../hall-engine.js';
import {practices,quick} from '../meditation.js';
import {locations} from '../locations.js';
import {imageIds} from '../hall-images.js';
const images=JSON.parse(readFileSync('wisdom/images.json'));
const quotes=JSON.parse(readFileSync('wisdom/quotes.json'));
const audio=JSON.parse(readFileSync('audio/manifest.json'));
const stamp=new Date(2024,1,29,23);
const row={notes:'',date:stamp.toISOString(),poop:true,timed:true,before:3,mood:2,location:'home'};

test('exact rarity budget, bilingual fields, category coverage, distinct engravings and live asset IDs',()=>{
  assert.equal(catalog.length,100);
  assert.deepEqual(tiers.map((_,i)=>catalog.filter(a=>a.rarity===i).length),[35,25,20,15,5]);
  assert.deepEqual(tiers.map((_,i)=>catalog.filter(a=>a.rarity===i&&a.secret).length),[4,9,9,7,1]);
  assert.equal(new Set(catalog.map(x=>x.category)).size,categories.length);
  for(const a of catalog){
    assert.ok(categories[a.category]&&tiers[a.rarity]&&a.icon.startsWith('M'));
    for(const field of [a.name,a.description,a.condition]) assert.ok(field.length===2&&field.every(x=>x.trim()));
  }
  for(const f of [a=>a.id,a=>a.icon,a=>a.name[0],a=>a.name[1]]) assert.equal(new Set(catalog.map(f)).size,100);
  assert.deepEqual(imageIds,images.map(i=>i.id));
  for(const id of Object.values(collections).flat()) assert.ok(audio.some(x=>x.id===id));
});

test('each trophy unlocks once at its own boundary from supported events',()=>{
  const s=fresh();
  const run=(expected,event)=>{
    const ids=evaluate(s,event,stamp);
    assert.deepEqual(ids.sort(),expected.sort(),JSON.stringify(event));
    for(const id of ids) assert.equal(s.unlocked[id],stamp.toISOString());
  };
  const entry=(date,opts={})=>({type:'entry',row:{...row,date:date.toISOString(),...opts}});
  run(['journal:1','timed','both','blank','night','leap','home'],entry(stamp));
  run(['edit','banano','cheese','tax'],{...entry(stamp,{notes:'¡QUESO! BANANO, impuesto.'}),edit:true});
  run(['mood'],entry(stamp,{poop:false}));
  for(const [id,m,d,h,min] of [['digits',3,2,12,34],['incident',3,2,16,20],['zero',3,2,0,0],['newyear',1,1],['love',2,14],['eve',12,24]]){
    run([id],entry(new Date(2024,m-1,d,h??10,min??0)));
  }
  let n=1;
  for(const [id] of locations.slice(1)){
    n++;
    const ids=[id];
    if(n===4) ids.push('journal:10');
    if([5,10].includes(n)) ids.push('places:'+n);
    run(ids,entry(stamp,{location:id,locationText:id==='other'?'Cafe':''}));
  }
  for(let i=18;i<=1000;i++) run([50,100,250,500,1000].includes(i)?['journal:'+i]:[],entry(stamp));
  for(const id of ['hall','settings','insights','language','credits','copy','export','csv','fart','share']){
    run([id],{type:id});run([],{type:id});
  }
  run(['dark','bat'],{type:'dark'});
  let seconds=0;
  for(let i=1;i<=70;i++){
    const p=practices[i-1]||practices.find(a=>a.id==='nothing');
    const ids=i<=8?[p.id]:[];
    if(i===1||i===10) ids.push('sessions:'+i);
    if(i===8) ids.push('guided:8');
    for(const m of [60,600]) if(seconds<m*60&&seconds+p.seconds>=m*60) ids.push('minutes:'+m);
    seconds+=p.seconds;
    run(ids,{type:'guided',id:p.id,seconds:p.seconds});
  }
  quick.forEach(({id},i)=>run([id,...(i===0?['breaths:1']:i===5?['quick:6']:[])],{type:'quick',id}));
  for(let i=4;i<=25;i++) run(i===25?['breaths:25']:[],{type:'quick',id:'box'});
  let count=0;
  for(const [group,list] of Object.entries(collections)){
    list.forEach((id,i)=>{
      const ids=i===3?[group+':4']:[];
      count++;
      if([1,8,16].includes(count)) ids.push('sounds:'+count);
      if(['brown-noise','deep-space','cozy-fire'].includes(id)) ids.push(id);
      run(ids,{type:'sounds',id});
    });
  }
  quotes.forEach(({id},i)=>{
    run([1,10,42,100,250,500].includes(i+1)?['quotes:'+(i+1)]:[],{type:'quotes',id});
    run([],{type:'quotes',id});
  });
  images.forEach(({id},i)=>{
    const ids=[100,200].includes(i+1)?['images:'+(i+1)]:[];
    if(catalog.some(a=>a.id===id)) ids.push(id);
    if(id==='118220500') ids.push('spud');
    if(id==='1456754') ids.push('puddle');
    if(id==='146336274') ids.push('orbit');
    run(ids,{type:'images',id});run([],{type:'images',id});
  });
  assert.equal(Object.keys(s.unlocked).length,100);
  assert.deepEqual(validateHall(JSON.parse(JSON.stringify(s))),s);
});

test('history is retrospective and repeatable, without guessing discovery or keeping notes',()=>{
  const s=fresh();
  const e={type:'history',entries:[{...row,notes:'Private Queso. банано superbanano bananoé tax2'}],records:[{practice:'quiet',seconds:300}]};
  evaluate(s,e);
  assert.equal(s.unlocked.cheese,null);
  assert.equal(s.unlocked.quiet,null);
  assert.ok(!JSON.stringify(s).includes('Private'));
  for(const id of ['banano','tax','edit','images:100','quotes:1','spud']) assert.ok(!(id in s.unlocked));
  assert.deepEqual(evaluate(s,e),[]);
  evaluate(s,{type:'history',entries:[],records:[]});
  assert.equal(progress(s,{metric:'minutes'}),5);
  assert.equal(s.unlocked.home,null);
});
test('local-day pair, partial progress, merge, unknown IDs, deduplication and invalid snapshots',()=>{
  const a=fresh(),b=fresh();
  evaluate(a,{type:'images',id:'118220500'},stamp);
  const next=new Date(2024,2,1,1);
  evaluate(a,{type:'guided',id:'quiet',seconds:300},next);
  assert.ok(!('spud' in a.unlocked));
  evaluate(a,{type:'images',id:'118220500'},next);
  assert.ok(a.unlocked.spud);
  evaluate(b,{type:'quotes',id:'q-001'});
  b.unlocked.future=null;
  b.quotes.push('q-001');
  const clean=validateHall(b);
  assert.ok(!('future' in clean.unlocked));
  const merged=mergeHall(a,clean);
  assert.equal(merged.quotes.length,1);
  assert.equal(merged.images.length,1);
  assert.deepEqual(mergeHall(structuredClone(merged),clean),merged);
  for(const bad of [{journal:-1},{breaths:4.5},{seconds:Infinity},{images:['bad']},{sound:1},{unlocked:{hall:'garbage'}},{day:'2023-02-29',visit:'guided'}]){
    assert.throws(()=>validateHall({...fresh(),...bad}));
  }
});
