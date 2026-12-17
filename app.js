import {loadPhotos,photoAvailable,photoPaintAvailable,photoURL,blueReferenceCount,garageAvailable} from './photo-config.js?v=0.9.9';
import {createStudio,sampleVehicle,fitCamera} from './premium.js?v=0.5.0';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=id=>document.getElementById(id);
const defaults={photoBackground:'garage',paint:'#315c91',finish:'metal',realism:100,clearcoatPhoto:80,wheel:'#b8bbc0',rim:'5',ride:0,tyre:0.12,glass:0.25,trim:'#222222',lamp:'#e8f4ff',spoiler:false,scene:'architecture',interior:'#263b60',material:'tissu'};
let s={...defaults}, comparing=false, night=false;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.1,100);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
$('stage').prepend(renderer.domElement);
const pmrem=new T.PMREMGenerator(renderer), env=new RoomEnvironment();scene.environment=pmrem.fromScene(env,.04).texture;env.dispose();pmrem.dispose();
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,.8,0);controls.minDistance=2;controls.maxDistance=12;controls.maxPolarAngle=Math.PI/2-.06;camera.position.set(6.5,2.4,4.8);
scene.add(new T.HemisphereLight(0xffffff,0x555566,2));const key=new T.DirectionalLight(0xffffff,3);key.position.set(3,7,5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00015;key.shadow.normalBias=.018;key.shadow.radius=4;Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:20});scene.add(key);
const groundMat=new T.MeshStandardMaterial({color:0xc9c9c9,roughness:.92,envMapIntensity:.22});const ground=new T.Mesh(new T.PlaneGeometry(1000,1000),groundMat);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const studio=createStudio(T,scene,renderer,key,ground,groundMat);
const mat=(color,metalness=0,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});const paint=new T.MeshPhysicalMaterial({color:s.paint,metalness:.65,roughness:.24,clearcoat:1,clearcoatRoughness:.12}),rubber=mat(0x171719,0,.82),trim=mat(s.trim),glass=new T.MeshPhysicalMaterial({color:0x738a99,metalness:.2,roughness:.1,transparent:true,opacity:.75,depthWrite:false}),rim=mat(s.wheel,.8,.25),lamp=mat(s.lamp,.25,.15),tail=mat(0x960b19,.2,.2),seat=mat(s.interior),chrome=mat(0xc3c5c6,.85,.2);
const car=new T.Group(), body=new T.Group(), wheels=[];scene.add(car);car.add(body);
function mesh(geo,m,parent,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function box(w,h,d,m,parent,x,y,z){return mesh(new T.BoxGeometry(w,h,d),m,parent,x,y,z)}
// Original parametric hatchback shell: stations along X, with rounded transverse profiles.
function shell(stations,m,parent){const verts=[],idx=[],N=24;for(const [x,bottom,top,width] of stations){for(let j=0;j<N;j++){const a=j/N*2*Math.PI;const cy=Math.cos(a),sz=Math.sin(a);verts.push(x,(bottom+top)/2+(top-bottom)/2*Math.sign(cy)*Math.pow(Math.abs(cy),.68),width*Math.sign(sz)*Math.pow(Math.abs(sz),.7));}}for(let i=0;i<stations.length-1;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N,c=b+N,d=a+N;idx.push(a,b,d,b,c,d)}for(let j=1;j<N-1;j++){idx.push(0,j+1,j);let k=(stations.length-1)*N;idx.push(k,k+j,k+j+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();return mesh(g,m,parent)}
shell([[-2,.48,.92,.66],[-1.85,.34,1.05,.82],[-1.35,.34,1.11,.88],[0,.34,1.10,.88],[1.35,.34,.95,.84],[1.8,.42,.8,.75],[1.96,.5,.68,.59]],paint,body);
shell([[-1.65,.91,1.12,.64],[-1.28,.92,1.59,.70],[-.65,.95,1.77,.68],[.35,.95,1.72,.66],[1.05,.92,1.12,.72]],glass,body);
shell([[-1.33,1.55,1.61,.64],[-.68,1.72,1.79,.65],[.28,1.68,1.75,.63],[.42,1.60,1.66,.61]],paint,body);
for(const z of [-.68,.68]){box(.10,.59,.07,paint,body,-.36,1.28,z);box(.22,.055,.055,trim,body,.1,1.0,z*1.27);box(.27,.13,.24,paint,body,.74,1.14,z*1.35);box(.19,.08,.23,trim,body,.75,1.07,z*1.35);const h=mesh(new T.SphereGeometry(1,24,16),lamp,body,1.75,.82,z);h.scale.set(.23,.12,.17);const t=mesh(new T.SphereGeometry(1,24,16),tail,body,-1.87,.88,z);t.scale.set(.12,.17,.13)}
box(.11,.18,1.14,trim,body,1.92,.55,0);box(.12,.09,.7,trim,body,-1.94,.52,0);box(.025,.11,.44,chrome,body,-2,.68,0);box(.025,.11,.44,chrome,body,1.97,.65,0);
const wing=new T.Group();body.add(wing);box(.34,.055,1.45,paint,wing,-1.39,1.56,0);for(const z of [-.45,.45])box(.13,.15,.07,trim,wing,-1.37,1.47,z);
for(const z of [-.35,.35]){box(.45,.12,.45,seat,body,.05,1.02,z);let back=box(.12,.48,.43,seat,body,-.19,1.22,z);back.rotation.z=-.16;box(.13,.16,.25,seat,body,-.23,1.51,z);box(.4,.13,.45,seat,body,-.95,1.03,z)}
box(.23,.2,1.22,trim,body,.69,1.11,0);let steering=mesh(new T.TorusGeometry(.14,.025,12,32),trim,body,.49,1.23,.35);steering.rotation.y=Math.PI/2;
function cylinder(radius,depth,m,parent){const o=mesh(new T.CylinderGeometry(radius,radius,depth,48),m,parent);o.rotation.x=Math.PI/2;return o}
for(const x of [-1.22,1.17])for(const z of [-.83,.83]){const w=new T.Group();w.position.set(x,.35,z);car.add(w);const tyre=mesh(new T.TorusGeometry(.255,.10,18,48),rubber,w);const disc=cylinder(.235,.15,trim,w);const face=new T.Group();face.position.z=Math.sign(z)*.095;w.add(face);const ring=mesh(new T.TorusGeometry(.218,.02,12,48),rim,face);const hub=cylinder(.065,.04,rim,face);const spokes=new T.Group();face.add(spokes);wheels.push({w,tyre,spokes,disc,ring,hub});}
let lastRimCount;function rebuildSpokes(count){if(count===lastRimCount)return;lastRimCount=count;for(const {spokes} of wheels){for(const child of [...spokes.children]){child.geometry.dispose();spokes.remove(child)}for(let i=0;i<count;i++){const a=i*Math.PI*2/count;const o=box(.055,.185,.035,rim,spokes,Math.sin(a)*.12,Math.cos(a)*.12,0);o.rotation.z=-a}}}
const groups=[
['Couleurs extérieures',[['paint','Couleur carrosserie','color',['#315c91','#efefef','#202124','#ad2434','#315d46','#a8a9ae','#c9a15b']],['finish','Finition','select',[['metal','Métallisée'],['gloss','Brillante'],['matte','Mate'],['satin','Satinée']]],['realism','Réalisme de la peinture','range',[0,100,5]],['clearcoatPhoto','Profondeur du vernis','range',[0,100,5]]]],
['Jantes et pneumatiques',[['wheel','Couleur jantes','color',['#b8bbc0','#202124','#967748','#eee9db']],['rim','Style de jantes','select',[['5','5 branches'],['8','8 branches'],['12','Multibranches']]],['tyre','Épaisseur du pneu','range',[.07,.15,.01]],['ride','Hauteur de caisse','range',[-.10,.10,.01]]]],
['Couleurs et matières intérieures',[['interior','Sellerie','color',['#263b60','#a77955','#202124','#d8c9b3','#9b3335']],['material','Matière (simulation)','select',[['cuir','Cuir'],['tissu','Tissu'],['alcantara','Alcantara']]]]],
['Extérieur',[['trim','Garnitures','color',['#222222','#888888','#d9d9d9']],['spoiler','Becquet','check']]],
['Éclairage et vitrage',[['lamp','Teinte optiques','color',['#e8f4ff','#fff1b0','#bcd9ff']],['glass','Opacité vitrage','range',[.05,.85,.05]]]],
['Environnement',[['scene','Décor studio','select',[['architecture','Cour architecturale'],['studio','Studio clair'],['dark','Studio sombre'],['warm','Studio chaud']]]]]
];
const packs={Origine:{...defaults},Sport:{paint:'#ad2434',rim:'8',ride:-.07,spoiler:true,interior:'#202124'},Luxe:{paint:'#315d46',rim:'12',wheel:'#c3c0b9',interior:'#a77955',material:'cuir'},'Black Edition':{paint:'#202124',wheel:'#202124',glass:.75,interior:'#202124'},'OEM+':{rim:'8',ride:-.04,wheel:'#b8bbc0'}};
function apply(){const v=s;paint.color.set(v.paint);paint.roughness={metal:.24,gloss:.16,matte:.83,satin:.46}[v.finish];paint.metalness=v.finish==='metal'?.65:.12;paint.clearcoat=v.finish==='matte'?0:1;rim.color.set(v.wheel);trim.color.set(v.trim);glass.opacity=1-v.glass;seat.color.set(v.interior);seat.roughness=v.material==='cuir'?.42:.95;lamp.color.set(v.lamp);lamp.emissive.set(night?v.lamp:0x000000);lamp.emissiveIntensity=night?1.8:0;tail.emissive.set(night?0x960b19:0);tail.emissiveIntensity=night?.8:0;wing.visible=v.spoiler;body.position.y=v.ride;for(const {w,tyre} of wheels){tyre.scale.setScalar((.255+v.tyre)/.355);w.position.y=.255+v.tyre}rebuildSpokes(Number(v.rim));studio.setScene(v.scene,night);}
function set(k,v){if(s[k]===v)return;previous={...s};s[k]=v;if(k==='scene'||k==='photoBackground')galleryDirty=true;comparing=false;$('compare').setAttribute('aria-pressed','false');apply();sync()}
const controlsByKey={};const root=$('options');
function addGroup(name){let d=document.createElement('details');let h=document.createElement('summary');h.textContent=name;d.append(h);root.append(d);return d}
for(const [name,fields] of groups){const d=addGroup(name);d.open=name==='Couleurs extérieures';for(const [k,label,type,values] of fields){const field=document.createElement('div');field.className='field';const title=document.createElement('div');title.textContent=label;field.append(title);d.append(field);if(type==='color'){const row=document.createElement('div');row.className='options';field.append(row);const buttons=values.map(c=>{let b=document.createElement('button');b.className='swatch';b.style.backgroundColor=c;b.title=c;b.setAttribute('aria-label',label+' '+c);b.onclick=()=>set(k,c);row.append(b);return [c,b]});const input=document.createElement('input');input.type='color';input.setAttribute('aria-label',label+' personnalisée');input.oninput=()=>set(k,input.value);row.append(input);const readout=document.createElement('span');readout.className='color-readout';field.append(readout);const names={'#315c91':'Bleu acier','#efefef':'Blanc minéral','#202124':'Noir graphite','#ad2434':'Rouge rubis','#315d46':'Vert forêt','#a8a9ae':'Gris argent','#c9a15b':'Champagne'};controlsByKey[k]=()=>{input.value=s[k];readout.textContent=(names[s[k]]||'Teinte personnalisée')+' · '+s[k].toUpperCase();buttons.forEach(([c,b])=>{b.title=names[c]||c;b.setAttribute('aria-pressed',String(c===s[k]))})};}else{const input=document.createElement(type==='select'?'select':'input');input.setAttribute('aria-label',label);if(type==='select'){for(const [v,t] of values){const o=document.createElement('option');o.value=v;o.textContent=t;input.append(o)}}else{input.type=type==='check'?'checkbox':'range';if(type==='range'){[input.min,input.max,input.step]=values}}input.oninput=()=>set(k,type==='range'?Number(input.value):type==='check'?input.checked:input.value);field.append(input);controlsByKey[k]=()=>{if(type==='check')input.checked=s[k];else input.value=s[k]}}}}
const p=addGroup('Packs');const pr=document.createElement('div');pr.className='options';p.append(pr);for(const [name,v] of Object.entries(packs)){let b=document.createElement('button');b.textContent=name;b.onclick=()=>{s={...defaults,...v};comparing=false;$('compare').setAttribute('aria-pressed','false');apply();sync()};pr.append(b)}
for(const name of ['Sièges','Performances','Technologies et confort','Accessoires']){const d=addGroup(name);const t=document.createElement('p');t.className='muted';t.textContent='Prévu pour une prochaine version, après intégration du modèle détaillé.';d.append(t)}
function sync(){Object.values(controlsByKey).forEach(fn=>fn())}
$('search').oninput=e=>{const q=e.target.value.toLowerCase();for(const d of root.children){d.hidden=d.dataset.available==='false'||!d.textContent.toLowerCase().includes(q);if(q&&!d.hidden)d.open=true}}
const views={front:[6,1.8,0],side:[0,1.8,6],rear:[-6,1.8,0],three:[6.5,2.4,4.8],top:[0,7,.01]};$('views').onclick=e=>{const v=views[e.target.dataset.view];if(v){camera.position.set(...v);controls.target.set(0,.8,0);controls.update()}};
$('compare').onclick=()=>{comparing=!comparing;$('compare').setAttribute('aria-pressed',String(comparing));apply()};
$('night').onclick=()=>{night=!night;$('night').setAttribute('aria-pressed',String(night));apply()};
$('reset').onclick=()=>{s={...defaults};comparing=false;night=false;$('compare').setAttribute('aria-pressed','false');$('night').setAttribute('aria-pressed','false');apply();sync()};
$('save').onclick=()=>{try{localStorage.setItem('superspec-v1',JSON.stringify(s));$('savedInfo').textContent='Configuration sauvegardée sur cet appareil.';$('load').disabled=false;$('modal').showModal()}catch{alert('Sauvegarde locale indisponible.')}};
$('garage').onclick=()=>{let saved=null;try{saved=localStorage.getItem('superspec-v1')}catch{}$('savedInfo').textContent=saved?'Une configuration est disponible.':'Aucune configuration sauvegardée.';$('load').disabled=!saved;$('modal').showModal()};
$('load').onclick=()=>{try{s={...defaults,...JSON.parse(localStorage.getItem('superspec-v1'))};comparing=false;$('compare').setAttribute('aria-pressed','false');apply();sync();$('modal').close()}catch{alert('Configuration invalide.')}};$('close').onclick=()=>$('modal').close();
$('photo').onclick=()=>{renderer.render(scene,camera);const a=document.createElement('a');a.href=renderer.domElement.toDataURL('image/png');a.download='superspec.png';a.click()};
$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if($('stage').requestFullscreen)$('stage').requestFullscreen().catch(()=>alert('Plein écran indisponible.'))};
function resize(){const {clientWidth:w,clientHeight:h}=$('stage');renderer.setSize(w,h,false);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix()}new ResizeObserver(resize).observe($('stage'));resize();apply();sync();$('status').remove();
let real=null, mapped=[], original=new Map();
const path='./assets/models/peugeot/206/peugeot_206.glb';
const panel=document.createElement('div');panel.className='notice';panel.style.marginTop='12px';
const picker=document.createElement('input');picker.type='file';picker.accept='.glb';picker.setAttribute('aria-label','Importer la Peugeot 206');picker.style.maxWidth='100%';
const info=document.createElement('p');panel.append('Importer le fichier Peugeot 206 GLB : ',picker,info);document.querySelector('.left').append(panel);
function applyReal(){if(!real)return;for(const {m,kind} of mapped){const o=original.get(m);m.color.copy(o.color);m.roughness=o.roughness;m.metalness=o.metalness;if(kind==='paint'){m.color.set(s.paint);m.roughness={metal:.24,gloss:.16,matte:.83,satin:.46}[s.finish];m.metalness=s.finish==='metal'?.65:.12;}if(kind==='wheel')m.color.set(s.wheel);if(kind==='seat'){m.color.set(s.interior);m.roughness=s.material==='cuir'?.42:.95;}}}
const applyDemo=apply;apply=function(){applyDemo();applyReal()};
async function loadReal(url){try{info.textContent='Chargement…';const gltf=await new GLTFLoader().loadAsync(url);const model=gltf.scene;const holder=new T.Group();holder.add(model);const initial=new T.Box3().setFromObject(holder).getSize(new T.Vector3());if(initial.z>initial.x)model.rotation.y+=Math.PI/2;holder.updateMatrixWorld(true);const b=new T.Box3().setFromObject(holder),size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());const scale=3.95/Math.max(size.x,size.z);if(!Number.isFinite(scale))throw Error('Modèle vide');holder.scale.setScalar(scale);holder.position.set(-c.x*scale,-b.min.y*scale,-c.z*scale);
const next=[], originals=new Map();model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;for(const m of [].concat(o.material)){if(!m?.color||originals.has(m))continue;const n=m.name.toLowerCase();const kind=n.includes('remapelegybody1.001')?'paint':n.includes('frontcolor')?'wheel':n.includes('206_sedy')?'seat':null;if(kind){next.push({m,kind});originals.set(m,{color:m.color.clone(),roughness:m.roughness,metalness:m.metalness})}}});
if(real){scene.remove(real);const gs=new Set(),ms=new Set();real.traverse(o=>{if(o.isMesh){gs.add(o.geometry);[].concat(o.material).forEach(m=>ms.add(m))}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}
real=holder;mapped=next;original=originals;scene.add(real);car.visible=false;vehiclePoints=sampleVehicle(T,real);poseCache.clear();document.querySelector('.tag').textContent='Peugeot 206 · Alvier';document.querySelector('.panel h1').textContent='Peugeot 206';document.querySelector('.panel h1 + p').textContent='Modèle 3D Alvier — personnalisation expérimentale.';
const notice=document.querySelector('.panel .notice');notice.textContent='Modèle Alvier, CC BY 4.0. Correspondances de matériaux à valider visuellement. ';const credit=document.createElement('a');credit.href='https://sketchfab.com/3d-models/peugeot-206-dc25a117378545e7a804c8594aa86938';credit.textContent='Source';credit.target='_blank';credit.rel='noopener';notice.append(credit);
for(const d of document.querySelectorAll('#options details')){d.dataset.available=String(['Couleurs extérieures','Jantes et pneumatiques','Couleurs et matières intérieures','Environnement'].includes(d.querySelector('summary').textContent));d.hidden=d.dataset.available==='false';}
for(const label of ['Style de jantes','Épaisseur du pneu','Hauteur de caisse']){const el=document.querySelector('[aria-label="'+label+'"]');if(el)el.closest('.field').hidden=true;}
$('search').disabled=false;$('night').disabled=true;applyReal();info.textContent='Modèle chargé : '+mapped.length+' matériaux candidats.';if(url===path)panel.hidden=true;refreshGallery();updatePhotoControls();}catch(e){info.textContent='Impossible de charger le modèle. Le prototype reste disponible.';console.error(e)}}
picker.onchange=async()=>{const f=picker.files[0];if(!f)return;const u=URL.createObjectURL(f);try{await loadReal(u)}finally{URL.revokeObjectURL(u)}};
fetch(path,{method:'HEAD'}).then(r=>{if(r.ok)loadReal(path);else info.textContent='Importer le GLB pour tester le modèle avant publication.'}).catch(()=>{info.textContent='Importer le GLB pour tester le modèle.'});

const stage=$('stage'), gallery=$('views');
let previous={...s}, active='three', orbit=false, split=false, dirty=true, galleryDirty=true;
const poses={
three:['3/4 avant',[3.65,1.48,3.8],[0,.77,0],36],
wheel:['Jante avant',[1.62,.54,1.85],[1.16,.33,.72],43],
side:['Profil',[0,1.1,4.15],[0,.78,0],36],
rearThree:['3/4 arrière',[-3.65,1.48,3.8],[0,.77,0],36],
top:['Plongée',[-2.65,3.95,2.55],[0,.7,0],40],
front:['Face avant',[3.7,1.03,0],[0,.79,0],34],
rear:['Face arrière',[-3.7,1.03,0],[0,.79,0],34],
dash:['Tableau de bord',[-.37,1.14,0],[.91,.96,0],82],
seats:['Sièges',[.58,1.22,.32],[-.38,.83,0],90],
backseat:['Places arrière',[-.38,1.12,.15],[-1.05,.65,0],88]
};
const interior=new Set(['dash','seats','backseat']);
let vehiclePoints=sampleVehicle(T,car);const poseCache=new Map();
const photo=document.createElement('img');photo.className='fixed-photo';photo.alt='Vue sélectionnée de la voiture';stage.append(photo);
// The displayed photo is a real image: native context menu and a full-size viewer.
photo.tabIndex=0;
photo.setAttribute('role','button');
photo.setAttribute('aria-label','Agrandir la photographie personnalisée');
photo.title='Cliquer pour agrandir · clic droit pour copier ou enregistrer';
const viewer=$('photoViewer'), viewerImage=$('viewerImage'), viewerStatus=$('viewerStatus');
let viewerPNG=null;
function openPhotoViewer(){
 if(orbit||split||!photoAvailable(active))return;
 const url=photoURL(active,s,'image/png');
 if(!url)return;
 viewerPNG=url;viewerImage.src=url;
 viewerImage.alt='Peugeot 206 — '+poses[active][0]+' — '+(interior.has(active)?s.interior:s.paint);
 $('viewerDownload').href=url;
 $('viewerDownload').download='superspec-206-'+active+'-'+(interior.has(active)?s.interior:s.paint).replace('#','')+'.png';
 viewerStatus.textContent='Clic droit ou appui long sur la photo pour accéder aux options du navigateur.';
 if(!viewer.open)viewer.showModal();
}
photo.addEventListener('click',openPhotoViewer);
photo.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPhotoViewer();}});
$('viewerClose').onclick=()=>viewer.close();
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close();});
$('viewerCopy').onclick=async()=>{
 if(!viewerPNG)return;
 try{
  if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('Clipboard unavailable');
  const blobPromise=fetch(viewerPNG).then(r=>r.blob());
  await navigator.clipboard.write([new ClipboardItem({'image/png':blobPromise})]);
  viewerStatus.textContent='Image copiée.';
 }catch(e){viewerStatus.textContent='Copie automatique indisponible : utilisez le clic droit ou le bouton Enregistrer PNG.';}
};
viewer.addEventListener('close',()=>{viewerPNG=null;viewerImage.removeAttribute('src');$('viewerDownload').removeAttribute('href');});
const before=document.createElement('img');before.className='fixed-photo before-photo';before.alt='Configuration précédente';before.hidden=true;stage.append(before);
const divider=document.createElement('div');divider.className='split-divider';divider.hidden=true;divider.innerHTML='<span>↔</span>';stage.append(divider);
const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.value=50;slider.className='split-slider';slider.setAttribute('aria-label','Position du comparateur avant après');slider.hidden=true;stage.append(slider);
const labels=document.createElement('div');labels.className='split-labels';labels.innerHTML='<span>Sélection précédente</span><span>Sélection actuelle</span>';labels.hidden=true;stage.append(labels);
function moveSplit(){before.style.clipPath='inset(0 '+(100-slider.value)+'% 0 0)';divider.style.left=slider.value+'%'}slider.oninput=moveSplit;moveSplit();
const buttons={};gallery.replaceChildren();
for(const [id,p] of Object.entries(poses)){const b=document.createElement('button');b.type='button';b.title=p[0];b.setAttribute('aria-label',p[0]);const im=document.createElement('img');im.alt='';const label=document.createElement('span');label.textContent=p[0];b.append(im,label);b.onclick=()=>{const changed=active!==id||orbit;active=id;setOrbit(false);dirty=true;updateButtons();updatePhotoControls();if(changed){photo.classList.remove('view-enter');void photo.offsetWidth;photo.classList.add('view-enter');}};gallery.append(b);buttons[id]={b,im}}
function updateButtons(){for(const [id,{b}] of Object.entries(buttons)){b.setAttribute('aria-pressed',String(!orbit&&id===active));b.disabled=!photoAvailable(id)}}
function place(id){photo.style.objectFit=before.style.objectFit=id==='rear'?'contain':'';const [,p,t,f]=poses[id];camera.position.set(...p);camera.fov=f;camera.near=.025;camera.updateProjectionMatrix();controls.target.set(...t);camera.lookAt(controls.target);camera.updateMatrixWorld(true);if(!interior.has(id)&&id!=='wheel'){const key=id+':'+camera.aspect.toFixed(3);let cached=poseCache.get(key);if(!cached){fitCamera(T,camera,controls.target,vehiclePoints);cached=[camera.position.clone(),controls.target.clone()];poseCache.set(key,cached);}else{camera.position.copy(cached[0]);controls.target.copy(cached[1]);camera.lookAt(controls.target);camera.updateMatrixWorld(true);}}}
function capture(){if(!orbit&&photoAvailable(active))return photoURL(active,s);renderer.render(scene,camera);return renderer.domElement.toDataURL('image/webp',.94)}
function refreshGallery(){galleryDirty=true;dirty=true;updateButtons()}
function renderGallery(){for(const id of Object.keys(poses)){const {im,b}=buttons[id];const url=photoAvailable(id)?photoURL(id,{...defaults,photoBackground:s.photoBackground}):null;if(url)im.src=url;else im.removeAttribute('src');b.hidden=!url;}galleryDirty=false;updateButtons();}
const oldApply=apply;apply=function(){oldApply();dirty=true;};
function setSplit(v){split=v;photo.tabIndex=!v&&!orbit&&photoAvailable(active)?0:-1;before.hidden=!v;divider.hidden=!v;slider.hidden=!v;labels.hidden=!v;$('compare').setAttribute('aria-pressed',String(v));dirty=true;}
function setOrbit(v){orbit=v;if(v){setSplit(false);if(interior.has(active)||active==='wheel')active='three';place(active);controls.update()}controls.enabled=v;photo.hidden=v;renderer.domElement.style.visibility=v?'visible':'hidden';$('orbit').setAttribute('aria-pressed',String(v));$('viewHelp').textContent=v?'Glisser pour tourner · molette pour zoomer':'Choisissez une vue · les modifications s’appliquent en direct';dirty=true;updateButtons();updatePhotoControls()}
$('orbit').onclick=()=>setOrbit(!orbit);
$('compare').onclick=()=>{if(orbit)setOrbit(false);setSplit(!split)};
const oldReset=$('reset').onclick;$('reset').onclick=()=>{previous={...s};oldReset();galleryDirty=true;if(split)$('compare').setAttribute('aria-pressed','true')};
const oldLoad=$('load').onclick;$('load').onclick=()=>{previous={...s};oldLoad();galleryDirty=true;if(split)$('compare').setAttribute('aria-pressed','true')};
$('photo').onclick=()=>{if(!orbit)place(active);renderer.render(scene,camera);const a=document.createElement('a');a.href=!orbit&&photoAvailable(active)?photoURL(active,s,'image/png'):renderer.domElement.toDataURL('image/png');a.download='superspec.png';a.click()};
new ResizeObserver(()=>{poseCache.clear();dirty=true;galleryDirty=true}).observe(stage);
setOrbit(false);updateButtons();
renderer.setAnimationLoop(()=>{if(orbit){controls.update();renderer.render(scene,camera);return}if(!dirty&&!galleryDirty)return;if(!photoAvailable(active)){photo.hidden=true;dirty=false;if(galleryDirty)renderGallery();return;}photo.hidden=false;place(active);if(split){const current=s;s={...previous,scene:current.scene};try{oldApply();before.src=capture()}finally{s=current;oldApply()}}photo.src=capture();dirty=false;if(galleryDirty){galleryDirty=false;requestAnimationFrame(()=>{if(!orbit)renderGallery();else galleryDirty=true;});}if(split)$('compare').setAttribute('aria-pressed','true')});

const toolbar=$('sceneActions');stage.append(toolbar);
const sceneButton=document.createElement('button');sceneButton.textContent='Ajuster la scène';sceneButton.type='button';sceneButton.setAttribute('aria-expanded','false');toolbar.prepend(sceneButton);
const sceneMenu=document.createElement('div');sceneMenu.className='scene-menu';sceneMenu.hidden=true;
for(const [v,label] of [['architecture','Cour architecturale'],['studio','Studio clair'],['dark','Studio sombre'],['warm','Studio chaud']]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{set('scene',v);sceneMenu.hidden=true;sceneButton.setAttribute('aria-expanded','false');};sceneMenu.append(b)}stage.append(sceneMenu);
const photoSceneMenu=document.createElement('div');photoSceneMenu.className='scene-menu';photoSceneMenu.hidden=true;
for(const [v,label] of [['garage','Garage 3D'],['original','Décor original']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.background=v;b.onclick=()=>{set('photoBackground',v);photoSceneMenu.hidden=true;sceneButton.setAttribute('aria-expanded','false');updatePhotoControls();};photoSceneMenu.append(b)}stage.append(photoSceneMenu);
sceneButton.onclick=()=>{const menu=orbit?sceneMenu:photoSceneMenu;const other=orbit?photoSceneMenu:sceneMenu;other.hidden=true;menu.hidden=!menu.hidden;sceneButton.setAttribute('aria-expanded',String(!menu.hidden));};/* old handler removed */
//sceneButton.setAttribute('aria-expanded',String(!sceneMenu.hidden))};
$('night').hidden=true;

function updatePhotoControls(){
 document.querySelector('.panel h1').textContent='Peugeot 206';document.querySelector('.panel h1 + p').textContent=orbit?'Studio 3D · modèle de démonstration':'1.4 i · 75 ch · XT · 5 portes';const isPhoto=!orbit&&photoAvailable(active);photo.tabIndex=isPhoto&&!split?0:-1;photo.hidden=orbit||!isPhoto;stage.style.background=(!orbit&&!isPhoto)?'#eee':'';$('compare').disabled=!isPhoto;$('photo').disabled=!orbit&&!isPhoto;
 const badge=document.querySelector('.tag');
 if(isPhoto)badge.textContent='Studio photo · '+poses[active][0];
 else if(orbit&&real)badge.textContent='Studio 3D · rotation libre';
 else badge.textContent='Photographies manquantes — vérifier le dossier photos';
 for(const d of document.querySelectorAll('#options details')){
 const title=d.querySelector('summary').textContent;
 if(!orbit){const expected=interior.has(active)?'Couleurs et matières intérieures':'Couleurs extérieures';d.hidden=!isPhoto||title!==expected;d.dataset.available=String(isPhoto&&title===expected);if(!d.hidden)d.open=true;}
 else if(real){d.dataset.available=String(['Couleurs extérieures','Jantes et pneumatiques','Couleurs et matières intérieures','Environnement'].includes(title));d.hidden=d.dataset.available==='false'}
 }
 const realismControl=document.querySelector('[aria-label="Réalisme de la peinture"]');if(realismControl)realismControl.closest('.field').hidden=orbit||interior.has(active);const coatControl=document.querySelector('[aria-label="Profondeur du vernis"]');if(coatControl)coatControl.closest('.field').hidden=orbit||interior.has(active);const mat=document.querySelector('[aria-label="Matière (simulation)"]');if(mat)mat.closest('.field').hidden=!orbit;const paintGroup=[...document.querySelectorAll('#options details')].find(d=>d.querySelector('summary').textContent==='Couleurs extérieures');
 if(paintGroup)for(const el of paintGroup.querySelectorAll('button,input,select'))el.disabled=isPhoto&&!photoPaintAvailable(active);
 $('viewHelp').textContent=isPhoto?(photoPaintAvailable(active)?(interior.has(active)?'Couleur des garnitures bleues et de la sellerie':'Personnalisation en direct · sélectionnez votre teinte'):'Photo de référence · personnalisation à venir'):orbit?'Rotation libre · modèle tuning différent des photos':'Photographies indisponibles : ajouter les fichiers dans le dossier photos.';
 const note=document.querySelector('.panel .notice');
 if(isPhoto)note.textContent=photoPaintAvailable(active)?'Explorez les finitions sur les photographies du véhicule. Le studio 3D utilise un modèle distinct.':'Vue de référence · personnalisation indisponible.';
 else if(real){note.textContent='Modèle 3D Alvier — CC BY 4.0. ';const link=document.createElement('a');link.href='https://sketchfab.com/3d-models/peugeot-206-dc25a117378545e7a804c8594aa86938';link.textContent='Source du modèle';note.append(link);}
 sceneMenu.hidden=true;photoSceneMenu.hidden=true;sceneButton.setAttribute('aria-expanded','false');
 sceneButton.disabled=!orbit&&(!isPhoto||interior.has(active)||!garageAvailable(active));
 for(const b of photoSceneMenu.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.background===(s.photoBackground||'garage')));
 if(isPhoto&&!interior.has(active)){note.textContent=garageAvailable(active)?'Décor indépendant de la peinture · garage ou photographie originale.':'Décor original conservé · fichiers du garage non disponibles pour cette vue.';}
}
loadPhotos().then(count=>{if(count&&!photoAvailable(active))active=Object.keys(poses).find(photoAvailable);refreshGallery();updatePhotoControls();console.info('SuperSpec photos:',count,'/ 10');});
