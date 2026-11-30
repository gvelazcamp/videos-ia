// Destinos Ideogram: terrenos 3D reales, rampa continua y arte aplicado en el espacio.
// No hay imágenes DOM durante el recorrido. El arte de las casas tiene volumen de respaldo.
const CONFIG={
 5:{name:'capsule',radius:42,length:36,houseW:30,houseH:19,houseD:21,entry:22},
 10:{name:'kaio',radius:26,length:30,houseW:12,houseH:9,houseD:9,entry:16},
 15:{name:'kame',radius:35,length:30,houseW:16,houseH:12,houseD:10,entry:20},
 20:{name:'goku',radius:43,length:37,houseW:23,houseH:13,houseD:13,entry:27}
};
// Coordenadas de los accesos visibles, medidas sobre las ilustraciones existentes.
// u = posición horizontal; v = altura desde arriba del umbral / pie de escalera.
const ACCESS={
 5:{u:.503,v:.988,clearance:5.5,folder:'fidelidad'},
 10:{u:.400,v:.945,clearance:4.6,folder:'destinos'},
 15:{u:.316,v:.943,clearance:5.2,folder:'destinos'},
 20:{u:.282,v:.865,clearance:5.5,folder:'destinos'}
};
export function createIdeogramDestination(THREE,scene,frame,km,roadMaterial){
 const cfg=CONFIG[km], access=ACCESS[km], end=km*1000+9;
 // Coincide exactamente con el último vértice del camino original (paso 3.2).
 const join=Math.floor((end-65)/3.2)*3.2;
 const start=frame(join).p, tan=frame(join).tan;
 const forward=new THREE.Vector3(tan.x,0,tan.z).normalize();
 const right=new THREE.Vector3(-forward.z,0,forward.x);
 const landing=start.clone().addScaledVector(forward,65);landing.y=start.y+Math.max(2,Math.abs(tan.y)*12);
 const world=new THREE.Group();world.position.copy(landing);
 world.rotation.y=Math.atan2(-forward.x,-forward.z);scene.add(world);
 const owned=new Set(),textures=new Set(),loader=new THREE.TextureLoader();
 let disposed=false;
 const mat=(c,extra={})=>{const m=new THREE.MeshStandardMaterial({color:c,roughness:.87,...extra});owned.add(m);return m};
 const grass=mat(0x85b94a),deepGrass=mat(0x4c903c),stone=mat(0xc3a071),sand=mat(0xf4d4a1),white=mat(0xf8f0da),red=mat(0xc85c49),wood=mat(0x86603f),leaf=mat(0x4e8d39),leafLight=mat(0x91bc50),blue=mat(0x438fa7),dark=mat(0x355c66);
 const add=(g,geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o;};
 const ell=(g,x,y,z,sx,sy,sz,m)=>{const o=add(g,new THREE.SphereGeometry(1,36,22),m,x,y,z);o.scale.set(sx,sy,sz);return o};
 const box=(g,x,y,z,w,h,d,m)=>add(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(g,x,y,z,rt,rb,h,m,n=32)=>add(g,new THREE.CylinderGeometry(rt,rb,h,n),m,x,y,z);
 const surface=(x,z)=>{
   if(km!==10)return 0;
   const R=cfg.radius,cZ=-14,cY=-Math.sqrt(R*R-14*14);
   return cY+Math.sqrt(Math.max(0,R*R-x*x-(z-cZ)**2));
 };
 const y0=surface(0,0);
 if(km===10){
  const R=cfg.radius, cy=-Math.sqrt(R*R-14*14);
  ell(world,0,cy,-14,R,R,R,grass);
  const ringGeo=new THREE.SphereGeometry(R+.075,96,8,0,Math.PI*2,Math.PI/2-.105,.21);
  add(world,ringGeo,white,0,cy,-14);
  // Bands of tinted turf following the sphere, with no barrier at the entrance.
  for(let i=0;i<12;i++){
    const a=i*Math.PI*2/12,x=Math.sin(a)*19,z=-14+Math.cos(a)*19;
    if(Math.abs(x)<7&&z>0)continue;
    ell(world,x,surface(x,z)-.25,z,3.5,.5,3.3,deepGrass);
  }
 }else{
  const R=cfg.radius,L=cfg.length;
  // Flat ellipse top: its surface is exactly at y=0, including bridge landing.
  const shape=new THREE.Shape();shape.absellipse(0,-L*.55,R,L,0,Math.PI*2,false,0);
  const g=new THREE.ExtrudeGeometry(shape,{depth:3.2,bevelEnabled:true,bevelThickness:.8,bevelSize:1,bevelSegments:3,curveSegments:64});
  g.rotateX(-Math.PI/2);g.translate(0,-4.05,0);
  // Shape y maps to -z; flip to put island ahead.
  g.rotateY(Math.PI);
  add(world,g,km===15?sand:grass);
  ell(world,0,-7,-L*.55,R*.96,6,L*.96,stone);
  if(km===15){
   const water=mat(0x41b9bb,{metalness:.1,roughness:.3});
   cyl(world,0,-1.9,-L*.55,R+9,R+9,.65,water,80);
   for(let i=0;i<3;i++){const ring=add(world,new THREE.RingGeometry(R+1+i*2,R+1.35+i*2,80),mat(0xa4e7d7,{side:THREE.DoubleSide}),0,-1.52,-L*.55);ring.rotation.x=-Math.PI/2;}
  }
 }
 // The connecting road keeps the same material, width, tangent and tile UV as the original.
 const curve=new THREE.CubicBezierCurve3(start,
   start.clone().addScaledVector(tan,21),
   landing.clone().addScaledVector(forward,-19),landing);
 function ribbon(parent,point,tangent,count,width,material,uvStart){
  const pos=[],uv=[],idx=[];
  for(let i=0;i<=count;i++){
   const p=point(i/count),d=tangent(i/count),r=new THREE.Vector3(-d.z,0,d.x).normalize();
   for(const side of [-1,1]){const v=p.clone().addScaledVector(r,side*width/2);pos.push(v.x,v.y+.035,v.z);uv.push(side===-1?0:1,uvStart+i/count*6.5);}
   if(i){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return add(parent,g,material);
 }
 const bridge=ribbon(scene,u=>curve.getPoint(u),u=>curve.getTangent(u),72,10,roadMaterial,join*.1);
 // Substructure and teal spikes gradually taper as the road enters the destination.
 const support=new THREE.Group();scene.add(support);
 const edge=mat(0x278b99),edgeGold=mat(0x70c4c2);
 for(let i=0;i<26;i++){
  const u=(i+.5)/26,p=curve.getPoint(u),d=curve.getTangent(u),r=new THREE.Vector3(-d.z,0,d.x).normalize();
  const rib=box(support,p.x,p.y-.52,p.z,10,.85,2.7,edge);rib.rotation.y=Math.atan2(-d.x,-d.z);
  for(const sign of [-1,1]){
   const q=p.clone().addScaledVector(r,sign*4.9);
   const h=Math.max(.06,1.1*(1-u)**1.4);
   const sp=add(support,new THREE.ConeGeometry(.48,h,4),edgeGold,q.x,q.y+h*.48,q.z);sp.rotation.y=Math.PI/4;
  }
 }
 const entry=cfg.entry;
 const walk=new THREE.CubicBezierCurve3(new THREE.Vector3(0,y0,0),new THREE.Vector3(0,surface(0,-entry/3),-entry/3),new THREE.Vector3(0,surface(0,-entry*2/3),-entry*2/3),new THREE.Vector3(0,surface(0,-entry),-entry));
 // El centro de la puerta es la referencia única de la rampa, el sendero y la parada.
 const walkPoint=u=>{const p=walk.getPoint(u);p.y=surface(p.x,p.z);return p};
 const doorZ=-entry, doorY=surface(0,doorZ)+.055;
 const walkwayWidth=u=>10-6.1*THREE.MathUtils.smoothstep(u,0,.72);
 const pp=[],tt=[],ii=[],rows=64,cols=10;
 for(let i=0;i<=rows;i++){
  const u=i/rows,p=walkPoint(u),w=walkwayWidth(u);
  const blend=THREE.MathUtils.smoothstep(u,0,.23);
  for(let j=0;j<=cols;j++){
   const x=(j/cols-.5)*w;
   const y=THREE.MathUtils.lerp(p.y,surface(x,p.z),blend)+.055;
   pp.push(x,y,p.z);tt.push(j/cols,(join+65+u*entry)*.1);
   if(i&&j){const a=(i-1)*(cols+1)+j-1,b=a+cols+1;ii.push(a,a+1,b,a+1,b+1,b);}
  }
 }
 const walkGeo=new THREE.BufferGeometry();walkGeo.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));walkGeo.setAttribute('uv',new THREE.Float32BufferAttribute(tt,2));walkGeo.setIndex(ii);walkGeo.computeVertexNormals();add(world,walkGeo,roadMaterial);
 // Base de la casa detrás del umbral (jamás delante de él).
 const houseZ=doorZ-cfg.houseD*.65,houseY=doorY;
 // Real building volume is behind the generated facade and remains visible in orbit.
 const building=new THREE.Group();building.position.set(0,houseY,houseZ);world.add(building);
 const bodyMat=mat(km===15?0xf5aeb9:km===10?0xefca6b:0xf5e6c6);
 const roofMat=km===15?red:km===20?dark:km===10?mat(0x946744):mat(0xf5e6c6);
 if(km===5){
  cyl(building,0,2,0,13.3,13.3,4,bodyMat,48);
  const dome=add(building,new THREE.SphereGeometry(1,48,24,0,Math.PI*2,0,Math.PI/2),roofMat,0,4,0);dome.scale.set(13.4,14,10.5);
  for(const x of [-14,14]){cyl(building,x,9,-2,2.3,2.3,18,bodyMat);ell(building,x,18,-2,2.5,1.5,2.5,roofMat);cyl(building,x,13,-2,2.4,2.4,1.1,blue);}
  const band=add(building,new THREE.CylinderGeometry(1,1,1,48),blue,0,5,0);band.scale.set(13.5,1.5,10.6);
 }else if(km===10||km===20){
  cyl(building,0,cfg.houseH*.2,0,cfg.houseW*.42,cfg.houseW*.42,cfg.houseH*.4,bodyMat,40);
  if(km===10){
   const dome=add(building,new THREE.SphereGeometry(1,40,24,0,Math.PI*2,0,Math.PI/2),bodyMat,0,cfg.houseH*.39,0);
   dome.scale.set(cfg.houseW*.43,cfg.houseH*.49,cfg.houseD*.55);
   const roof=add(building,new THREE.SphereGeometry(1,40,14,0,Math.PI*2,0,Math.PI*.24),roofMat,0,cfg.houseH*.39,0);
   roof.scale.copy(dome.scale);
   cyl(building,0,cfg.houseH*.83,0,2.7,2.9,.38,white);
  }else ell(building,0,cfg.houseH*.38,0,cfg.houseW*.45,cfg.houseH*.48,cfg.houseD*.52,roofMat);
  if(km===20){box(building,-8,3,-1,9,6,10,bodyMat);const roof=add(building,new THREE.ConeGeometry(7.2,4,4),red,-8,7.8,-1);roof.rotation.y=Math.PI/4;}
 }else{
  box(building,0,3.5,0,cfg.houseW*.88,7,cfg.houseD,bodyMat);
  const roof=add(building,new THREE.CylinderGeometry(0,8,6,3),roofMat,0,9,0);roof.rotation.z=Math.PI/2;
 }
 // No duplicar la puerta de la ilustración con un bloque de madera ni falsas ventanas.
 // La envolvente de respaldo se contrae y queda por detrás del plano de fachada.
 for(const part of building.children){part.scale.x*=.82;part.scale.z*=.72;part.position.x*=.82;part.position.z*=.72;}
 building.position.z=doorZ-cfg.houseD*.9-1.3;
 // Art is attached to a world-space vertical plane, never to screen coordinates.
 const facadeMat=new THREE.MeshBasicMaterial({transparent:true,alphaTest:.12,depthWrite:true,side:THREE.FrontSide});
 owned.add(facadeMat);
 const facade=add(world,new THREE.PlaneGeometry(1,1),facadeMat,0,doorY,doorZ-.025);facade.visible=false;
 let facadeThreshold=null;
 loader.load('./assets-ideogram/'+access.folder+'/'+cfg.name+'-edificio.webp',tex=>{
  if(disposed){tex.dispose();return;}
  textures.add(tex);tex.colorSpace=THREE.SRGBColorSpace;
  const ratio=tex.image.width/tex.image.height;
  const w=Math.max(cfg.houseW*1.06,cfg.houseH*ratio);
  const h=w/ratio;
  // Alinear píxel de acceso con coordenada física (0, doorY, doorZ).
  const offsetX=(.5-access.u)*w;
  facade.scale.set(w,h,1);
  facade.position.set(offsetX,doorY+(access.v-.5)*h,doorZ-.025);
  building.position.x=offsetX;
  // La superficie frontal es la imagen, el volumen posterior no puede taparla.
  facadeMat.map=tex;facadeMat.needsUpdate=true;facade.visible=true;
  facadeThreshold=new THREE.Vector3(facade.position.x+(access.u-.5)*w,facade.position.y+(.5-access.v)*h,doorZ);
 },undefined,()=>{});
 function tree(x,z,palm=false){
  if(km===10&&x*x+(z+14)**2>cfg.radius**2*.84)return;
  const g=new THREE.Group();g.position.set(x,surface(x,z),z);world.add(g);
  if(palm){cyl(g,0,3.9,0,.28,.6,7.8,wood,12);for(let i=0;i<7;i++){const a=i*2*Math.PI/7,o=ell(g,Math.sin(a)*2.1,8,Math.cos(a)*2.1,3.3,.35,1.1,leaf);o.rotation.y=a;} }
  else{cyl(g,0,2.5,0,.45,.75,5,wood,12);ell(g,0,6,0,3.4,3,3,leaf);ell(g,-1.5,6.7,.4,2.2,2.2,2.1,leafLight);}
 }
 for(const [x,z] of km===10?[[13,-22]]:km===15?[[-15,-12],[16,-20],[-20,-25]]:[[-18,-10],[19,-14],[-22,-32],[22,-36]])tree(x,z,km===15);
 const propStatus={};
 if(km===10){
  // Each character and car is a separate grounded sprite: no single flat landscape.
  function prop(name,x,z,height){
   const material=new THREE.SpriteMaterial({transparent:true,alphaTest:.08,depthWrite:true});
   owned.add(material);
   const sprite=new THREE.Sprite(material);sprite.center.set(.5,0);
   sprite.position.set(x,surface(x,z)+.12,z);sprite.visible=false;world.add(sprite);
   propStatus[name]=false;
   loader.load('./assets-ideogram/fidelidad/'+name+'.webp',tex=>{
    if(disposed){tex.dispose();return;}
    textures.add(tex);tex.colorSpace=THREE.SRGBColorSpace;material.map=tex;material.needsUpdate=true;
    sprite.scale.set(height*tex.image.width/tex.image.height,height,1);
    sprite.visible=true;propStatus[name]=true;
   },undefined,()=>{});
  }
  prop('kaio-personaje',-7,-15,4.8);
  prop('bubbles',7,-11,2.8);
  prop('auto-kaio',-12,-24,3.3);
 }
 // Soft landscape details frame the endpoint without obscuring the road.
 if(km!==15)for(let i=0;i<10;i++){const x=(i%2?1:-1)*(8+(i%5)*1.7),z=-5-Math.floor(i/2)*5;if(km===10&&x*x+(z+14)**2>cfg.radius**2*.8)continue;ell(world,x,surface(x,z)+.18,z,.9,.55,.8,leafLight);}
 world.updateMatrixWorld(true);
 const toWorld=p=>world.localToWorld(p.clone());
 const approach={getPoint(u){return curve.getPoint(THREE.MathUtils.clamp(u,0,1));},getTangent(u){return curve.getTangent(THREE.MathUtils.clamp(u,0,1));}};
 const finishPath={getPoint(u){return toWorld(walkPoint(THREE.MathUtils.clamp(u,0,1)));},getTangent(u){return forward.clone().add(new THREE.Vector3(0,(surface(0,-entry*Math.min(1,u+.01))-surface(0,-entry*Math.max(0,u-.01)))/(.02*entry),0)).normalize();}};
 const focus=toWorld(new THREE.Vector3(0,doorY+cfg.houseH*.42,doorZ));
 const stopU=1-access.clearance/entry;
 const threshold=toWorld(new THREE.Vector3(0,doorY,doorZ));
 return {join,end,forward,group:world,anchor:finishPath.getPoint(stopU),focus,approach,curve:finishPath,stopU,threshold,debug(){return {join,end,roadGap:curve.getPoint(0).distanceTo(start),landingGap:curve.getPoint(1).distanceTo(finishPath.getPoint(0)),doorGap:facadeThreshold?toWorld(facadeThreshold).distanceTo(threshold):null,pathDoorGap:finishPath.getPoint(1).distanceTo(threshold),clearance:finishPath.getPoint(stopU).distanceTo(threshold),facade:facade.visible,building:cfg.name,props:propStatus};},dispose(){disposed=true;for(const o of [bridge,support,world]){scene.remove(o);o.traverse(x=>x.geometry?.dispose());}for(const m of owned)m.dispose();for(const t of textures)t.dispose();}};
}
