import {contours} from './photo-contours.js?v=0.7.8';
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
// Local tracing on the original 1400x788 WebP, enlarged 3x for the mirror region.
// Coordinates are relative to the original crop (970,65)-(1230,330).
x.save();x.setTransform(w/4200,0,0,h/2364,970*w/1400,65*h/788);
// Painted A-pillar and front door window frame, continuing below the mirror.
x.fillStyle='white';
x.fill(new Path2D('M 13 645 C 39 518 70 385 97 268 C 113 198 127 129 154 94 C 186 52 231 35 283 32 L 316 64 C 257 59 213 80 181 117 C 145 158 130 225 116 296 C 91 418 72 535 97 621 Z'));
x.fill(new Path2D('M 103 620 C 104 550 119 451 134 364 C 148 280 169 209 199 160 C 225 121 258 104 291 98 L 308 89 C 260 91 223 110 192 147 C 159 187 140 242 125 311 C 107 392 96 500 98 602 Q 97 618 103 620 Z'));
x.fill(new Path2D('M 101 618 L 132 586 C 139 646 169 682 192 717 Q 208 745 225 741 C 272 719 334 709 393 697 Q 468 683 496 655 L 513 608 L 545 615 L 574 685 L 563 721 L 510 742 L 460 764 L 207 794 L 171 770 Q 147 690 101 618 Z'));
// Black rubber seal around the front window and mirror base: no paint on these pixels.
x.fillStyle='black';
x.fill(new Path2D('M 298 97 C 252 96 218 122 190 170 C 163 221 151 285 143 350 C 133 428 130 508 132 580 C 132 636 165 680 192 717 Q 205 745 225 741 L 238 727 Q 269 713 292 709 L 277 625 C 242 612 229 580 255 553 Q 280 524 332 519 L 462 526 C 434 391 390 253 343 160 Q 319 111 298 97 Z'));
// Central black B-pillar.
x.fill(new Path2D('M 316 88 L 370 93 C 415 185 463 300 492 413 Q 520 509 533 570 L 501 590 L 467 538 C 442 407 403 275 354 165 Z'));
// Complete original mirror shell, including highlights and its triangular mount.
x.fill(new Path2D('M 199 614 Q 239 591 256 572 C 274 532 312 517 355 517 C 415 517 465 531 488 559 Q 512 587 510 623 C 508 659 482 681 442 691 C 386 705 319 706 273 722 L 225 740 Q 208 740 192 716 L 180 689 Z'));
x.restore();
}x.restore();}const m=x.getImageData(0,0,w,h);for(let i=0;i<m.data.length;i+=4){const r=src.data[i],g=src.data[i+1],b=src.data[i+2],l=.2126*r+.7152*g+.0722*b;if(interiors.has(id)){const blue=b-r,blueGreen=b-g;const alpha=Math.max(0,Math.min(1,(blue-8)/18,(blueGreen-4)/13,(l-15)/20));m.data[i]=Math.round(255*alpha);}else{const neutral=Math.max(0,Math.min(1,(55-(Math.max(r,g,b)-Math.min(r,g,b)))/25));const light=Math.max(0,Math.min(1,(l-33)/35));m.data[i]=Math.round(m.data[i]*neutral*light);}}return m}
export async function loadPhotos(){await Promise.all(ids.map(async id=>{try{const photo=await image(base+id+'.webp?v=072');const w=photo.naturalWidth,h=photo.naturalHeight;const source=pixels(photo,w,h);const mask=makeMask(id,w,h,source);assets.set(id,{photo,w,h,source,mask,cache:new Map()})}catch(e){console.warn('Photo unavailable',id,e)}}));return assets.size}
export function photoAvailable(id){return assets.has(id)}
export function photoPaintAvailable(id){return !!assets.get(id)?.mask}
export function photoURL(id,state,format='image/webp'){const a=assets.get(id);if(!a)return null;const inside=interiors.has(id),original=inside?'#263b60':'#a8a9ae';const hex=(inside?state.interior:state.paint)||original,finish=inside?'matte':state.finish||'metal';const realism=inside?0:Math.max(0,Math.min(1,Number(state.realism??100)/100));const key=hex+':'+finish+':'+realism+':'+format;if(a.cache.has(key))return a.cache.get(key);
const c=document.createElement('canvas');c.width=a.w;c.height=a.h;const ctx=c.getContext('2d');ctx.drawImage(a.photo,0,0);
if(a.mask&&/^#[0-9a-f]{6}$/i.test(hex)&&(hex.toLowerCase()!==original||(!inside&&finish!=='metal'))){
 const src=a.source.data,mask=a.mask.data,result=ctx.createImageData(a.w,a.h),out=result.data;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),rgbLin=rgb.map(linear),ref=linear(178),spec=({metal:.22,gloss:.38,satin:.12,matte:.035}[finish]??.65);
 for(let i=0;i<src.length;i+=4){const alpha=mask[i]/255;const l=.2126*src[i]+.7152*src[i+1]+.0722*src[i+2];const shade=Math.max(.12,l/(inside?65:178));const reflection=(inside?0:Math.max(0,(l-182)/73))*({metal:.48,gloss:.60,satin:.24,matte:.12}[finish]??.48);const contrast=finish==='matte'?.78:finish==='satin'?.9:1;
 const y=linear(l),illum=Math.pow(Math.max(.015,y/ref),finish==='matte'?.88:1),highlight=Math.pow(Math.max(0,(y-ref)/(1-ref)),2);for(let k=0;k<3;k++){const legacy=rgb[k]*Math.pow(shade,contrast)+(255-rgb[k])*reflection;const detail=(linear(src[i+k])-y)*.035;const natural=srgb(Math.min(1,rgbLin[k]*illum+(1-rgbLin[k])*highlight*spec+detail));const v=legacy*(1-realism)+natural*realism;out[i+k]=src[i+k]*(1-alpha)+Math.max(0,Math.min(255,v))*alpha}out[i+3]=255}
 ctx.putImageData(result,0,0);
}const url=c.toDataURL(format,.91);if(a.cache.size>=8)a.cache.delete(a.cache.keys().next().value);a.cache.set(key,url);return url}
