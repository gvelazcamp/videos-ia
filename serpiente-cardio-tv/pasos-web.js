// Detector experimental de pasos por acelerómetro web. No GPS, servidor ni datos de salud.
export class WebStepDetector {
 constructor(){this.reset();}
 reset(){this.gravity=null;this.filtered=0;this.noise=.1;this.armed=true;this.peak=0;this.peakTime=0;this.lastPeak=-Infinity;this.pending=null;this.lastStep=-Infinity;this.samples=0;this.start=null;this.lastSample=null;this.cadence=0;}
 sample(x,y,z,time){
  if(![x,y,z,time].every(Number.isFinite))return 0;
  const mag=Math.hypot(x,y,z);
  if(this.start===null||time-this.lastSample>1500){this.reset();this.start=time;this.gravity=mag;this.lastSample=time;return 0;}
  const dt=Math.max(.005,Math.min(.2,(time-this.lastSample)/1000));this.lastSample=time;
  this.gravity+=(mag-this.gravity)*(1-Math.exp(-dt/1.0));
  const signal=mag-this.gravity;
  this.filtered+=(signal-this.filtered)*(1-Math.exp(-dt/.065));
  this.samples++;
  if(time-this.start<900)return 0;
  const threshold=Math.max(1.05,Math.min(2.5,this.noise*2.6));
  if(this.armed&&this.filtered<threshold*.55)this.noise+=.018*(Math.abs(this.filtered)-this.noise);
  if(this.armed&&this.filtered>threshold){
   this.armed=false;this.peak=this.filtered;this.peakTime=time;
  }else if(!this.armed){
   if(this.filtered>this.peak){this.peak=this.filtered;this.peakTime=time;}
   if(this.filtered<threshold*.35){
    this.armed=true;
    const t=this.peakTime,interval=t-this.lastPeak;
    if(interval<260)return 0;
    this.lastPeak=t;
    if(this.pending===null||interval>1550){this.pending=t;this.cadence=0;return 0;}
    if(interval<260||interval>1550)return 0;
    this.cadence=60_000/interval;
    const count=this.lastStep<this.pending?2:1;
    this.lastStep=t;this.pending=t;
    return count;
   }
  }
  return 0;
 }
}
export function createMotionInput(onSteps,onStatus){
 let enabled=false,lastEvent=0,watch=0;
 const detector=new WebStepDetector();
 const handler=e=>{
  if(!enabled||document.hidden)return;
  const a=e.accelerationIncludingGravity;
  if(!a||![a.x,a.y,a.z].every(Number.isFinite))return;
  const now=performance.now();lastEvent=now;
  const count=detector.sample(a.x,a.y,a.z,now);
  if(now-detector.start<900)onStatus('Calibrando… mantené el celular quieto');
  else onStatus(count?'Pasos detectados':'Sensor activo · caminá con el celular');
  if(count)onSteps(count,detector.cadence);
 };
 function reset(){detector.reset();}
 async function start(){
  if(!window.isSecureContext){onStatus('Se necesita HTTPS');return false;}
  if(!('DeviceMotionEvent' in window)){onStatus('Este navegador no ofrece acelerómetro');return false;}
  try{
   if(typeof DeviceMotionEvent.requestPermission==='function'){
    const result=await DeviceMotionEvent.requestPermission();
    if(result!=='granted'){onStatus('Permiso de movimiento rechazado');return false;}
   }
  }catch(e){onStatus('No se pudo autorizar el sensor');return false;}
  if(enabled)return true;
  enabled=true;reset();lastEvent=0;
  window.addEventListener('devicemotion',handler,{passive:true});
  const started=performance.now();
  onStatus('Esperando sensor…');
  watch=window.setInterval(()=>{
   if(document.hidden)return;
   const now=performance.now();
   if(now-(lastEvent||started)>3500)onStatus('Sin datos del sensor · revisá permisos de movimiento del navegador');
  },1000);
  return true;
 }
 function stop(){enabled=false;window.removeEventListener('devicemotion',handler);clearInterval(watch);reset();}
 document.addEventListener('visibilitychange',reset);
 return {start,stop,reset};
}
