const audio = document.getElementById('audio');
const picker = document.getElementById('filePicker');
const listEl = document.getElementById('trackList');
const empty = document.getElementById('emptyState');
const titleEl = document.getElementById('trackTitle');
const artistEl = document.getElementById('trackArtist');
const playBtn = document.getElementById('playBtn');
const seek = document.getElementById('seek');
const favoriteBtn = document.getElementById('favoriteBtn');
const toastEl = document.getElementById('toast');

let tracks = [];
let current = -1;
let showFavorites = false;
let shuffle = false;
let repeat = false;
let toastTimer;

const favorites = new Set(JSON.parse(localStorage.getItem('musicxs-favorites') || '[]'));
const fmt = n => { if (!Number.isFinite(n)) return '0:00'; const m=Math.floor(n/60), s=Math.floor(n%60); return `${m}:${String(s).padStart(2,'0')}`; };
function toast(msg){toastEl.textContent=msg;toastEl.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2200);}
function saveFav(){localStorage.setItem('musicxs-favorites',JSON.stringify([...favorites]));}
function keyFor(t){return `${t.name}|${t.size}`;}
function displayName(file){return file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim() || file.name;}
function render(){
  const visible=tracks.map((t,i)=>({...t,index:i})).filter(t=>!showFavorites||favorites.has(keyFor(t)));
  listEl.innerHTML='';
  empty.style.display=visible.length?'none':'block';
  if(!tracks.length){empty.querySelector('h3').textContent='Aún no hay canciones';empty.querySelector('p').textContent='Importa archivos de audio desde la app Archivos de tu iPhone para empezar.';}
  else if(!visible.length){empty.querySelector('h3').textContent='Todavía no hay favoritos';empty.querySelector('p').textContent='Toca el corazón de una canción para guardarla aquí.';}
  document.getElementById('songCount').textContent=`${tracks.length} ${tracks.length===1?'canción':'canciones'}`;
  visible.forEach(t=>{
    const li=document.createElement('li');li.className='track-row'+(t.index===current?' current':'');
    const cover=document.createElement('div');cover.className='mini-cover';cover.textContent='♫';
    const meta=document.createElement('div');meta.className='row-meta';
    const strong=document.createElement('strong');strong.textContent=t.title;
    const small=document.createElement('small');small.textContent='Archivo local · '+(t.file.type||'audio');
    meta.append(strong,small);
    const play=document.createElement('button');play.className='row-play';play.textContent=t.index===current&&!audio.paused?'Ⅱ':'▶';play.setAttribute('aria-label','Reproducir '+t.title);play.onclick=()=>selectTrack(t.index,true);
    const remove=document.createElement('button');remove.className='row-remove';remove.textContent='×';remove.setAttribute('aria-label','Quitar '+t.title);remove.onclick=()=>removeTrack(t.index);
    li.append(cover,meta,play,remove);listEl.append(li);
  });
  favoriteBtn.textContent=current>=0&&favorites.has(keyFor(tracks[current]))?'♥':'♡';
  favoriteBtn.classList.toggle('liked',current>=0&&favorites.has(keyFor(tracks[current])));
}
function selectTrack(index,autoplay){
  if(index<0||index>=tracks.length)return;
  current=index;audio.src=tracks[index].url;titleEl.textContent=tracks[index].title;artistEl.textContent='Tu biblioteca · Archivo local';
  audio.load();render();
  if(autoplay) audio.play().then(updatePlayButton).catch(()=>{updatePlayButton();toast('Toca reproducir para iniciar el audio.');});
}
function updatePlayButton(){playBtn.textContent=audio.paused?'▶':'Ⅱ';playBtn.setAttribute('aria-label',audio.paused?'Reproducir':'Pausar');render();}
function next(){
  if(!tracks.length)return;
  let idx=shuffle?Math.floor(Math.random()*tracks.length):(current+1)%tracks.length;
  selectTrack(idx,true);
}
function prev(){if(!tracks.length)return;if(audio.currentTime>3){audio.currentTime=0;return;}selectTrack((current-1+tracks.length)%tracks.length,true);}
function removeTrack(index){
  const wasCurrent=index===current;URL.revokeObjectURL(tracks[index].url);tracks.splice(index,1);
  if(!tracks.length){current=-1;audio.pause();audio.removeAttribute('src');titleEl.textContent='Elige una canción';artistEl.textContent='Tu biblioteca te espera';}
  else if(wasCurrent){current=-1;selectTrack(Math.min(index,tracks.length-1),false);}
  else if(index<current)current--;
  render();toast('Canción retirada de la lista.');
}
function importFiles(files){
  const audioFiles=[...files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|aac|wav|flac|ogg)$/i.test(f.name));
  if(!audioFiles.length){toast('No se encontraron archivos de audio.');return;}
  for(const file of audioFiles){
    const url=URL.createObjectURL(file);
    tracks.push({file,url,name:file.name,size:file.size,title:displayName(file)});
  }
  render();toast(`${audioFiles.length} canción(es) añadida(s).`);
  if(current===-1&&tracks.length)selectTrack(0,false);
  picker.value='';
}
function openPicker(){picker.click();}
document.getElementById('importButton').onclick=openPicker;
document.getElementById('importTop').onclick=openPicker;
document.getElementById('emptyImport').onclick=openPicker;
picker.addEventListener('change',e=>importFiles(e.target.files));
playBtn.onclick=()=>{if(current<0){if(tracks.length)selectTrack(0,true);else openPicker();return;}if(audio.paused)audio.play().catch(()=>toast('No se pudo iniciar la canción.'));else audio.pause();};
document.getElementById('nextBtn').onclick=next;
document.getElementById('prevBtn').onclick=prev;
document.getElementById('shuffleBtn').onclick=e=>{shuffle=!shuffle;e.currentTarget.classList.toggle('active',shuffle);toast(shuffle?'Aleatorio activado':'Aleatorio desactivado');};
document.getElementById('repeatBtn').onclick=e=>{repeat=!repeat;audio.loop=repeat;e.currentTarget.classList.toggle('active',repeat);toast(repeat?'Repetición activada':'Repetición desactivada');};
favoriteBtn.onclick=()=>{if(current<0)return toast('Primero elige una canción.');const k=keyFor(tracks[current]);favorites.has(k)?favorites.delete(k):favorites.add(k);saveFav();render();toast(favorites.has(k)?'Añadida a favoritos':'Quitada de favoritos');};
document.getElementById('allFilter').onclick=()=>{showFavorites=false;document.getElementById('allFilter').classList.add('active');document.getElementById('favFilter').classList.remove('active');render();};
document.getElementById('favFilter').onclick=()=>{showFavorites=true;document.getElementById('favFilter').classList.add('active');document.getElementById('allFilter').classList.remove('active');render();};
audio.addEventListener('play',updatePlayButton);audio.addEventListener('pause',updatePlayButton);
audio.addEventListener('loadedmetadata',()=>{document.getElementById('duration').textContent=fmt(audio.duration);});
audio.addEventListener('timeupdate',()=>{if(Number.isFinite(audio.duration)&&audio.duration>0){seek.value=Math.round(audio.currentTime/audio.duration*1000);document.getElementById('currentTime').textContent=fmt(audio.currentTime);}});
audio.addEventListener('ended',()=>{if(!repeat)next();});
seek.addEventListener('input',()=>{if(Number.isFinite(audio.duration))audio.currentTime=(Number(seek.value)/1000)*audio.duration;});
document.getElementById('volume').addEventListener('input',e=>audio.volume=Number(e.target.value));
audio.volume=.85;
if('mediaSession' in navigator){
  audio.addEventListener('play',()=>{navigator.mediaSession.playbackState='playing';});
  audio.addEventListener('pause',()=>{navigator.mediaSession.playbackState='paused';});
  navigator.mediaSession.setActionHandler('play',()=>audio.play());
  navigator.mediaSession.setActionHandler('pause',()=>audio.pause());
  navigator.mediaSession.setActionHandler('previoustrack',prev);
  navigator.mediaSession.setActionHandler('nexttrack',next);
}
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
render();
