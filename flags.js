// Schalter des Admins anwenden und anonym als "online" zählen
(()=>{
const db=window.tfClient;
const onKI=!!document.getElementById('vfile');
let off=new Set();
const style=document.createElement('style'),extra=document.createElement('style');document.head.append(style,extra);
const cover=document.createElement('div');
cover.style.cssText='position:fixed;inset:0;z-index:99;background:#14121f;color:#f4f1ff;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;font:18px system-ui,sans-serif';
const msg=document.createElement('p'),link=document.createElement('a');
link.href='admin.html';link.textContent='Admin';link.style.color='#ffcf33';cover.append(msg,link);document.body.append(cover);

const foot=document.createElement('footer');
foot.style.cssText='max-width:1000px;margin:32px auto 0;padding:16px 0;border-top:1px solid #37324f;text-align:center;font-size:13px;color:#aaa3c4';
foot.innerHTML='<p>Die Seite zählt anonym, wie viele Besucher gerade online sind.</p><p><a id="communityLink" href="community.html" style="color:#ffcf33">Community &amp; Rangliste</a></p><a href="admin.html" style="color:#ffcf33">Admin</a>';
document.body.append(foot);

const CSS={effects:'#effects,#tabFx',community:'#communityLink',export:'#export',save:'#save,#shot,#vsave,#share,#shotShare,#vshare',photo:'#photoLabel',share:'#share,#shotShare,#vshare',watermark:'#wmRow',preview:'#previewBtn,#previews',favorites:'#favAdd,#favs',trim:'#trim',
  ki_page:'a[href="ki-anime.html"]',ki_pro:'#pro',ki_photo:'label:has(#file),#go',ki_video:'label:has(#vfile),#vgo,#vmake,#len,#fps'};
function apply(){
  const ids=Object.keys(CSS).filter(k=>off.has(k)&&!(onKI&&k==='export')&&!(!onKI&&k.startsWith('ki_')&&k!=='ki_page'));
  const css=ids.map(k=>CSS[k]+'{display:none!important}').join('');
  if(style.textContent!==css)style.textContent=css;
  const closed=off.has('maintenance')?'Die Seite wird gerade gewartet. Bitte schau später wieder vorbei.':
    onKI&&off.has('ki_page')?'KI-Anime ist zurzeit ausgeschaltet.':'';
  msg.textContent=closed;cover.style.display=closed?'flex':'none';
  if(onKI){
    const select=document.getElementById('style'),options=[...select.options];
    for(const o of options)o.hidden=o.disabled=off.has('ki_style:'+o.value);
    const none=options.every(o=>o.disabled);
    // Gewählter Stil abgeschaltet: auf den ersten erlaubten wechseln (nicht mitten in einer Umwandlung)
    if(!none&&!select.disabled&&select.options[select.selectedIndex].disabled){select.value=options.find(o=>!o.disabled).value;select.dispatchEvent(new Event('change'))}
    const hide=none?'#go,#vgo,label:has(#model),#style{display:none!important}':'';
    if(extra.textContent!==hide)extra.textContent=hide;
    return;
  }
  if(typeof NAMES==='undefined')return;
  window.tfOff=off; // das Wasserzeichen wird beim Zeichnen abgefragt
  if(off.has('photo')&&photo)showDemo();
  const buttons=[...document.getElementById('filters').children];
  buttons.forEach((b,i)=>b.hidden=off.has('filter:'+NAMES[i]));
  for(const b of document.querySelectorAll('#previews button'))b.hidden=off.has('filter:'+b.dataset.filter);
  if(off.has('filter:'+NAMES[mode])&&document.getElementById('cancel').hidden){
    const free=buttons.findIndex(b=>!b.hidden);if(free>=0)setMode(free)}
}
async function load(){
  if(!db)return;
  const {data,error}=await db.from('toonfilm_flags').select('key,enabled');
  if(error||!data)return; // ohne Verbindung bleibt alles eingeschaltet
  off=new Set(data.filter(f=>!f.enabled).map(f=>f.key));apply();
}
load();setInterval(load,30000);setInterval(apply,1000);

if(!db)return;
// Punkte fürs Umwandeln: sobald der Speichern-Knopf erscheint. Grenzen prüft die Datenbank.
async function award(){
  if(!(await db.auth.getSession()).data.session)return;
  const {data}=await db.rpc('toonfilm_award_convert');
  if(!data)return;
  const t=document.createElement('div');t.textContent='+'+data+' Punkte';t.setAttribute('role','status');
  t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#ffcf33;color:#14121f;padding:10px 18px;border-radius:20px;font:600 16px system-ui,sans-serif;z-index:50';
  document.body.append(t);setTimeout(()=>t.remove(),4000);
}
for(const id of onKI?['save','vsave']:['save']){const b=document.getElementById(id);if(!b)continue;
  new MutationObserver(()=>{if(!b.hidden&&!(typeof useDemo!=='undefined'&&useDemo))award()}).observe(b,{attributes:true,attributeFilter:['hidden']})}
const busy=()=>{const shown=id=>{const e=document.getElementById(id);return !!e&&!e.hidden};
  return onKI?shown('vstop')||(document.getElementById('go').disabled&&document.getElementById('file').disabled):shown('cancel')};
const channel=db.channel('toonfilm-online',{config:{presence:{key:Math.random().toString(36).slice(2)}}});
let last=null,ready=false;
const track=()=>{const b=busy();if(ready&&b!==last){last=b;channel.track({page:onKI?'ki':'studio',busy:b})}};
channel.subscribe(s=>{ready=s==='SUBSCRIBED';if(ready){last=null;track()}});
setInterval(track,2000);
})();
