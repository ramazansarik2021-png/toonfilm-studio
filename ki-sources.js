// Vom Admin bereitgestellte KI-Dateien und Quellen-Links (nur KI-Anime-Seite)
(()=>{
const db=window.tfClient;
if(!db)return; // ohne Verbindung bleiben die festen Links stehen
const loading=new Set();
let shown=null;
function links(rows){
  const key=JSON.stringify(rows.map(r=>[r.title,r.url]));
  if(key===shown)return;shown=key;
  $('sources').textContent='';
  for(const r of rows){
    const a=document.createElement('a');a.textContent=r.title+' herunterladen';a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';
    a.style.cssText='display:block;margin:6px 0';$('sources').append(a);
  }
}
async function fetchFile(row){
  const style=row.style;
  if(loading.has(style))return;loading.add(style);
  const note=t=>{if($('style').value===style&&!models[style]&&!busy)$('modelStatus').textContent=t};
  note('Bereitgestellte KI-Datei für '+style+' wird geladen …');
  const {data,error}=await db.storage.from('toonfilm-models').download(row.path);
  loading.delete(style);
  if(error)return note('Die bereitgestellte KI-Datei konnte nicht geladen werden.');
  if(models[style])return; // der Nutzer hat inzwischen eine eigene gewählt
  const file=new File([data],row.title+'.onnx');file.server=row.path;
  models[style]=file;
  if($('style').value===style&&!busy)use();
}
async function load(){
  const {data,error}=await db.from('toonfilm_ai_files').select('title,style,url,path').eq('active',true).order('created_at',{ascending:false});
  if(error||!data)return;
  // der Hauptschalter gilt auch für den angemeldeten Admin
  const {data:flag}=await db.from('toonfilm_flags').select('enabled').eq('key','ki_models').maybeSingle();
  const rows=flag&&!flag.enabled?[]:data;
  links(rows.filter(r=>r.url&&r.url.startsWith('https://')).reverse());
  if(busy)return;
  // abgeschaltete Dateien wieder entfernen
  for(const style in models){const m=models[style];
    if(m&&m.server&&!rows.some(r=>r.path===m.server)){delete models[style];if($('style').value===style){reset();use()}}}
  const done=new Set();
  for(const r of rows){if(!r.path||done.has(r.style))continue;done.add(r.style);
    if(!models[r.style]||(models[r.style].server&&models[r.style].server!==r.path)){delete models[r.style];fetchFile(r)}}
}
load();setInterval(load,30000);
})();
