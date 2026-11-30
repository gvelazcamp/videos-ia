// Piloto aislado: unión geométrica en el mismo mundo WebGL.
import {createDestinationWorld} from './escenarios-finales-dragonball.js';
import {createKaioGoal} from './planeta-kaio-multiruta.js';

export function createConnectedDestination(THREE,scene,frame,km,roadMaterial){
  const initial=new Set(scene.children);
  const end=km*1000+9, start=frame(end-3).p, tangent=frame(end).tan;
  const forward=new THREE.Vector3(tangent.x,0,tangent.z).normalize();
  const right=new THREE.Vector3(-forward.z,0,forward.x);
  const last=frame(end).p;
  const landing=last.clone().addScaledVector(forward,25);
  landing.y=last.y+1.5;
  let world, focus;
  if(km===10){
    const kaio=createKaioGoal(THREE,scene,()=>last.clone());
    kaio.finish.visible=false;
    const center=landing.clone().addScaledVector(forward,10);
    center.y=landing.y-Math.sqrt(kaio.radius**2-10**2);
    const shift=center.clone().sub(kaio.center);
    kaio.planet.position.copy(center);
    // Move the lights supplied by the original planet builder too.
    for(const obj of scene.children) if(!initial.has(obj)&&obj.isLight) obj.position.add(shift);
    focus=center.clone().add(new THREE.Vector3(0,12,0));
    world=kaio.planet;
  }else{
    const origin=landing.clone().addScaledVector(forward,11);
    origin.y-=.8;
    const dest=createDestinationWorld(THREE,scene,()=>origin.clone(),km);
    world=dest.group;
    world.rotation.y=Math.atan2(-forward.x,-forward.z);
    focus=dest.focus.clone();
    focus.copy(origin).addScaledVector(forward,8).add(new THREE.Vector3(0,10,0));
  }
  // Hermite-like cubic joins existing tangent to approach; matching road width.
  const firstTangent=frame(end-3).tan;
  const curve=new THREE.CubicBezierCurve3(start,
    start.clone().addScaledVector(firstTangent,9),
    landing.clone().addScaledVector(forward,-9),landing);
  const positions=[],uv=[],indices=[];
  for(let i=0;i<=64;i++){
    const p=curve.getPoint(i/64),dir=curve.getTangent(i/64);
    const r=new THREE.Vector3(-dir.z,0,dir.x).normalize();
    for(const side of [-1,1]){
      const v=p.clone().addScaledVector(r,side*5);
      positions.push(v.x,v.y+.025,v.z);
      uv.push(side===-1?0:1,(end-3+i/64*28)*.1);
    }
    if(i>0){const a=(i-1)*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const bridge=new THREE.Mesh(g,roadMaterial);scene.add(bridge);
  const added=scene.children.filter(o=>!initial.has(o));
  return {group:world,anchor:landing,focus,curve,dispose(){
    for(const obj of added){
      scene.remove(obj);
      obj.traverse(o=>{o.geometry?.dispose();if(o.material&&o.material!==roadMaterial){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose();}}});
    }
  }};
}
