import {buildPhotoGarage} from './photo-garage.js?v=0.10.0';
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


// Rear: independent silhouette in the exact reference-photo coordinate system.
// No inferred lettering or global contrast threshold on painted panels.
function refineRearMask(mask,source,w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const x=c.getContext('2d');x.scale(w/1408,h/1056);
 x.fillStyle='white';
 // Continuous painted shell, including narrow strips beside both tail lamps.
 x.fill(new Path2D('M 332 527 Q 360 491 387 441 Q 426 349 462 307 Q 489 270 550 261 Q 734 251 903 260 Q 978 265 1008 297 Q 1048 342 1083 417 Q 1115 479 1158 517 Q 1198 555 1201 611 L 1205 694 Q 1214 710 1215 743 Q 1214 813 1202 863 Q 1197 902 1160 909 Q 1070 925 958 921 L 553 938 Q 419 941 338 925 Q 306 918 295 888 Q 281 845 282 773 Q 278 739 291 708 L 296 615 Q 294 566 332 527 Z'));
 x.globalCompositeOperation='destination-out';
 for(const d of [
 'M 384 474 Q 402 402 438 336 Q 452 316 477 312 Q 710 293 988 310 Q 1020 318 1040 355 Q 1091 431 1108 476 Q 1108 505 1045 510 Q 790 522 488 515 Q 405 513 384 486 Z',
 'M 665 283 Q 669 280 681 280 L 801 280 Q 812 280 813 289 Q 813 298 800 299 L 678 299 Q 664 299 665 283 Z',
 'M 332 528 Q 357 537 391 552 Q 415 564 422 599 Q 431 626 430 650 Q 429 663 413 662 Q 365 659 332 647 Q 304 636 298 615 Q 295 594 305 566 Q 315 542 332 528 Z',
 'M 1157 518 Q 1180 534 1193 569 Q 1203 596 1197 614 Q 1191 634 1156 642 Q 1119 650 1097 652 Q 1083 653 1084 639 Q 1087 599 1101 564 Q 1111 538 1157 518 Z',
 'M 534 621 Q 536 600 573 599 L 731 596 Q 745 583 760 584 Q 778 583 790 594 L 944 595 Q 978 597 983 619 Q 976 625 942 625 L 551 627 Z',
 'M 591 629 Q 591 625 596 625 L 925 623 Q 929 624 929 629 L 929 695 Q 928 701 922 701 L 597 702 Q 591 702 591 696 Z',
 'M 291 710 Q 350 715 394 731 Q 723 743 1109 718 Q 1165 704 1205 696 Q 1220 718 1215 752 Q 1209 773 1174 780 Q 1022 801 721 801 Q 444 806 327 797 Q 289 791 282 769 Q 278 742 291 710 Z',
 'M 711 832 Q 725 819 762 820 Q 802 818 812 830 Q 823 843 799 852 Q 764 867 732 853 Q 705 844 711 832 Z',
 'M 463 938 Q 461 903 495 902 Q 529 897 542 927 L 544 947 Z',
 'M 1072 843 Q 1082 838 1098 842 Q 1110 848 1104 861 Q 1095 870 1080 863 Q 1066 858 1072 843 Z'
 ])x.fill(new Path2D(d));
 const shape=x.getImageData(0,0,w,h).data;
 const m=mask.data,s=source.data;
 const clamp=v=>Math.max(0,Math.min(1,v));
 for(let j=0;j<w*h;j++){
 const i=j*4,X=(j%w)*1408/w,Y=Math.floor(j/w)*1056/h;
 const r=s[i],g=s[i+1],b=s[i+2],l=.2126*r+.7152*g+.0722*b;
 const red=r-Math.max(g,b);
 let a=shape[i+3]/255;
 // Source colour rejects red lamp pixels even if their outline is slightly irregular.
 if(Y>275&&Y<870&&red>18)a*=clamp((40-red)/22);
 // Dark seams remain natural; do not allow paint onto deep black boundaries.
 if(Y<530||X<320||X>1180)a*=clamp((l-24)/28);
 m[i]=Math.round(255*a);m[i+1]=m[i];m[i+2]=m[i];m[i+3]=255;
 }
 return mask;
}

// Hand-traced original chrome contours from magnified rear.webp crops (6x).
// Preserve photographic reflections, never transplant or generate letter pixels.
function prepareRearBadges(source,mask,w,h){
 const layer=document.createElement('canvas');layer.width=w;layer.height=h;
 const ctx=layer.getContext('2d');ctx.scale(w/1408,h/1056);
 const paths=[
 [402,680,'M46 43 Q96 35 128 53 Q159 70 137 92 Q119 108 78 109 L78 132 L46 132 L46 76 L77 76 L77 91 Q112 94 118 76 Q111 59 46 58Z M151 48 L245 48 L241 64 L183 64 L181 79 L234 79 L234 94 L181 94 L181 113 L248 113 L248 136 L151 136Z M254 49 L282 49 L282 89 Q285 118 303 119 Q327 119 330 89 L330 49 L358 49 L358 92 Q355 139 305 140 Q256 139 253 95Z M461 51 L456 70 Q421 55 398 75 Q380 92 399 114 Q417 126 444 116 L444 101 L424 101 L424 85 L466 85 L466 130 Q426 150 390 132 Q356 115 366 82 Q383 43 428 47Z M475 50 L565 50 L565 66 L504 66 L504 82 L557 82 L557 98 L504 98 L504 119 L570 119 L570 139 L475 139Z M633 49 Q688 49 689 97 Q687 145 632 144 Q574 143 574 97 Q575 50 633 49Z M632 69 Q603 68 602 96 Q603 123 632 124 Q661 123 661 97 Q660 70 632 69Z M686 52 L785 52 L783 68 L751 68 L750 141 L720 141 L720 69 L685 69Z'],
 [1024,675,'M65 80 Q84 48 124 50 Q158 51 149 79 Q141 98 103 123 L143 122 L139 139 L40 151 L43 137 Q123 87 126 72 Q116 63 75 84Z M213 49 Q253 39 260 74 Q262 113 225 136 Q180 158 155 132 Q139 111 164 80 Q182 57 213 49Z M215 68 Q190 75 178 98 Q165 124 190 128 Q220 124 237 95 Q250 64 215 68Z M366 33 L369 47 Q330 57 305 80 Q340 69 357 82 Q380 100 347 125 Q314 149 276 136 Q249 122 266 94 Q300 54 366 33Z M307 98 Q287 108 285 118 Q293 130 318 119 Q341 107 341 97 Q333 89 307 98Z']
 ];
 ctx.fillStyle='white';
 for(const [x,y,d] of paths){ctx.save();ctx.translate(x,y);ctx.scale(1/6,1/6);ctx.fill(new Path2D(d),'evenodd');ctx.restore();}
 const image=ctx.getImageData(0,0,w,h),out=image.data,src=source.data;
 for(let i=0;i<out.length;i+=4){if(!out[i+3])continue;for(let k=0;k<3;k++)out[i+k]=Math.min(255,src[i+k]*.85+38);}
 ctx.putImageData(image,0,0);return layer;
}

// Garage photo : le masque de silhouette est indépendant du masque de peinture.
// Fichiers : assets/garage/<vue>.webp et assets/garage/<vue>-silhouette.png.
// Silhouette PNG : blanc = véhicule, noir = fond (ou alpha transparent).
const garageBase='./assets/garage/';
const garageVersion='099';
function newCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
async function loadGarage(id,w,h){
 if(!paintViews.has(id))return null;
 try{
  const [background,silhouette]=await Promise.all([
   image(garageBase+id+'.webp?v='+garageVersion),
   image(garageBase+id+'-silhouette.png?v='+garageVersion)
  ]);
  if(silhouette.naturalWidth!==w||silhouette.naturalHeight!==h)throw Error('Silhouette dimensions mismatch');
  const mask=newCanvas(w,h),mctx=mask.getContext('2d');
  mctx.drawImage(silhouette,0,0);
  const data=mctx.getImageData(0,0,w,h),d=data.data;
  // PNG transparent : utilise alpha. PNG opaque : utilise la luminance.
  let transparent=false;for(let i=3;i<d.length;i+=4){if(d[i]===0){transparent=true;break;}}
  let coverage=0;let minX=w,maxX=0,maxY=0;
  for(let i=0;i<d.length;i+=4){
   const a=transparent?d[i+3]:Math.round(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]);
   d[i]=d[i+1]=d[i+2]=255;d[i+3]=a;coverage+=a/255;
   if(a>127){const j=i/4;minX=Math.min(minX,j%w);maxX=Math.max(maxX,j%w);maxY=Math.max(maxY,Math.floor(j/w));}
  }
  if(coverage<w*h*.01||coverage>w*h*.995)throw Error('Invalid vehicle silhouette');
  mctx.putImageData(data,0,0);
  return {background,mask,minX,maxX,maxY};
 }catch(e){console.warn('Garage indisponible pour '+id+' : photo originale conservée.',e);return null;}
}
function composeGarage(carCanvas,garage,id){
 const w=carCanvas.width,h=carCanvas.height;
 const vehicle=newCanvas(w,h),vctx=vehicle.getContext('2d');
 vctx.drawImage(carCanvas,0,0);
 vctx.globalCompositeOperation='destination-in';
 vctx.drawImage(garage.mask,0,0);
 const result=newCanvas(w,h),ctx=result.getContext('2d');
 // Remplir sans déformer le décor, en conservant son centre.
 const bg=garage.background,scale=Math.max(w/(bg.naturalWidth||bg.width),h/(bg.naturalHeight||bg.height));
 const bw=(bg.naturalWidth||bg.width)*scale,bh=(bg.naturalHeight||bg.height)*scale;
 ctx.drawImage(bg,(w-bw)/2,(h-bh)/2,bw,bh);
 // Ombre de contact : facultative pour le gros plan de roue.
 if(id!=='wheel'){
  const cx=(garage.minX+garage.maxX)/2,cy=Math.min(h,garage.maxY-h*.012);
  ctx.save();ctx.translate(cx,cy);ctx.scale(Math.max(1,(garage.maxX-garage.minX)*.47),Math.max(1,h*.045));
  const shadow=ctx.createRadialGradient(0,0,0,0,0,1);
  shadow.addColorStop(0,'rgba(0,0,0,.62)');shadow.addColorStop(.55,'rgba(0,0,0,.32)');shadow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 ctx.drawImage(vehicle,0,0);return result;
}
export function garageAvailable(id){return !!assets.get(id)?.garage;}

export async function loadPhotos(){await Promise.all(ids.map(async id=>{try{let photo,referenceMask; if(id==='rear'){photo=await image(base+'rear.webp?v=097');try{referenceMask=await image(base+'rear-mask.png?v=097');if(photo.naturalWidth!==referenceMask.naturalWidth||photo.naturalHeight!==referenceMask.naturalHeight)throw Error('Rear mask dimensions mismatch');}catch(e){referenceMask=null;console.warn('Rear mask unavailable',e);}}else if(paintViews.has(id)){try{[photo,referenceMask]=await Promise.all([image(base+id+'-blue.webp?v=080'),image(base+id+'-mask.png?v=080')]);if(photo.naturalWidth!==referenceMask.naturalWidth||photo.naturalHeight!==referenceMask.naturalHeight)throw Error('Mask dimensions mismatch');}catch(e){photo=null;referenceMask=null;}}if(!photo)photo=await image(base+id+'.webp?v=072');const w=photo.naturalWidth,h=photo.naturalHeight;const source=pixels(photo,w,h);const mask=id==='rear'?(referenceMask?refineRearMask(pixels(referenceMask,w,h),source,w,h):null):referenceMask?refineBlueMask(pixels(referenceMask,w,h),source,w,h):makeMask(id,w,h,source);const badges=null;let garage=null;try{garage=await loadGarage(id,w,h)||buildPhotoGarage(id,w,h,!!referenceMask);}catch(e){console.warn('Garage fallback',id,e);}assets.set(id,{photo,w,h,source,mask,badges,garage,blue:id!=='rear'&&!!referenceMask,cache:new Map()})}catch(e){console.warn('Photo unavailable',id,e)}}));const rear=assets.get('rear');if(rear?.mask)rear.badges=prepareRearBadges(rear.source,rear.mask,rear.w,rear.h);return assets.size}
export function blueReferenceCount(){return [...assets.values()].filter(a=>a.blue).length}
export function photoAvailable(id){return assets.has(id)}
export function photoPaintAvailable(id){return !!assets.get(id)?.mask}
export function photoURL(id,state,format='image/webp'){const a=assets.get(id);if(!a)return null;const inside=interiors.has(id),original=inside?'#263b60':a.blue?'#315c91':'#a8a9ae';const hex=(inside?state.interior:state.paint)||original,finish=inside?'matte':state.finish||'metal';const realism=inside?0:Math.max(0,Math.min(1,Number(state.realism??100)/100));const coat=inside?0:Math.max(0,Math.min(1,Number(state.clearcoatPhoto??80)/100));const useGarage=!inside&&!!a.garage&&state.photoBackground!=='original';const key=hex+':'+finish+':'+realism+':'+coat+':'+format+':'+(useGarage?'garage':'original');if(a.cache.has(key))return a.cache.get(key);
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
}if(id==='rear'&&a.badges)ctx.drawImage(a.badges,0,0);const composed=useGarage?composeGarage(c,a.garage,id):c;const url=composed.toDataURL(format,.91);if(a.cache.size>=8)a.cache.delete(a.cache.keys().next().value);a.cache.set(key,url);return url}