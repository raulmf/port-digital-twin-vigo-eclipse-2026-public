const $=id=>document.getElementById(id);
const chapters=[[1,'El gemelo digital',2],[6,'Operaciones portuarias',11],[13,'Datos y predicción',15],[16,'Agentes e IA',16],[25,'Eclipse en Vigo',27]];
const titles=['El gemelo digital portuario','El puerto conectado','¿Qué es un gemelo digital?','Fuentes de datos y servicios GIS','Niveles de madurez','Visor de actuaciones','El puerto en 3D','Planificación urbana','Grúas y terminales','El puerto en tiempo real','Tráfico marítimo en 3D','Container 42','Meteorología y mareas','Cartografía náutica','Predicción de acumulación de sedimento','Gemelo digital autónomo','Agentes y mapas con MCP','Consulta del mapa','Detección de vehículos con SAM 3','Asistentes de IA','Sostenibilidad ambiental','Análisis del territorio','Indicadores ambientales','Newham en el mapa','El Sol sobre Vigo','Vista panorámica','Visibilidad desde la calle','El eclipse entre edificios','El eclipse sobre la ría','Gracias por acompañarnos'];
const media={3:[1],6:[2],7:[3],8:[4],9:[5],11:[6],12:[7],13:[8],14:[9],15:[10,11],17:[12],18:[12],19:[13],20:[14],21:[15],22:[16],23:[17],26:[18],27:[18],28:[19],29:[20]};
const eclipse='./eclipse.html',newham='https://experience.arcgis.com/experience/8b200c3e35214f088d4c0ac6a8b1cc7c/page/London-Borough-of-Newham';
const film=$('film'),viewer=$('viewer'),slide=$('slide'),tools=$('tools'),box=$('indexBox'),map=$('mapBox');
let n=0,x=0,y=0;
const pad=i=>String(i).padStart(2,'0');
function tile(start,name,img,num){return '<a href="#'+start+'"><img alt="" src="slides/t'+img+'.jpg"><i>'+pad(num)+'</i>'+name+'</a>'}
$('cards').innerHTML=chapters.map(([a,b,c],i)=>tile(a,b,c,i+1)).join('');
$('grid').innerHTML=titles.map((s,i)=>tile(i+1,s+(media[i+1]?' ▷':''),i+1,i+1)).join('');
$('grid').onclick=e=>{if(e.target.closest('a'))box.close()};
function catalog(){film.pause();box.showModal()}
function liveMap(){film.pause();$('external').href=eclipse;map.querySelector('iframe').src=eclipse;map.showModal()}
map.onclose=()=>map.querySelector('iframe').removeAttribute('src');
document.querySelector('.more').onclick=e=>{e.preventDefault();liveMap()};
function go(i){if(i>0&&i<=30)location.hash=i}
function stop(){film.pause();film.removeAttribute('src');film.load();film.hidden=true;slide.hidden=false}
function action(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;tools.append(b)}
function playback(id){
 slide.hidden=true;film.hidden=false;film.src='media/s'+n+'-'+id+'.mp4';film.play().catch(()=>{});
 tools.replaceChildren();action('Ver diapositiva',render);
 if(n>=25)action('Explorar en 3D ↗',liveMap)
}
function render(){
 stop();n=Number(location.hash.slice(1));if(!Number.isInteger(n)||n<1||n>30)n=0;
 $('home').hidden=!!n;viewer.hidden=!n;window.scrollTo(0,0);
 if(!n)return;
 slide.src='slides/'+n+'.jpg';slide.alt=titles[n-1];$('topic').textContent=slide.alt;
 $('chapter').textContent=chapters.filter(c=>c[0]<=n).pop()[1];
 $('count').textContent=pad(n)+' / 30';$('seek').value=n;$('prev').disabled=n===1;$('next').disabled=n===30;
 tools.replaceChildren();
 (media[n]||[]).forEach(id=>action('▶ '+(n===15?(id===10?'Batimetría':'Indicadores'):'Reproducir vídeo'),()=>playback(id)));
 if(n>=25&&n<30)action('Explorar en 3D ↗',liveMap);
 if(n===24)action('Abrir mapa de Newham ↗',()=>window.open(newham,'_blank','noopener'));
 if(n===30)action('Volver a la portada',()=>location.hash='');
}
$('prev').onclick=()=>go(n-1);$('next').onclick=()=>go(n+1);$('seek').oninput=e=>go(+e.target.value);
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
document.addEventListener('keydown',e=>{
 if(box.open||map.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'&&!film.hidden)return render();
 if(e.key.toLowerCase()==='i')return catalog();
 if(!n||e.target===film||e.target===$('seek'))return;
 if(e.key==='ArrowRight'||e.key==='PageDown')go(n+1);
 if(e.key==='ArrowLeft'||e.key==='PageUp')go(n-1);
 if(e.key==='Home')go(1);if(e.key==='End')go(30);
 if(e.key.toLowerCase()==='f')$('full').click();
});
slide.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY};
slide.ontouchend=e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y))go(n-Math.sign(dx))};
window.onhashchange=render;render();

