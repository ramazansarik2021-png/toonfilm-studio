const db=window.tfClient,$=id=>document.getElementById(id),say=t=>$('status').textContent=t;
const NAMES=['Original','Comic','Anime','Bleistift','Ölgemälde','Pop-Art','Noir','Neon','Pixel-Art','Aquarell','Manga','VHS','Skizze','Zeichentrick','Cyberpunk','Comic-Mix','Gangster-Poster','Bausteine','Anime-Kinofilm','3D-Märchen','Cinematic','Gruselcomic','Porträt-Skizze'];
// [Schlüssel, Beschriftung]. "maintenance" ist umgekehrt: Haken = Seite gesperrt.
const SWITCHES=[['Seite',[['maintenance','Wartungsmodus (Haken = Seite gesperrt)']]],
['Funktionen',[['export','Film umwandeln'],['save','Speichern'],['preview','Stil-Vorschau'],['favorites','Favoriten'],['trim','Ausschnitt wählen'],['ki_page','KI-Anime-Seite'],['ki_photo','KI: Fotos'],['ki_video','KI: Videos']]],
['Filter',NAMES.slice(1).map(n=>['filter:'+n,n])]];
let channel=null;
const weak=p=>p.length<10||/^(.)\1*$/.test(p);
function gate(){const must=sessionStorage.getItem('tf-weak')==='1';$('rest').hidden=must;$('pwhint').hidden=!must}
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
    const h=document.createElement('h2');h.textContent=title;$('switches').append(h);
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
      row.append(label,box);$('switches').append(row);
    }
  }
  gate();show(true);say('Angemeldet als '+session.user.email);watch();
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
