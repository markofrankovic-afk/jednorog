/* Veza igre s Android aplikacijom: glas i tipka za natrag. U pregledniku se ne koristi. */
(function(){const A=window.Android;if(!A)return;
const live=new Map();let n=0;
class U{constructor(t){this.text=t||'';this.lang='hr-HR';this.rate=1;this.pitch=1;this.volume=1;this.voice=null;this.onend=this.onstart=this.onerror=null;}addEventListener(k,f){this['on'+k]=f;}}
const hr={lang:'hr-HR',name:'Android hrvatski',default:true,localService:true,voiceURI:'android-hr'};
const S={get speaking(){return live.size>0;},pending:false,paused:false,getVoices:()=>[hr],addEventListener(){},removeEventListener(){},pause(){},resume(){},
 speak(u){const id=String(++n);live.set(id,u);A.speak(id,String(u.text),+u.rate||1,+u.pitch||1);},
 cancel(){const l=[...live.values()];live.clear();A.stop();l.forEach(u=>{try{u.onend&&u.onend({});}catch(e){}});}};
window.__tts=(id,e)=>{const u=live.get(id);if(!u)return;if(e!=='start')live.delete(id);const f=u['on'+e];if(f)try{f.call(u,{type:e});}catch(_){}};
try{Object.defineProperty(window,'speechSynthesis',{value:S,configurable:true});Object.defineProperty(window,'SpeechSynthesisUtterance',{value:U,configurable:true,writable:true});}catch(e){}
/* na mobitelu i tabletu uvijek vrijede kontrole za dodir, i kad je spojen miš ili tipkovnica */
const mm=window.matchMedia.bind(window);window.matchMedia=q=>/^\(pointer:\s*coarse\)$/.test(q)?mm('all'):mm(q);
document.addEventListener('DOMContentLoaded',()=>{const c=document.createElement('style');c.textContent='#ride.on .touch{display:block}#ride .keys{display:none}';document.head.appendChild(c);});
/* kad se aplikacija ostavi u pozadini, glazba mora stati */
const ctx=[],stao=new Set();for(const k of ['AudioContext','webkitAudioContext']){const C=window[k];if(C)window[k]=class extends C{constructor(...a){super(...a);ctx.push(this);}};}
const media=new Set(),pl=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){media.add(this);return pl.apply(this,arguments);};
let hid=false;const pauza=h=>{if(h===hid)return;hid=h;if(h){S.cancel();ctx.forEach(c=>{if(c.state==='running'){stao.add(c);c.suspend();}});media.forEach(m=>{if(!m.paused){stao.add(m);m.pause();}});}else{stao.forEach(o=>{try{const p=o.resume?o.resume():o.play();p&&p.catch&&p.catch(()=>{});}catch(e){}});stao.clear();}};
window.__pauza=pauza;document.addEventListener('visibilitychange',()=>pauza(document.hidden));
let last=0,lk='';const twice=(k,t)=>{const q=Date.now(),ok=lk===k&&q-last<2500;last=q;lk=k;if(!ok)A.toast(t);return ok;};
const vis=i=>{const e=document.getElementById(i);return !!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');};
const click=i=>document.getElementById(i).click();
/* vraća true ako je igra obradila tipku; false znači izlaz iz aplikacije */
window.__natrag=()=>{if(window.__prijenos&&window.__prijenos())return true;return ((vis,click,twice)=>{const s=document.body.dataset.scr||'sTitle';if(s==='sTitle'||s==='sCreate'||(s==='sStable'&&!vis('bStUp')))return twice('izlaz','Još jednom natrag za izlaz')?false:true;if(vis('bResDone')){click('bResDone');return true;}if(vis('bHome')){if(twice('stala','Još jednom natrag za štalu'))click('bHome');return true;}const k=t=>dispatchEvent(new KeyboardEvent(t,{code:'Escape',key:'Escape',bubbles:true}));k('keydown');setTimeout(()=>k('keyup'),140);return true;})(vis,click,twice);};
})();
