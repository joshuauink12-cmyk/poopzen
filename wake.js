// A late grant must not survive pause, navigation or a different session.
let active=false, ticket=0, sentinel;
async function sync(){
  const version=++ticket;
  const native=window.Capacitor;
  if(native?.getPlatform?.()==='android' && native.nativePromise){
    try{
      await native.nativePromise('PracticeScreen','setActive',{active:active&&!document.hidden});
      return;
    } catch { if(version!==ticket) return; }
  }
  if(!active||document.hidden){
    const held=sentinel;
    sentinel=null;
    try{await held?.release();}catch{/* already revoked */}
    return;
  }
  if(sentinel||!navigator.wakeLock?.request) return;
  try{
    const grant=await navigator.wakeLock.request('screen');
    if(version!==ticket){await grant.release();return;}
    sentinel=grant;
    grant.addEventListener('release',()=>{if(sentinel===grant) sentinel=null;},{once:true});
  }catch{/* Power saving policy and embedded browsers can deny this request. */}
}
export function keepAwake(value){
  active=value;
  sync();
}
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',()=>keepAwake(false));
