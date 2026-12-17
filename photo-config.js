import {contours} from './photo-contours.js?v=0.7.6';
const base='./assets/models/peugeot/206/photos/';
const ids=['three','wheel','side','rearThree','top','front','rear','dash','seats','backseat'];
const paintViews=new Set(ids.slice(0,7));const interiors=new Set(ids.slice(7));
const assets=new Map();
const linear=v=>{v=Math.max(0,Math.min(255,v))/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
const srgb=v=>255*(v<=.0031308?12.92*Math.max(0,v):1.055*Math.pow(Math.max(0,v),1/2.4)-.055);
function image(url){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error(url));i.src=url})}
function pixels(i,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,w,h);return x.getImageData(0,0,w,h)}
function makeMask(id,w,h,src){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='black';x.fillRect(0,0,w,h);if(contours[id]){x.save();x.scale(w/(id==='rear'?421:1648),h/(id==='rear'?264:928));x.fillStyle='white';x.fill(new Path2D(contours[id]),'evenodd');if(id==='three'){
// Separate additive paint contours from subtractive trim contours, avoiding even-odd overlap.
x.fillStyle='white';
x.fill(new Path2D('M 1003 821 Q 1032 818 1040 786 L 1073 638 Q 1088 559 1123 543 Q 1159 526 1178 565 Q 1197 603 1188 660 L 1182 729 Q 1204 668 1202 589 Q 1192 520 1151 515 Q 1101 502 1074 563 Q 1051 614 1040 691 L 1020 786 Z'));
x.fill(new Path2D('M 1144 321 L 1165 326 Q 1180 219 1201 151 Q 1220 113 1245 105 L 1235 96 Q 1203 101 1184 130 Q 1157 202 1144 321 Z'));
x.fillStyle='black';
x.fill(new Path2D('M 1196 321 Q 1207 308 1234 304 Q 1239 291 1258 285 Q 1293 272 1321 287 Q 1348 298 1345 320 Q 1344 339 1325 348 L 1253 363 Q 1242 374 1225 367 L 1208 349 Z'));
// Preserve the black B-pillar and the full mirror silhouette, including bright reflections.
x.fillStyle='black';
x.fill(new Path2D('M 1268 110 Q 1282 111 1293 120 Q 1315 153 1332 203 L 1356 285 L 1341 299 L 1324 282 Q 1300 178 1268 110 Z'));
x.fill(new Path2D('M 1191 322 Q 1204 309 1225 306 Q 1236 281 1267 277 Q 1307 270 1332 290 Q 1352 306 1348 328 Q 1346 345 1326 352 L 1248 369 Q 1229 377 1216 365 Z'));
// Restore painted narrow strip below the mirror without covering its base.
x.fillStyle='white';
x.fill(new Path2D('M 1217 370 Q 1230 377 1248 372 L 1251 376 Q 1230 384 1218 375 Z'));
}x.restore();}const m=x.getImageData(0,0,w,h);for(let i=0;i<m.data.length;i+=4){const r=src.data[i],g=src.data[i+1],b=src.data[i+2],l=.2126*r+.7152*g+.0722*b;if(interiors.has(id)){const blue=b-r,blueGreen=b-g;const alpha=Math.max(0,Math.min(1,(blue-8)/18,(blueGreen-4)/13,(l-15)/20));m.data[i]=Math.round(255*alpha);}else{const neutral=Math.max(0,Math.min(1,(55-(Math.max(r,g,b)-Math.min(r,g,b)))/25));const light=Math.max(0,Math.min(1,(l-33)/35));m.data[i]=Math.round(m.data[i]*neutral*light);}}return m}
export async function loadPhotos(){await Promise.all(ids.map(async id=>{try{const photo=await image(base+id+'.webp?v=072');const w=photo.naturalWidth,h=photo.naturalHeight;const source=pixels(photo,w,h);const mask=makeMask(id,w,h,source);assets.set(id,{photo,w,h,source,mask,cache:new Map()})}catch(e){console.warn('Photo unavailable',id,e)}}));return assets.size}
export function photoAvailable(id){return assets.has(id)}
export function photoPaintAvailable(id){return !!assets.get(id)?.mask}
export function photoURL(id,state,format='image/webp'){const a=assets.get(id);if(!a)return null;const inside=interiors.has(id),original=inside?'#263b60':'#a8a9ae';const hex=(inside?state.interior:state.paint)||original,finish=inside?'matte':state.finish||'metal';const realism=inside?0:Math.max(0,Math.min(1,Number(state.realism??100)/100));const key=hex+':'+finish+':'+realism+':'+format;if(a.cache.has(key))return a.cache.get(key);
const c=document.createElement('canvas');c.width=a.w;c.height=a.h;const ctx=c.getContext('2d');ctx.drawImage(a.photo,0,0);
if(a.mask&&/^#[0-9a-f]{6}$/i.test(hex)&&(hex.toLowerCase()!==original||(!inside&&finish!=='metal'))){
 const src=a.source.data,mask=a.mask.data,result=ctx.createImageData(a.w,a.h),out=result.data;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),rgbLin=rgb.map(linear),ref=linear(178),spec=({metal:.65,gloss:.8,satin:.27,matte:.10}[finish]??.65);
 for(let i=0;i<src.length;i+=4){const alpha=mask[i]/255;const l=.2126*src[i]+.7152*src[i+1]+.0722*src[i+2];const shade=Math.max(.12,l/(inside?65:178));const reflection=(inside?0:Math.max(0,(l-182)/73))*({metal:.48,gloss:.60,satin:.24,matte:.12}[finish]??.48);const contrast=finish==='matte'?.78:finish==='satin'?.9:1;
 const y=linear(l),illum=Math.pow(Math.max(.015,y/ref),finish==='matte'?.88:1),highlight=Math.max(0,(y-ref)/(1-ref));for(let k=0;k<3;k++){const legacy=rgb[k]*Math.pow(shade,contrast)+(255-rgb[k])*reflection;const detail=(linear(src[i+k])-y)*.10;const natural=srgb(Math.min(1,rgbLin[k]*illum+(1-rgbLin[k])*highlight*spec+detail));const v=legacy*(1-realism)+natural*realism;out[i+k]=src[i+k]*(1-alpha)+Math.max(0,Math.min(255,v))*alpha}out[i+3]=255}
 ctx.putImageData(result,0,0);
}const url=c.toDataURL(format,.91);if(a.cache.size>=8)a.cache.delete(a.cache.keys().next().value);a.cache.set(key,url);return url}
