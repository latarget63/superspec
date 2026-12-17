import {drawExteriorMask} from './photo-exterior-masks.js?v=0.8.0';
import {drawPrimaryMask} from './photo-native-mask.js?v=0.8.0';
import {contours} from './photo-contours.js?v=0.8.0';
const base='./assets/models/peugeot/206/photos/';
const ids=['three','wheel','side','rearThree','top','front','rear','dash','seats','backseat'];
const paintViews=new Set(ids.slice(0,7));const interiors=new Set(ids.slice(7));
const assets=new Map();
const linear=v=>{v=Math.max(0,Math.min(255,v))/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
const srgb=v=>255*(v<=.0031308?12.92*Math.max(0,v):1.055*Math.pow(Math.max(0,v),1/2.4)-.055);
function image(url){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error(url));i.src=url})}
function pixels(i,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,w,h);return x.getImageData(0,0,w,h)}
function makeMask(id,w,h,src){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='black';x.fillRect(0,0,w,h);if(id==='three'){drawPrimaryMask(x,w,h);}else if(!drawExteriorMask(x,id,w,h)&&contours[id]){x.save();x.scale(w/(id==='rear'?421:1648),h/(id==='rear'?264:928));x.fillStyle='white';x.fill(new Path2D(contours[id]),'evenodd');x.restore();}const m=x.getImageData(0,0,w,h);for(let i=0;i<m.data.length;i+=4){const r=src.data[i],g=src.data[i+1],b=src.data[i+2],l=.2126*r+.7152*g+.0722*b;if(interiors.has(id)){const blue=b-r,blueGreen=b-g;const alpha=Math.max(0,Math.min(1,(blue-8)/18,(blueGreen-4)/13,(l-15)/20));m.data[i]=Math.round(255*alpha);}else{const neutral=Math.max(0,Math.min(1,(55-(Math.max(r,g,b)-Math.min(r,g,b)))/25));const light=Math.max(0,Math.min(1,(l-33)/35));m.data[i]=Math.round(m.data[i]*neutral*light);}}return m}

// Recover missed paint pixels only near the existing mask, using the reference blue chroma.
// Neutral seals, glass, red lamps and other distant blue objects are not expanded.
function refineBlueMask(mask,source,w,h){
 const m=mask.data,src=source.data,n=w*h,dist=new Uint16Array(n),q=new Int32Array(n);
 const radius=Math.max(2,Math.round(w*.009)),limit=radius*10;
 dist.fill(65535);let head=0,tail=0;
 for(let j=0;j<n;j++){if(m[j*4]>=245){dist[j]=0;q[tail++]=j;}}
 // Multi-source bounded propagation, only across strongly blue pixels.
 while(head<tail){const j=q[head++],d=dist[j];if(d>=limit)continue;const x=j%w,y=Math.floor(j/w);
 for(const k of [x>0?j-1:-1,x<w-1?j+1:-1,y>0?j-w:-1,y<h-1?j+w:-1]){
 if(k<0||dist[k]!==65535)continue;
 const i=k*4,r=src[i],g=src[i+1],b=src[i+2];
 if(b-r<19||b-g<10||g-r<3||b<48)continue;
 dist[k]=d+10;q[tail++]=k;
 const confidence=Math.min(1,(b-r-12)/17,(b-g-6)/12);
 m[i]=Math.max(m[i],Math.round(255*confidence));
 }}
 return mask;
}


// Rear only: contours traced in the 1408 x 1056 display coordinates of rear.webp.
// Rebuild the paint around the lamps from source chroma; preserve dark seals and badges.
function refineRearMask(mask,source,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d');x.scale(w/1408,h/1056);
 x.fillStyle='white';
 // Local recovery zones, bounded by the outer painted body.
 for(const path of [
 'M 331 528 L 374 541 Q 415 551 428 610 L 435 661 L 381 674 L 296 654 Q 290 623 299 593 Q 307 553 331 528 Z',
 'M 1110 484 Q 1138 506 1157 520 Q 1187 538 1197 588 L 1202 636 L 1131 661 L 1073 660 L 1077 593 Q 1080 553 1110 537 Z'
 ])x.fill(new Path2D(path));
 const zone=x.getImageData(0,0,w,h).data;
 const m=mask.data,s=source.data,clamp=v=>Math.max(0,Math.min(1,v));
 for(let j=0;j<w*h;j++){
 const i=j*4,X=(j%w)*1408/w,Y=Math.floor(j/w)*1056/h;
 const r=s[i],g=s[i+1],b=s[i+2],l=.2126*r+.7152*g+.0722*b;
 const red=r-Math.max(g,b),neutral=Math.max(r,g,b)-Math.min(r,g,b);
 // Recover silver only inside local lamp zones, and reject red lenses.
 if(zone[i+3])m[i]=Math.max(m[i],Math.round(zone[i+3]*clamp((l-65)/40)*clamp((30-red)/20)*clamp((48-neutral)/24)));
 if(zone[i+3])m[i]=Math.round(m[i]*clamp((30-red)/20)*clamp((l-28)/25));
 // The original mask must not recolor the black glass perimeter or handle.
 if(Y<530|| (X>530&&X<986&&Y>580&&Y<630))m[i]=Math.round(m[i]*clamp((l-45)/40)*clamp((50-neutral)/28));
 // Protect chrome lettering using a local contrast test against the painted panel.
 if(((X>=405&&X<=535)||(X>=1027&&X<=1090))&&Y>=679&&Y<=708){
 const k=Math.round(9*h/1056)*w*4;
 const local=(s[Math.max(0,i-k)]+s[Math.min(s.length-4,i+k)])/2;
 if(r<local-16||r>local+28)m[i]=0;
 }
 }
 return mask;
}

export async function loadPhotos(){await Promise.all(ids.map(async id=>{try{let photo,referenceMask; if(id==='rear'){photo=await image(base+'rear.webp?v=083');try{referenceMask=await image(base+'rear-mask.png?v=083');if(photo.naturalWidth!==referenceMask.naturalWidth||photo.naturalHeight!==referenceMask.naturalHeight)throw Error('Rear mask dimensions mismatch');}catch(e){referenceMask=null;console.warn('Rear mask unavailable',e);}}else if(paintViews.has(id)){try{[photo,referenceMask]=await Promise.all([image(base+id+'-blue.webp?v=080'),image(base+id+'-mask.png?v=080')]);if(photo.naturalWidth!==referenceMask.naturalWidth||photo.naturalHeight!==referenceMask.naturalHeight)throw Error('Mask dimensions mismatch');}catch(e){photo=null;referenceMask=null;}}if(!photo)photo=await image(base+id+'.webp?v=072');const w=photo.naturalWidth,h=photo.naturalHeight;const source=pixels(photo,w,h);const mask=id==='rear'?(referenceMask?refineRearMask(pixels(referenceMask,w,h),source,w,h):null):referenceMask?refineBlueMask(pixels(referenceMask,w,h),source,w,h):makeMask(id,w,h,source);assets.set(id,{photo,w,h,source,mask,blue:id!=='rear'&&!!referenceMask,cache:new Map()})}catch(e){console.warn('Photo unavailable',id,e)}}));return assets.size}
export function blueReferenceCount(){return [...assets.values()].filter(a=>a.blue).length}
export function photoAvailable(id){return assets.has(id)}
export function photoPaintAvailable(id){return !!assets.get(id)?.mask}
export function photoURL(id,state,format='image/webp'){const a=assets.get(id);if(!a)return null;const inside=interiors.has(id),original=inside?'#263b60':a.blue?'#315c91':'#a8a9ae';const hex=(inside?state.interior:state.paint)||original,finish=inside?'matte':state.finish||'metal';const realism=inside?0:Math.max(0,Math.min(1,Number(state.realism??100)/100));const coat=inside?0:Math.max(0,Math.min(1,Number(state.clearcoatPhoto??80)/100));const key=hex+':'+finish+':'+realism+':'+coat+':'+format;if(a.cache.has(key))return a.cache.get(key);
const c=document.createElement('canvas');c.width=a.w;c.height=a.h;const ctx=c.getContext('2d');ctx.drawImage(a.photo,0,0);
if(a.mask&&/^#[0-9a-f]{6}$/i.test(hex)&&(hex.toLowerCase()!==original||(!inside&&finish!=='metal'))){
 const src=a.source.data,mask=a.mask.data,result=ctx.createImageData(a.w,a.h),out=result.data;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),rgbLin=rgb.map(linear),ref=linear(178),spec=({metal:.22,gloss:.38,satin:.12,matte:.035}[finish]??.65);
 const blueRef=[49,92,145].map(linear),finishScale=({metal:1,gloss:1.13,satin:.65,matte:.32}[finish]??1);
 for(let i=0;i<src.length;i+=4){const alpha=mask[i]/255;
 if(a.blue){if(alpha===0){out[i]=src[i];out[i+1]=src[i+1];out[i+2]=src[i+2];out[i+3]=255;continue;}const p=[linear(src[i]),linear(src[i+1]),linear(src[i+2])];const shade=Math.max(0,(p[2]-p[0])/(blueRef[2]-blueRef[0]));const neutral=Math.max(0,(p[0]+p[1]+p[2]-shade*(blueRef[0]+blueRef[1]+blueRef[2]))/3);const reflection=neutral*finishScale*(.6+.5*coat);for(let k=0;k<3;k++){const natural=srgb(Math.min(1,shade*rgbLin[k]/(1+Math.max(0,shade*Math.max(...rgbLin)+reflection-.88)*.85)+reflection));const simple=srgb(Math.min(1,shade*rgbLin[k]));out[i+k]=src[i+k]*(1-alpha)+alpha*(realism*natural+(1-realism)*simple);}out[i+3]=255;continue;}
const l=.2126*src[i]+.7152*src[i+1]+.0722*src[i+2];const shade=Math.max(.12,l/(inside?65:178));const reflection=(inside?0:Math.max(0,(l-182)/73))*({metal:.48,gloss:.60,satin:.24,matte:.12}[finish]??.48);const contrast=finish==='matte'?.78:finish==='satin'?.9:1;
 const y=linear(l),illum=Math.pow(Math.max(.015,y/ref),finish==='matte'?.88:1+coat*.38),highlight=Math.pow(Math.max(0,(y-ref)/(1-ref)),2);const glossFactor=({metal:1,gloss:1.2,satin:.35,matte:.08}[finish]??1);const reflected=coat*glossFactor*.27*Math.pow(Math.max(0,Math.min(1,(l-155)/100)),2.3);for(let k=0;k<3;k++){const legacy=rgb[k]*Math.pow(shade,contrast)+(255-rgb[k])*reflection;const detail=(linear(src[i+k])-y)*.035;const natural=srgb(Math.min(1,rgbLin[k]*illum*(1-reflected)+(1-rgbLin[k])*highlight*spec+reflected*(.65+.35*linear(src[i+k]))+detail));const v=legacy*(1-realism)+natural*realism;out[i+k]=src[i+k]*(1-alpha)+Math.max(0,Math.min(255,v))*alpha}out[i+3]=255}
 ctx.putImageData(result,0,0);
}const url=c.toDataURL(format,.91);if(a.cache.size>=8)a.cache.delete(a.cache.keys().next().value);a.cache.set(key,url);return url}
