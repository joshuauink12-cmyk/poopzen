import {catalog} from './hall-catalog.js';
import {imageIds} from './hall-images.js';
import {practices,quick} from './meditation.js';
import {locations} from './locations.js';
import {localDay,isPoop} from './data.js';

export const hallKey='poopzen.hall.v1';
export const collections={
  rain:['sacred-rain','rainy-window','forest-rain','midnight-storm'],
  nature:['natural-release','let-it-flow','sacred-river','cozy-fire'],
  zen:['inner-peace','throne-symphony','bamboo-spirit','deep-zen'],
  still:['japanese-garden','deep-space','brown-noise','soft-wind']
};
const allowed={
  places:locations.map(([id])=>id),guided:practices.map(p=>p.id),quick:quick.map(p=>p.id),
  sounds:Object.values(collections).flat(),images:imageIds,
  quotes:Array.from({length:500},(_,i)=>'q-'+String(i+1).padStart(3,'0'))
};
const limits={journal:1000,sessions:10,seconds:36000,breaths:25};
const known=new Set(catalog.map(a=>a.id));
const validDate=value=>typeof value==='string' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString()===value;
const object=value=>value && typeof value==='object' && !Array.isArray(value);
const fail=()=>{throw Error('Invalid Hall backup');};

export function fresh(){
  return {version:1,unlocked:{},alerts:true,sound:false,
    ...Object.fromEntries(Object.keys(allowed).map(k=>[k,[]])),
    journal:0,sessions:0,seconds:0,breaths:0,day:null,visit:null};
}

export function validateHall(input){
  if(!object(input)||input.version!==1||!object(input.unlocked)) fail();
  const out=fresh();
  for(const [id,date] of Object.entries(input.unlocked)){
    if(!known.has(id)) continue;
    if(date!==null&&!validDate(date)) fail();
    out.unlocked[id]=date;
  }
  for(const key of ['alerts','sound']){
    if(typeof input[key]!=='boolean') fail();
    out[key]=input[key];
  }
  for(const [key,max] of Object.entries(limits)){
    if(!Number.isInteger(input[key])||input[key]<0||input[key]>max) fail();
    out[key]=input[key];
  }
  for(const [key,ids] of Object.entries(allowed)){
    const list=input[key];
    if(!Array.isArray(list)||list.length>ids.length*2||list.some(id=>!ids.includes(id))) fail();
    out[key]=[...new Set(list)];
  }
  if(input.day!==null){
    if(typeof input.day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(input.day)||
      !validDate(input.day+'T00:00:00.000Z')||!['potato','guided'].includes(input.visit)) fail();
    out.day=input.day;
    out.visit=input.visit;
  }
  return out;
}

export function mergeHall(a,b){
  for(const key of Object.keys(allowed)) a[key]=[...new Set([...a[key],...b[key]])];
  // Without per-event identifiers, summing two snapshots double-counts reimports.
  for(const key of Object.keys(limits)) a[key]=Math.max(a[key],b[key]);
  for(const [id,date] of Object.entries(b.unlocked)){
    if(a.unlocked[id]==null || (date && date<a.unlocked[id])) a.unlocked[id]=date;
  }
  if(b.day && (!a.day||a.day<b.day)){a.day=b.day;a.visit=b.visit;}
  else if(b.day && b.day===a.day && a.visit!==b.visit && !Object.hasOwn(a.unlocked,'spud')) a.unlocked.spud=null;
  return a;
}

export function progress(s,{metric}){
  if(Object.hasOwn(allowed,metric)) return s[metric].length;
  if(Object.hasOwn(collections,metric)) return collections[metric].filter(x=>s.sounds.includes(x)).length;
  if(metric==='minutes') return Math.floor(s.seconds/60);
  if(Object.hasOwn(limits,metric)) return s[metric];
  return Number(Object.hasOwn(s.unlocked,metric));
}
const night=h=>h>=22||h<6;
const calendar={'1-1':'newyear','12-24':'eve','2-14':'love','2-29':'leap'};
const words=/(?<![\p{L}\p{M}\p{N}_])(cheese|queso|banano|tax|impuesto)(?![\p{L}\p{M}\p{N}_])/giu;
function journal(row,hit){
  for(const [word] of row.notes.matchAll(words)){
    hit(({queso:'cheese',impuesto:'tax'})[word.toLowerCase()]||word.toLowerCase());
  }
  if(!isPoop(row)){hit('mood');return;}
  if(!row.notes.trim()) hit('blank');
  if(row.before!=null&&row.mood!=null) hit('both');
  if(row.timed) hit('timed');
  if(row.location) hit(row.location);
  const d=new Date(row.date), h=d.getHours(), m=d.getMinutes();
  if(night(h)) hit('night');
  if(h===12&&m===34) hit('digits');
  if(h===0&&m===0) hit('zero');
  if((h===4||h===16)&&m===20) hit('incident');
  const date=calendar[(d.getMonth()+1)+'-'+d.getDate()];
  if(date) hit(date);
}

// Null timestamps mean evidence from a snapshot, never an invented unlock time.
export function evaluate(s,event,now=new Date()){
  const gained=[];
  const historic=event.type==='history';
  function hit(id){
    if(known.has(id)&&!Object.hasOwn(s.unlocked,id)){
      s.unlocked[id]=historic?null:now.toISOString();
      gained.push(id);
    }
  }
  function add(key,id){
    if(!allowed[key].includes(id)) return;
    if(!s[key].includes(id)) s[key].push(id);
    hit(id);
  }
  function pair(visit){
    if(Object.hasOwn(s.unlocked,'spud')) return;
    const day=localDay(now);
    if(day===s.day&&s.visit!==visit){hit('spud');s.day=s.visit=null;}
    else {s.day=day;s.visit=visit;}
  }
  function entry(row){
    journal(row,hit);
    if(isPoop(row)&&row.location) add('places',row.location);
  }
  const {type,id}=event;
  switch(type){
    case 'history': {
      let count=0,seconds=0;
      for(const row of event.entries){entry(row);if(isPoop(row)) count++;}
      for(const record of event.records){add('guided',record.practice);seconds+=record.seconds;}
      s.journal=Math.max(s.journal,count);
      s.sessions=Math.max(s.sessions,event.records.length);
      s.seconds=Math.max(s.seconds,seconds);
      break;
    }
    case 'entry':
      entry(event.row);
      if(event.edit) hit('edit');
      if(!event.edit&&isPoop(event.row)) s.journal++;
      break;
    case 'guided':
      if(!allowed.guided.includes(id)) break;
      add(type,id);s.sessions++;s.seconds+=event.seconds;pair('guided');break;
    case 'quick':
      add(type,id);
      if(['quick-breathing','quick-mindfulness','box'].includes(id)) s.breaths++;
      break;
    case 'images':
      add(type,id);
      if(id==='118220500') pair('potato');
      break;
    case 'quotes': case 'sounds':add(type,id);break;
    default:
      hit(type);
      if(type==='dark'&&night(now.getHours())) hit('bat');
  }
  for(const [key,max] of Object.entries(limits)) s[key]=Math.min(s[key],max);
  if(historic) for(const key of ['places','guided','quick','sounds','images']) s[key].forEach(hit);
  for(const a of catalog) if(a.metric!==a.id&&progress(s,a)>=a.target) hit(a.id);
  if(s.images.includes('146336274')&&s.sounds.includes('deep-space')) hit('orbit');
  if(s.images.includes('1456754')&&collections.rain.every(id=>s.sounds.includes(id))) hit('puddle');
  return gained;
}
