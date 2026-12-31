const db=window.tfClient,$=id=>document.getElementById(id),say=t=>$('status').textContent=t;
const NAMES=['Original','Comic','Anime','Bleistift','Ölgemälde','Pop-Art','Noir','Neon','Pixel-Art','Aquarell','Manga','VHS','Skizze','Zeichentrick','Cyberpunk','Comic-Mix','Gangster-Poster','Bausteine','Anime-Kinofilm','3D-Märchen','Cinematic','Gruselcomic','Porträt-Skizze','Ghibli-Look'];
// [Schlüssel, Beschriftung]. "maintenance" ist umgekehrt: Haken = Seite gesperrt.
const SWITCHES=[['Seite',[['maintenance','Wartungsmodus (Haken = Seite gesperrt)']]],
['Funktionen',[['export','Film umwandeln'],['save','Speichern'],['photo','Fotos in den Kunstfiltern'],['share','Teilen-Knopf'],['watermark','Wasserzeichen'],['preview','Stil-Vorschau'],['favorites','Favoriten'],['trim','Ausschnitt wählen'],['effects','Video-Effekte'],['ki_page','KI-Anime-Seite'],['ki_photo','KI: Fotos'],['ki_video','KI: Videos'],['ki_pro','KI: Profi-Umwandlung (Google Colab)'],['ki_models','KI: bereitgestellte Dateien & Links'],['community','Community & Rangliste'],['likes','Herz-Knopf bei Videos'],['reports','Melden-Knopf bei Videos'],['lang','Sprachen (Türkisch, Englisch)'],['weekly','Wochen-Rangliste'],['ranks','Ränge & Abzeichen'],['challenge','Wochen-Challenge']]],
['KI-Stile',['Hayao','Shinkai','Porträt-Skizze','Ghibli-c1','3D-Märchen','3D-Porträt','Eigenes Modell'].map(n=>['ki_style:'+n,n])],
['Filter',NAMES.slice(1).map(n=>['filter:'+n,n])]];
let channel=null;
const weak=p=>p.length<10||/^(.)\1*$/.test(p);
function gate(){const must=sessionStorage.getItem('tf-weak')==='1';$('rest').hidden=must;if(must)$('pwbox').open=true;$('pwhint').hidden=!must}
async function panel(){
  const {data:{session}}=await db.auth.getSession();
  if(!session)return show(false);
  const {data:me,error}=await db.from('toonfilm_admins').select('user_id').maybeSingle();
  if(error||!me){await db.auth.signOut();show(false);return say('Dieses Konto hat keine Admin-Rechte.')}
  const {data:flags,error:e2}=await db.from('toonfilm_flags').select('key,enabled');
  if(e2)return say('Schalter konnten nicht geladen werden.');
  const state=Object.fromEntries(flags.map(f=>[f.key,f.enabled]));
  $('switches').textContent='';
  for(const [title,list] of SWITCHES){
    const group=document.createElement('details'),h=document.createElement('summary');group.className='card';h.textContent=title;group.append(h);$('switches').append(group);
    for(const [key,label] of list){
      const row=document.createElement('label'),box=document.createElement('input');row.className='row';box.type='checkbox';
      const invert=key==='maintenance';
      box.checked=invert?state[key]===false:state[key]!==false;
      box.onchange=async()=>{
        box.disabled=true;
        const enabled=invert?!box.checked:box.checked;
        const {data,error}=await db.from('toonfilm_flags').upsert({key,enabled,updated_at:new Date().toISOString()}).select();
        box.disabled=false;
        if(error||!data.length){box.checked=!box.checked;say('Nicht gespeichert. Bitte neu anmelden.')}else say('Gespeichert: '+label);
        scrollTo({top:scrollY});
      };
      row.append(label,box);group.append(row);
    }
  }
  gate();show(true);aiFiles();community();say('Angemeldet als '+session.user.email);watch();
}
async function aiFiles(){
  const list=$('ailist');
  const {data,error}=await db.from('toonfilm_ai_files').select('*').order('created_at');
  if(error)return list.textContent='Die Liste konnte nicht geladen werden.';
  list.textContent='';
  if(!data.length)list.append('Noch keine Einträge.');
  for(const f of data){
    const r=document.createElement('div'),s=document.createElement('span'),box=document.createElement('input'),del=document.createElement('button');
    r.className='row';s.textContent=f.title+' – '+f.style+' – '+(f.url?'Link':'Datei')+(f.active?'':' (aus)');s.style.cssText='flex:1;overflow-wrap:anywhere';
    box.type='checkbox';box.checked=f.active;box.setAttribute('aria-label','Aktiv: '+f.title);
    box.onchange=async()=>{const {data,error}=await db.from('toonfilm_ai_files').update({active:box.checked}).eq('id',f.id).select();
      aisay(error||!data.length?'Nicht gespeichert.':'Gespeichert.');aiFiles()};
    del.type='button';del.textContent='Löschen';
    del.onclick=async()=>{if(!confirm('„'+f.title+'“ wirklich löschen?'))return;
      if(f.path){const {error}=await db.storage.from('toonfilm-models').remove([f.path]);if(error)return aisay('Nicht gelöscht: '+error.message)}
      const {data,error}=await db.from('toonfilm_ai_files').delete().eq('id',f.id).select();
      aisay(error||!data.length?'Nicht gelöscht.':'Gelöscht.');aiFiles()};
    r.append(s,box,del);list.append(r);
  }
}
const aisay=t=>$('aistatus').textContent=t;
$('aiform').onsubmit=async e=>{
  e.preventDefault();
  const file=$('aifile').files[0],url=$('aiurl').value.trim(),title=$('aititle').value.trim();
  if(!title)return aisay('Bitte einen Namen eingeben.');
  if(!file===!url)return aisay('Bitte entweder eine Datei wählen oder einen Link eintragen.');
  if(url&&!/^https:\/\/\S+$/.test(url))return aisay('Der Link muss mit https:// beginnen.');
  if(file&&!/\.onnx$/i.test(file.name))return aisay('Es sind nur KI-Dateien mit der Endung .onnx möglich.');
  if(file&&file.size>50*1024*1024)return aisay('Die Datei ist größer als 50 MB.');
  const row={title,style:$('aistyle').value};
  $('aiadd').disabled=true;aisay(file?'Datei wird hochgeladen …':'Wird gespeichert …');
  if(url)row.url=url;
  else{
    row.path=Date.now()+'-'+file.name.replace(/\.onnx$/i,'').replace(/[^A-Za-z0-9._-]/g,'_')+'.onnx';
    const {error}=await db.storage.from('toonfilm-models').upload(row.path,file,{contentType:'application/octet-stream'});
    if(error){$('aiadd').disabled=false;return aisay('Hochladen fehlgeschlagen: '+error.message)}
  }
  const {error}=await db.from('toonfilm_ai_files').insert(row);
  if(error&&row.path)await db.storage.from('toonfilm-models').remove([row.path]);
  $('aiadd').disabled=false;
  if(error)return aisay('Nicht gespeichert: '+error.message);
  $('aiform').reset();aisay('Hinzugefügt. Nutzer sehen es nach spätestens 30 Sekunden.');aiFiles();
};
async function community(){
  const box=$('community');
  const {data,error}=await db.rpc('toonfilm_admin_data');
  if(error)return box.textContent='Community-Daten konnten nicht geladen werden.';
  box.textContent='';
  const head=t=>{const h=document.createElement('h2');h.textContent=t;box.append(h)};
  const set=async(what,target,val)=>{const {error}=await db.rpc('toonfilm_admin_set',{what,target:String(target),val});say(error?'Nicht gespeichert: '+error.message:'Gespeichert.');community()};
  const row=(text,control)=>{const r=document.createElement('div'),s=document.createElement('span');r.className='row';s.textContent=text;s.style.overflowWrap='anywhere';r.append(s,control);box.append(r)};
  const button=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;return b};
  head('Wochen-Challenge');
  const act=async(action,p_title)=>{const {data,error}=await db.rpc('toonfilm_admin_challenge',{action,p_title});
    say(error?'Nicht gespeichert: '+error.message:data);$('chmsg').textContent=error?error.message:data;community2()};
  const community2=async()=>{const note=$('chmsg')?.textContent;await community();if(note)$('chmsg').textContent=note};
  if(data.challenge){
    box.append('Läuft: „'+data.challenge.title+'“ ('+data.challenge.videos+' Videos)');
    const bar=document.createElement('div');
    bar.append(button('Beenden und Sieger küren',()=>confirm('Challenge beenden und Bonuspunkte verteilen?')&&act('finish')),
      button('Ohne Sieger abbrechen',()=>confirm('Challenge ohne Gewinner beenden?')&&act('cancel')));box.append(bar);
  }else{
    const i=document.createElement('input');i.type='text';i.maxLength=80;i.placeholder='z. B. Winter im Ghibli-Look';i.setAttribute('aria-label','Thema der Challenge');
    box.append(i,button('Challenge starten',()=>i.value.trim().length<3?($('chmsg').textContent='Das Thema braucht mindestens 3 Zeichen.'):act('start',i.value)));
  }
  const note=document.createElement('p');note.id='chmsg';note.setAttribute('role','status');box.append(note);
  head('Punktwerte');
  for(const [k,label] of [['convert','Video umwandeln'],['link','Video verlinken'],['star','Pro erhaltenem Stern'],['bonus1','Challenge: 1. Platz'],['bonus2','Challenge: 2. Platz'],['bonus3','Challenge: 3. Platz']]){
    const i=document.createElement('input');i.type='number';i.min=0;i.max=1000;i.value=data.config[k];i.style.width='90px';
    i.onchange=()=>{const v=Math.round(+i.value);if(v>=0&&v<=1000)set('config',k,v);else say('Bitte 0 bis 1000.')};row(label,i)}
  head('Videos');
  if(!data.videos.length)box.append('Noch keine Videos.');
  const reported=data.videos.filter(v=>v.reports>0).length;
  if(reported){const p=document.createElement('p');p.textContent='⚑ '+reported+(reported===1?' Video wurde':' Videos wurden')+' gemeldet. Gemeldete stehen oben.';p.style.cssText='color:#ff4d7a;font-weight:600';box.append(p)}
  for(const v of data.videos){row(v.title+' (von '+v.nickname+')'+(v.hidden?' – ausgeblendet':'')+(v.reports?' – ⚑ '+v.reports+(v.reports===1?' Meldung':' Meldungen'):''),button(v.hidden?'Einblenden':'Ausblenden',()=>set('video',v.id,v.hidden?0:1)));
    const a=document.createElement('a');a.textContent=v.url;if(v.url.startsWith('https://')){a.href=v.url;a.target='_blank';a.rel='noopener noreferrer'}a.style.overflowWrap='anywhere';box.append(a);
    if(v.reports)box.append(document.createElement('br'),button('Meldungen verwerfen',()=>set('reports',v.id,0)))}
  head('Mitglieder');
  if(!data.users.length)box.append('Noch keine Mitglieder.');
  for(const u of data.users)row(u.nickname+' – '+u.points+' Punkte'+(u.banned?' – gesperrt':''),button(u.banned?'Entsperren':'Sperren',()=>set('user',u.nickname,u.banned?0:1)));
}
function watch(){
  if(channel)return;
  channel=db.channel('toonfilm-online');
  channel.on('presence',{event:'sync'},()=>{
    const list=Object.values(channel.presenceState()).map(a=>a[a.length-1]);
    $('all').textContent=list.length;
    $('studio').textContent=list.filter(u=>u.page==='studio').length;
    $('ki').textContent=list.filter(u=>u.page==='ki').length;
    $('busy').textContent=list.filter(u=>u.busy).length;
  }).subscribe();
}
function show(on){$('login').hidden=on;$('panel').hidden=!on}
if(!db){say('Keine Verbindung zur Datenbank. Bitte Seite neu laden.');$('login').hidden=true}
else{
  $('login').onsubmit=async e=>{e.preventDefault();say('Anmelden …');
    const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('pass').value});
    if(!error)sessionStorage.setItem('tf-weak',weak($('pass').value)?'1':'0');
    $('pass').value='';
    if(error)return say('Anmeldung fehlgeschlagen. Bitte E-Mail und Passwort prüfen.');
    panel()};
  $('logout').onclick=async()=>{await db.auth.signOut();if(channel){db.removeChannel(channel);channel=null}show(false);say('Abgemeldet.')};
  $('pwform').onsubmit=async e=>{e.preventDefault();const out=t=>$('pwstatus').textContent=t;
    const a=$('pw1').value;
    if(a!==$('pw2').value)return out('Die beiden Eingaben sind verschieden.');
    if(weak(a))return out('Bitte mindestens 10 Zeichen und nicht nur ein Zeichen wiederholt.');
    out('Wird gespeichert …');
    const {error}=await db.auth.updateUser({password:a});
    if(error)return out('Nicht gespeichert: '+error.message+' (Eventuell abmelden und neu anmelden.)');
    $('pw1').value=$('pw2').value='';sessionStorage.setItem('tf-weak','0');gate();out('Neues Passwort gespeichert.')};
  panel();
}
