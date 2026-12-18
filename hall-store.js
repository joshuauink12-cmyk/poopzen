import {fresh,validateHall,evaluate,mergeHall,hallKey} from './hall-engine.js';
import {meditationRecords} from './meditation.js';

const save=s=>localStorage.setItem(hallKey,JSON.stringify(s));
function read(){
  const raw=localStorage.getItem(hallKey);
  return raw ? validateHall(JSON.parse(raw)) : null;
}
export function snapshot(){
  try{return read()||fresh();}catch{return fresh();}
}
function announce(s,ids,history=false){
  if(ids.length&&s.alerts) document.dispatchEvent(new CustomEvent('hall-award',{detail:{ids,history}}));
}
export function migrate(entries){
  let s;
  try{s=read();}catch{/* rebuild from available evidence */}
  if(s) return;
  try{
    s=fresh();
    let records=[];
    try{records=meditationRecords();}catch{/* independent journal */}
    const ids=evaluate(s,{type:'history',entries,records});
    save(s);
    announce(s,ids,true);
  }catch{/* A storage failure must never block the journal. */}
}
export function track(type,data={}){
  try{
    const s=snapshot(),before=JSON.stringify(s);
    const ids=evaluate(s,{type,...data});
    if(JSON.stringify(s)!==before) save(s);
    announce(s,ids);
  }catch{/* optional progress only */}
}
export function preference(key,value){
  const s=snapshot();
  s[key]=value;
  save(s);
}
export function restoreHall(incoming,replace,entries,records){
  const current=snapshot();
  const next=incoming ? (replace?incoming:mergeHall(current,incoming)) : current;
  evaluate(next,{type:'history',entries,records});
  save(next);
  document.dispatchEvent(new Event('hall-clear'));
}
