// SuperSpec v0.5: original procedural environment and framing helpers.
export function createStudio(T, scene, renderer, key, ground, groundMat) {
  const courtyard = new T.Group(); scene.add(courtyard);
  function texture(wall=false) {
    const c=document.createElement('canvas'); c.width=c.height=1024;
    const g=c.getContext('2d'); let seed=2026;
    const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    g.fillStyle=wall?'#bcb8b1':'#a8a39a';g.fillRect(0,0,1024,1024);
    const step=wall?128:256;
    for(let y=0;y<1024;y+=step)for(let x=-512;x<1024;x+=512){
      const xx=x+((y/step)%2)*256,v=Math.round(rand()*18+155);
      g.fillStyle=wall?`rgb(${v+22},${v+19},${v+15})`:`rgb(${v+13},${v+9},${v+2})`;
      g.fillRect(xx+2,y+2,508,step-4);
    }
    for(let i=0;i<23000;i++){const a=rand()*.10;g.fillStyle=rand()>.5?`rgba(255,255,255,${a})`:`rgba(35,30,25,${a})`;g.fillRect(rand()*1024,rand()*1024,1+rand()*3,1+rand()*2);}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
  }
  const paving=texture();paving.repeat.set(60,60);
  const brick=texture(true);brick.repeat.set(36,4);
  const wallMat=new T.MeshStandardMaterial({map:brick,roughness:.96,color:0xffffff});
  const pillarMat=new T.MeshStandardMaterial({color:0xcac6be,roughness:.88});
  function block(w,h,d,m,x,y,z){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=true;courtyard.add(o);return o;}
  const floor=new T.Mesh(new T.PlaneGeometry(42,42),new T.MeshStandardMaterial({map:paving,roughness:.92,envMapIntensity:.22}));floor.rotation.x=-Math.PI/2;floor.position.y=.002;floor.receiveShadow=true;courtyard.add(floor);
  for(const side of [-1,1]){
    block(25,4,.28,wallMat,0,2,side*7.1);
    for(let x=-12;x<=12;x+=.85)block(.23,4,.35,pillarMat,x,2,side*6.86);
    block(.28,4,14,wallMat,side*8.6,2,0);
    for(let z=-6;z<=6;z+=.85)block(.35,4,.23,pillarMat,side*8.35,2,z);
  }
  const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
  g.save();g.translate(128,64);g.scale(1,.48);const gradient=g.createRadialGradient(0,0,12,0,0,123);gradient.addColorStop(0,'rgba(22,18,14,.60)');gradient.addColorStop(.58,'rgba(22,18,14,.32)');gradient.addColorStop(1,'rgba(22,18,14,0)');g.fillStyle=gradient;g.fillRect(-128,-134,256,268);g.restore();
  const shadow=new T.Mesh(new T.PlaneGeometry(4.5,2.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.008;scene.add(shadow);
  // Original reflection environment: sky, warm ground and alternating architectural panels.
  const studioEnv=scene.environment;
  const ref=new T.Scene();ref.background=new T.Color(0xc8d7e6);
  function reflect(w,h,d,color,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));m.position.set(x,y,z);ref.add(m);}
  reflect(40,.1,40,0xb7aa96,0,-2.5,0);
  for(const side of [-1,1]){reflect(24,5,.25,0xbab5ac,0,0,side*8);for(let x=-11;x<12;x+=1.2)reflect(.3,5,.25,0x7d7a75,x,0,side*7.8);reflect(.25,5,16,0xc0bcb2,side*9,0,0);}
  const pm=new T.PMREMGenerator(renderer);const outdoorEnv=pm.fromScene(ref,.04).texture;pm.dispose();ref.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  const colors={studio:0xe5e6e8,dark:0x24262a,warm:0xd9c7ae};
  const floors={studio:0x9fa3aa,dark:0x24262a,warm:0xb6a48c};
  return {setScene(name,night=false){const arch=name==='architecture';courtyard.visible=arch;ground.visible=!arch;scene.environment=arch?outdoorEnv:studioEnv;scene.background=new T.Color(night?0x151b29:arch?0xbcc9d4:(colors[name]??colors.studio));groundMat.color.set(night?0x151b29:(floors[name]??floors.studio));key.position.set(arch?4:3,7,arch?3:5);key.intensity=night?.6:arch?2.7:3;renderer.toneMappingExposure=night?.65:arch?1.02:1;}};
}

// Sample actual geometry once, rather than framing the whole bounding box.
export function sampleVehicle(T,root){root.updateMatrixWorld(true);const meshes=[];let total=0;root.traverse(o=>{const a=o.geometry?.attributes?.position;if(o.isMesh&&a){meshes.push([o,a]);total+=a.count;}});const stride=Math.max(1,Math.ceil(total/7500));const pts=[];for(const [o,a] of meshes)for(let i=0;i<a.count;i+=stride)pts.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));return pts;}
export function fitCamera(T,camera,target,points){
  if(!points.length)return;
  const v=new T.Vector3(),offset=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
  function bounds(){camera.updateMatrixWorld(true);let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(const p of points){v.copy(p).project(camera);if(!Number.isFinite(v.x)||!Number.isFinite(v.y))continue;a=Math.min(a,v.x);b=Math.max(b,v.x);c=Math.min(c,v.y);d=Math.max(d,v.y);}return [a,b,c,d];}
  for(let i=0;i<4;i++){const [a,b,c,d]=bounds();if(!Number.isFinite(a))return;const distance=camera.position.distanceTo(target);const ratio=Math.max((b-a)/1.62,(d-c)/1.48);offset.copy(camera.position).sub(target).setLength(Math.max(3.1,Math.min(11,distance*Math.max(.65,Math.min(1.45,ratio)))));camera.position.copy(target).add(offset);camera.lookAt(target);camera.updateMatrixWorld(true);
    const [l,r,bot,top]=bounds(),h=camera.position.distanceTo(target)*Math.tan(T.MathUtils.degToRad(camera.fov/2));right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);offset.copy(right).multiplyScalar((l+r)*.5*h*camera.aspect).addScaledVector(up,((bot+top)*.5-.07)*h);camera.position.add(offset);target.add(offset);camera.lookAt(target);}
  camera.updateMatrixWorld(true);
}
