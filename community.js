const db=window.tfClient,$=id=>document.getElementById(id),say=t=>$('status').textContent=t;
let board={videos:[],users:[],me:null},session=null,tab='week',members='week';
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
  const me=board.me,ch=board.challenge,last=board.last_winners;
  if(me)$('me').textContent=me.nickname+': '+me.points+' Punkte'+(me.rank?' · Rang '+me.rank:'')+(me.banned?' (gesperrt)':'');
  $('badges').textContent=me&&me.badges&&me.badges.length?'Abzeichen: '+me.badges.map(b=>'🏅 '+b).join('  '):'';
  $('badges').hidden=!$('badges').textContent;
  $('rankInfo').hidden=!(board.users[0]&&board.users[0].rank)&&!(me&&me.rank);
  $('challengeBox').hidden=!ch&&!last;
  $('challengeTitle').textContent=ch?'Thema: '+ch.title:'Gerade läuft keine Challenge.';
  $('challengeText').hidden=!ch;$('joinRow').hidden=!ch;$('joinRow').style.display=ch?'flex':'none';$('tabChallenge').hidden=!ch;
  $('winners').textContent=last?'🏆 Zuletzt „'+last.title+'“: '+last.winners:'';
  if(!ch&&tab==='challenge'){tab='week';document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tab===tab))}
  $('memberTabs').hidden=!board.week;
  draw();
}
function draw(){
  const week=Date.now()-7*864e5;
  let list=board.videos;
  if(tab==='challenge')list=list.filter(v=>v.challenge).sort((a,b)=>b.avg-a.avg||b.votes-a.votes);
  else if(tab!=='new'){list=list.filter(v=>v.votes>=3&&(tab==='all'||Date.parse(v.created_at)>week)).sort((a,b)=>b.avg-a.avg||b.votes-a.votes).slice(0,20)}
  const box=$('videos');box.textContent='';
  if(!list.length)box.append(el('p',tab==='new'?'Noch keine Videos. Verlinke das erste!':'Noch kein Video mit 3 Bewertungen. Bewerte unter „Neu bewerten“.'));
  list.forEach((v,i)=>{
    const d=el('div');d.className='item';
    const a=el('a',(tab==='new'?'':(i+1)+'. ')+(v.challenge?'🏆 ':'')+v.title);
    a.translate=false; // Titel stammt von Mitgliedern und wird nicht übersetzt
    if(v.url.startsWith('https://')){a.href=v.url;a.target='_blank';a.rel='noopener noreferrer nofollow'}
    d.append(a,el('br'),el('small','von '+v.nickname+' · '+(v.votes?v.avg+' ★ aus '+v.votes+' Bewertungen':'noch keine Bewertung')),el('br'));
    if(v.mine){const x=el('button','Mein Video löschen');x.className='plain';x.onclick=()=>confirm('Video und die Punkte dafür löschen?')&&call('toonfilm_delete_video',{p_video:v.id},'Gelöscht.');d.append(x)}
    else for(let n=1;n<=5;n++){const s=el('button',n<=(v.my_stars||0)?'★':'☆');s.className='star';s.setAttribute('aria-label',n+' Sterne für '+v.title);
      s.onclick=()=>board.me?call('toonfilm_rate',{p_video:v.id,p_stars:n},'Danke für deine Bewertung.'):say('Zum Bewerten bitte oben anmelden.');d.append(s)}
    // Herz und Melden: null heißt, der Admin hat die Funktion ausgeschaltet
    const bar=el('div');
    if(v.likes!=null){const h=el('button',(v.liked?'❤️ ':'🤍 ')+v.likes);h.className='plain';h.setAttribute('aria-pressed',!!v.liked);h.setAttribute('aria-label','Herz');h.disabled=v.mine;
      h.onclick=()=>board.me?call('toonfilm_like',{p_video:v.id}):say('Für ein Herz bitte oben anmelden.');bar.append(h)}
    if(v.reported!=null&&!v.mine){const m=el('button',v.reported?'Gemeldet':'⚑ Melden');m.className='plain';m.disabled=v.reported;
      m.onclick=()=>{if(!board.me)return say('Zum Melden bitte oben anmelden.');
        if(confirm('Dieses Video als unpassend melden?'))call('toonfilm_report',{p_video:v.id},'Danke. Der Admin sieht sich das Video an.')};bar.append(m)}
    if(bar.children.length)d.append(bar);
    box.append(d);
  });
  $('users').textContent='';
  const people=members==='week'&&board.week?board.week:board.users;
  people.forEach(u=>$('users').append(el('li',u.nickname+' – '+u.points+' Punkte'+(u.rank?' · '+u.rank:''))));
  $('noUsers').hidden=!(people===board.week&&!people.length);
}
if(!db)say('Keine Verbindung. Bitte Seite neu laden.');
else{
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
  document.querySelectorAll('[data-members]').forEach(b=>b.onclick=()=>{members=b.dataset.members;document.querySelectorAll('[data-members]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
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
    if(await call('toonfilm_add_video',{p_title:$('title').value,p_url:$('url').value,p_challenge:!!board.challenge&&$('join').checked},p=>'Verlinkt: +'+p+' Punkte.'))e.target.reset()};
  $('logout').onclick=async()=>{await db.auth.signOut();say('Abgemeldet.');load()};
  $('deleteMe').onclick=()=>confirm('Spitzname, Videos, Bewertungen und Punkte endgültig löschen?')&&call('toonfilm_delete_me',{},'Deine Community-Daten sind gelöscht.');
  load();
}
