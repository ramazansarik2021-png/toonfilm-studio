const db=window.tfClient,$=id=>document.getElementById(id),say=t=>$('status').textContent=t;
let board={videos:[],users:[],me:null},session=null,tab='week';
function el(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e}
// Ruft eine Datenbankfunktion auf und zeigt Fehlermeldungen an
async function call(name,args,ok){
  const {data,error}=await db.rpc(name,args);
  if(error){say(error.message);return false}
  if(ok)say(typeof ok==='function'?ok(data):ok);
  await load();return true;
}
async function load(){
  session=(await db.auth.getSession()).data.session;
  const {data,error}=await db.rpc('toonfilm_board');
  if(error)return say('Die Rangliste konnte nicht geladen werden.');
  if(!data){document.querySelectorAll('section').forEach(s=>s.hidden=true);return say('Die Community ist zurzeit ausgeschaltet.')}
  board=data;
  $('auth').hidden=!!session;$('logout').hidden=!session;
  $('nickBox').hidden=!session||!!board.me;$('mine').hidden=!board.me;$('deleteMe').hidden=!board.me;
  if(board.me)$('me').textContent=board.me.nickname+': '+board.me.points+' Punkte'+(board.me.banned?' (gesperrt)':'');
  draw();
}
function draw(){
  const week=Date.now()-7*864e5;
  let list=board.videos;
  if(tab!=='new'){list=list.filter(v=>v.votes>=3&&(tab==='all'||Date.parse(v.created_at)>week)).sort((a,b)=>b.avg-a.avg||b.votes-a.votes).slice(0,20)}
  const box=$('videos');box.textContent='';
  if(!list.length)box.append(el('p',tab==='new'?'Noch keine Videos. Verlinke das erste!':'Noch kein Video mit 3 Bewertungen. Bewerte unter „Neu bewerten“.'));
  list.forEach((v,i)=>{
    const d=el('div');d.className='item';
    const a=el('a',(tab==='new'?'':(i+1)+'. ')+v.title);
    if(v.url.startsWith('https://')){a.href=v.url;a.target='_blank';a.rel='noopener noreferrer nofollow'}
    d.append(a,el('br'),el('small','von '+v.nickname+' · '+(v.votes?v.avg+' ★ aus '+v.votes+' Bewertungen':'noch keine Bewertung')),el('br'));
    if(v.mine){const x=el('button','Mein Video löschen');x.className='plain';x.onclick=()=>confirm('Video und die Punkte dafür löschen?')&&call('toonfilm_delete_video',{p_video:v.id},'Gelöscht.');d.append(x)}
    else for(let n=1;n<=5;n++){const s=el('button',n<=(v.my_stars||0)?'★':'☆');s.className='star';s.setAttribute('aria-label',n+' Sterne für '+v.title);
      s.onclick=()=>board.me?call('toonfilm_rate',{p_video:v.id,p_stars:n},'Danke für deine Bewertung.'):say('Zum Bewerten bitte oben anmelden.');d.append(s)}
    box.append(d);
  });
  $('users').textContent='';
  board.users.forEach(u=>$('users').append(el('li',u.nickname+' – '+u.points+' Punkte')));
}
if(!db)say('Keine Verbindung. Bitte Seite neu laden.');
else{
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
  $('authForm').onsubmit=async e=>{e.preventDefault();say('Anmelden …');
    const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('pass').value});
    if(error)return say('Anmeldung fehlgeschlagen. Bitte E-Mail und Passwort prüfen.');
    $('pass').value='';say('Angemeldet.');load()};
  $('signup').onclick=async()=>{
    if(!$('email').checkValidity()||$('pass').value.length<10)return say('Bitte eine gültige E-Mail und mindestens 10 Zeichen Passwort eingeben.');
    say('Registrieren …');
    const {data,error}=await db.auth.signUp({email:$('email').value.trim(),password:$('pass').value,options:{emailRedirectTo:location.origin+location.pathname}});
    if(error)return say('Registrierung nicht möglich: '+error.message);
    $('pass').value='';
    if(data.session){say('Willkommen! Wähle jetzt deinen Spitznamen.');load()}
    else say('Fast fertig: Öffne die Bestätigungs-E-Mail und melde dich danach hier an.')};
  $('nickForm').onsubmit=e=>{e.preventDefault();call('toonfilm_join',{nick:$('nick').value},'Spitzname gespeichert.')};
  $('addForm').onsubmit=async e=>{e.preventDefault();
    if(await call('toonfilm_add_video',{p_title:$('title').value,p_url:$('url').value},p=>'Verlinkt: +'+p+' Punkte.'))e.target.reset()};
  $('logout').onclick=async()=>{await db.auth.signOut();say('Abgemeldet.');load()};
  $('deleteMe').onclick=()=>confirm('Spitzname, Videos, Bewertungen und Punkte endgültig löschen?')&&call('toonfilm_delete_me',{},'Deine Community-Daten sind gelöscht.');
  load();
}
