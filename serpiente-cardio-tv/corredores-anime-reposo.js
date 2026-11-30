// Corredores 2.5D: cuatro poses traseras de carrera, ilustradas con Ideogram.
// No sustituye las versiones 3D anteriores. El personaje se posiciona sobre la curva real.
export function createAnimeRunners(THREE,scene){
 const sprites=new Map();
 const loader=new THREE.TextureLoader();
 const states={};
 const create=(name)=>{
  const mat=new THREE.SpriteMaterial({transparent:true,alphaTest:.06,depthWrite:false});
  const sprite=new THREE.Sprite(mat);
  sprite.center.set(.5,0);
  sprite.scale.set(2.4,3.6,1);
  sprite.visible=false;scene.add(sprite);sprites.set(name,sprite);
  states[name]={ready:false,frames:[],index:-1,idle:null};
  loader.load('./assets-ideogram/'+name+'-idle.webp',tex=>{
   tex.colorSpace=THREE.SRGBColorSpace;states[name].idle=tex;
  },undefined,()=>{states[name].idleError='No se pudo cargar reposo';});
  loader.load('./assets-ideogram/'+name+'-run.webp', atlas=>{
   const image=atlas.image, w=image.width/4,h=image.height;
   const frames=[];
   // Extraer cada columna y alinear el pie; evita parpadeo y recorte de bordes.
   for(let i=0;i<4;i++){
    const c=document.createElement('canvas');c.width=Math.floor(w);c.height=h;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,i*w,0,w,h,0,0,c.width,h);
    const a=ctx.getImageData(0,0,c.width,h).data;
    let minX=c.width,minY=h,maxX=-1,maxY=-1;
    for(let y=0;y<h;y++)for(let x=0;x<c.width;x++){
     if(a[(y*c.width+x)*4+3]>40){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
    }
    if(maxX<minX||maxY<minY){atlas.dispose();states[name].error='frame vacío';return;}
    frames.push({c,minX,minY,maxX,maxY});
   }
   const height=Math.max(...frames.map(f=>f.maxY-f.minY+1));
   const width=Math.max(...frames.map(f=>f.maxX-f.minX+1));
   const pad=8;
   const outW=width+2*pad,outH=height+2*pad;
   states[name].frames=frames.map(f=>{
    const c=document.createElement('canvas');c.width=outW;c.height=outH;
    const ww=f.maxX-f.minX+1,hh=f.maxY-f.minY+1;
    c.getContext('2d').drawImage(f.c,f.minX,f.minY,ww,hh,(outW-ww)/2,outH-pad-hh,ww,hh);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
   });
   states[name].ready=true;
   sprite.scale.set(3.6*outW/outH,3.6,1);
   atlas.dispose();
  },undefined,()=>{states[name].error='No se pudo cargar el atlas';});
 };
 create('goku');create('vegeta');
 let phase=0;
 return {update({name,position,visible,moving,dt,speed,resting=false}){
  if(moving)phase+=dt*Math.max(0,speed*.58);
  for(const [key,sprite] of sprites){
   const st=states[key];
   sprite.visible=visible&&key===name&&st.ready;
   if(!sprite.visible)continue;
   const index=resting&&st.idle?'idle':Math.floor(phase*4)%4;
   const tex=index==='idle'?st.idle:st.frames[index];
   if(index!==st.index){sprite.material.map=tex;sprite.material.needsUpdate=true;st.index=index;}
   const im=tex.image;sprite.scale.set(3.6*im.width/im.height,3.6,1);
   sprite.position.copy(position);sprite.position.y+=.06;
  }
  window.__runnerDebug=Object.fromEntries(Object.entries(states).map(([key,s])=>[key,{ready:s.ready,error:s.error,index:s.index,idleReady:!!s.idle,idleError:s.idleError}]));
 },reset(){phase=0;}};
}
