const base='./assets/models/peugeot/206/photos/';
const ids=['three','wheel','side','rearThree','top','front','rear','dash','seats','backseat'];
const paintViews=new Set(ids.slice(0,6));
const assets=new Map();
function image(url){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error(url));i.src=url})}
function pixels(i,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,w,h);return x.getImageData(0,0,w,h)}
export async function loadPhotos(){await Promise.all(ids.map(async id=>{try{const photo=await image(base+id+'.webp');let mask=null;if(paintViews.has(id)){try{mask=await image(base+id+'-paint.png')}catch{}}const w=photo.naturalWidth,h=photo.naturalHeight;assets.set(id,{photo,w,h,source:mask?pixels(photo,w,h):null,mask:mask?pixels(mask,w,h):null,cache:new Map()})}catch{}}));return assets.size}
export function photoAvailable(id){return assets.has(id)}
export function photoPaintAvailable(id){return !!assets.get(id)?.mask}
export function photoURL(id,state,format='image/webp'){const a=assets.get(id);if(!a)return null;const hex=state.paint||'#a8a9ae',finish=state.finish||'metal';const key=hex+':'+finish+':'+format;if(a.cache.has(key))return a.cache.get(key);
const c=document.createElement('canvas');c.width=a.w;c.height=a.h;const ctx=c.getContext('2d');ctx.drawImage(a.photo,0,0);
if(a.mask&&/^#[0-9a-f]{6}$/i.test(hex)&&(hex.toLowerCase()!=='#a8a9ae'||finish!=='metal')){
 const src=a.source.data,mask=a.mask.data,result=ctx.createImageData(a.w,a.h),out=result.data;
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),lum=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 for(let i=0;i<src.length;i+=4){const alpha=mask[i]/255;const l=.2126*src[i]+.7152*src[i+1]+.0722*src[i+2];const shade=Math.max(.12,l/178);const reflection=Math.max(0,(l-182)/73)*({metal:.48,gloss:.60,satin:.24,matte:.12}[finish]??.48);const contrast=finish==='matte'?.78:finish==='satin'?.9:1;
 for(let k=0;k<3;k++){const v=rgb[k]*Math.pow(shade,contrast)+(255-rgb[k])*reflection;out[i+k]=src[i+k]*(1-alpha)+Math.min(255,v)*alpha}out[i+3]=255}
 ctx.putImageData(result,0,0);
}const url=c.toDataURL(format,.91);if(a.cache.size>=8)a.cache.delete(a.cache.keys().next().value);a.cache.set(key,url);return url}
