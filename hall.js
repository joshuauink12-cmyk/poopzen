import {catalog,categories,tiers} from './hall-catalog.js';
import {progress} from './hall-engine.js';
import {language,locale} from './i18n.js';
import {snapshot,preference} from './hall-store.js';
import {playHallCue} from './zen-audio.js';

const l=(en,es)=>language==='es'?es:en;
const text=pair=>l(...pair);
const $=s=>document.querySelector(s);
const locked='M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3';
const badge=(path,level)=>`<span class="medal tier${level}" aria-hidden="true"><svg viewBox="0 0 48 52" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" opacity=".18" d="M7 29h34l-4 22-13-7-13 7z"/><circle cx="24" cy="22" r="20" fill="var(--white)"/><circle cx="24" cy="22" r="17" stroke-dasharray="1 4" opacity=".55"/><path transform="translate(12 10)" d="${path}"/></svg></span>`;
const count=s=>Object.keys(s.unlocked).length;
const meter=(value,max,label)=>`<progress value="${value}" max="${max}" aria-label="${label}"></progress>`;
const secret=()=>l('Secret achievement','Logro secreto');
const state=open=>open?l('Unlocked','Desbloqueado'):l('Locked','Bloqueado');
function tile(a,s){
  const open=Object.hasOwn(s.unlocked,a.id);
  const hidden=!open&&a.secret;
  const title=hidden?secret():text(a.name);
  const date=s.unlocked[a.id];
  const value=Math.min(progress(s,a),a.target);
  const stamp=date?new Date(date).toLocaleDateString(locale(),{dateStyle:'medium'}):l('Retrospective','Retroactivo');
  return `<details class="trophy tier${a.rarity} ${open?'earned':''}">
    <summary>${badge(hidden?locked:a.icon,a.rarity)}<span><small>${text(tiers[a.rarity])} · ${state(open)}</small>
    <strong>${title}</strong>${open?`<span class="stamp">${stamp}</span>`:!hidden&&a.target>1?`<span class="meter">${meter(value,a.target,title)} ${value} / ${a.target}</span>`:''}</span></summary>
    <div>${hidden?l('The archive denies all knowledge.','El archivo niega saber nada.'):`<em>${text(a.description)}</em><p>${text(a.condition)}</p><small>${text(categories[a.category])}</small>`}</div></details>`;
}
const filters={status:'',category:'',rarity:''};
function select(key,label,items){
  return `<label>${label}<select data-hall-filter="${key}"><option value="">${l('All','Todos')}</option>${items.map((x,i)=>`<option value="${i}" ${String(i)===filters[key]?'selected':''}>${text(x)}</option>`).join('')}</select></label>`;
}
function results(s){
  const items=catalog.filter(a=>{
    const open=Object.hasOwn(s.unlocked,a.id);
    // A concealed trophy cannot be identified via category filtering.
    return (!filters.status||Number(filters.status)===Number(open))&&
      (!filters.category||((open||!a.secret)&&Number(filters.category)===a.category))&&
      (!filters.rarity||Number(filters.rarity)===a.rarity);
  });
  return `<p class="hint" aria-live="polite">${items.length} ${l('results','resultados')}${filters.category?l(' · Secrets stay uncategorized until revealed.',' · Los secretos no tienen categoría visible hasta descubrirlos.'):''}</p>
   <div class="trophy-grid">${items.map(a=>tile(a,s)).join('')||l('No matches. Try another filter.','Sin resultados. Prueba otro filtro.')}</div>`;
}
export function hallView(){
  const s=snapshot(),n=count(s);
  return `<section class="hall"><div class="hall-banner"><div><p class="eyebrow">POOPZEN · ${l('PRIVATE COLLECTION','COLECCIÓN PRIVADA')}</p>
    <h1>Hall of Shit</h1><p>${l('An entirely unnecessary record of ordinary things.','Un registro totalmente innecesario de cosas normales.')}</p></div>
    <div class="hall-total"><strong>${n} / 100</strong> · ${n}% ${l('unlocked','desbloqueado')}${meter(n,100,l('Collection','Colección'))}</div></div>
    <div class="hall-filters">${select('status',l('Status','Estado'),[['Locked','Bloqueados'],['Unlocked','Desbloqueados']])}
    ${select('category',l('Category','Categoría'),categories)}${select('rarity',l('Rarity','Rareza'),tiers)}</div>
    <div id="hall-results">${results(s)}</div></section>`;
}
export function hallSettings(){
  const s=snapshot();
  return `<section class="card settings-card"><h2><a class="text-link" href="#hall">Hall of Shit →</a></h2>
  <label class="poop-check"><input type="checkbox" data-hall-pref="alerts" ${s.alerts?'checked':''}>${l('Show achievement notices','Mostrar avisos de logros')}</label>
  <label class="poop-check"><input type="checkbox" data-hall-pref="sound" ${s.sound?'checked':''}>${l('Play a soft cue with notices','Reproducir un sonido suave con los avisos')}</label>
  <p class="hint">${l('Uses the optional save sound when effects are enabled. Tracking stays local even with notices off.','Usa el sonido de guardado si los efectos están activos. Los logros se guardan en el dispositivo incluso sin avisos.')}</p></section>`;
}
let queue=[],timer,current;
function clear(){
  clearTimeout(timer);
  current=null;
  $('#hall-notice').replaceChildren();
}
function reset(){queue=[];clear();}
let registering=false;
export function setRegistering(value){registering=value;}
function busy(){
  return registering||document.hidden||document.querySelector('dialog[open],.zen-player,#status:not(:empty)');
}
export function flush(){
  if(!queue.length&&!current) return;
  if(busy()){
    if(current){queue.unshift(current);clear();}
    return;
  }
  if(current) return;
  const prefs=snapshot();
  if(!prefs.alerts){reset();return;}
  current=queue.shift();
  const {ids,history}=current;
  const a=catalog.find(item=>item.id===ids[0]);
  const summary=history||ids.length>3;
  const title=summary?`${ids.length} ${l('achievements','logros')}`:text(a.name);
  const message=summary?l('View your collection in Hall of Shit.','Mira tu colección en Hall of Shit.'):text(a.description);
  $('#hall-notice').innerHTML=`<div class="tier${a.rarity}">${badge(a.icon,a.rarity)}<span><small>${history?l('From your history','De tu historial'):summary?'Hall of Shit':text(tiers[a.rarity])+' · '+state(true)}</small><strong>${title}</strong>${message}</span></div>`;
  if(!current.shown&&!history&&prefs.sound&&location.hash!=='#zen') playHallCue(()=>!busy()&&snapshot().sound&&snapshot().alerts);
  current.shown=true;
  timer=setTimeout(()=>{clear();flush();},4200);
}
document.addEventListener('hall-award',({detail})=>{
  if(detail.history) queue.push(detail);
  else {
    const ids=[...queue.filter(x=>!x.history).flatMap(x=>x.ids),...detail.ids];
    queue=queue.filter(x=>x.history);
    queue.push(...(ids.length>3?[{ids}]:ids.map(id=>({ids:[id]}))));
  }
  setTimeout(flush,0);
});
document.addEventListener('hall-clear',reset);
document.addEventListener('close',()=>setTimeout(flush,0),true);
document.addEventListener('visibilitychange',flush);
document.addEventListener('change',({target})=>{
  const {hallFilter,hallPref}=target.dataset;
  if(hallFilter){
    filters[hallFilter]=target.value;
    $('#hall-results').innerHTML=results(snapshot());
  }
  if(hallPref){
    try{preference(hallPref,target.checked);}
    catch{target.checked=!target.checked;}
    if(hallPref==='alerts'&&!target.checked) reset();
  }
});
