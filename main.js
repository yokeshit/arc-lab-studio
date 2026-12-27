import * as THREE from "three";
const host=document.getElementById("sceneHost"),loadingLabel=document.getElementById("loadingLabel"),statusLabel=document.getElementById("sceneStatus"),timeReadout=document.getElementById("timeReadout");
const playButton=document.getElementById("playButton"),resetButton=document.getElementById("resetButton"),recordButton=document.getElementById("recordButton"),recordHint=document.getElementById("recordHint");
const pushControl=document.getElementById("pushControl"),fogControl=document.getElementById("fogControl");
let scene,camera,renderer,hero,headPivot,armPivots=[],legPivots=[],running=true,elapsed=0,recording=false,recorder=null,recordTimer=null,motion="idle";const clock=new THREE.Clock();
function mat(color,roughness=.85,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function box(parent,size,pos,m){const o=new THREE.Mesh(new THREE.BoxGeometry(...size),m);o.position.set(...pos);o.castShadow=true;parent.add(o);return o}
function buildHero(){
 hero=new THREE.Group();
 const skin=mat("#e2b995"),shirt=mat("#3975b8"),pants=mat("#34415f"),shoe=mat("#202438"),hair=mat("#30251f"),eye=mat("#171522"),badge=mat("#f1c66c",.5,.1);
 // Classic block-avatar torso
 box(hero,[.98,1.08,.52],[0,1.35,0],shirt);
 // Small chest emblem
 box(hero,[.19,.19,.035],[0,1.48,.278],badge);
 // Oversized square head with a simple friendly face
 headPivot=new THREE.Group();headPivot.position.set(0,1.91,0);hero.add(headPivot);
 box(headPivot,[.86,.86,.82],[0,.43,0],skin);
 // Blocky hair cap and side locks
 box(headPivot,[.9,.2,.86],[0,.88,-.015],hair);
 box(headPivot,[.18,.25,.84],[-.36,.72,0],hair);
 box(headPivot,[.18,.25,.84],[.36,.72,0],hair);
 // Eyes and simple smile on the front (+Z)
 box(headPivot,[.085,.105,.035],[-.19,.49,.424],eye);
 box(headPivot,[.085,.105,.035],[.19,.49,.424],eye);
 box(headPivot,[.22,.035,.025],[0,.27,.43],eye);
 // Separate block arms and hands, pivoted at the shoulders
 armPivots=[];legPivots=[];
 for(const side of [-1,1]){
   const arm=new THREE.Group();arm.position.set(side*.7,1.78,0);hero.add(arm);
   box(arm,[.4,.78,.46],[0,-.39,0],shirt);
   box(arm,[.4,.22,.46],[0,-.89,0],skin);
   armPivots.push(arm);
   const leg=new THREE.Group();leg.position.set(side*.25,.82,0);hero.add(leg);
   box(leg,[.43,.78,.48],[0,-.39,0],pants);
   box(leg,[.46,.2,.55],[0,-.87,.035],shoe);
   legPivots.push(leg);
 }
 scene.add(hero);
}
function resize(){if(!renderer||!camera)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color("#29243f");scene.fog=new THREE.FogExp2("#29243f",.025);
 camera=new THREE.PerspectiveCamera(38,1,.1,80);camera.position.set(0,3.1,9.8);camera.lookAt(0,1.25,0);
 renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight("#d5d9ff","#554c69",2.2));const key=new THREE.DirectionalLight("#e3e5ff",2.8);key.position.set(-3,6,5);scene.add(key);
 const rim=new THREE.PointLight("#8b80ff",18,14);rim.position.set(2.8,3.1,-2);scene.add(rim);const ember=new THREE.PointLight("#a74133",4,8);ember.position.set(-3,1.2,1);scene.add(ember);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(50,50),mat("#25223a"));floor.rotation.x=-Math.PI/2;floor.position.y=-.03;scene.add(floor);
 const grid=new THREE.GridHelper(28,28,"#77709e","#484361");grid.position.y=.005;scene.add(grid);
 const pillarMat=mat("#393452");for(let i=-3;i<=3;i++){if(i===0)continue;const h=2.5+(Math.abs(i)%2)*1.2,p=new THREE.Mesh(new THREE.BoxGeometry(.55,h,.55),pillarMat);p.position.set(i*1.45,h/2,-2.8-(Math.abs(i)%2));scene.add(p)}
 buildHero();resize();loadingLabel.style.display="none";statusLabel.textContent="WORLD ONLINE";animate();
}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(running)elapsed+=dt;const t=elapsed,push=Number(pushControl.value)/100;
 camera.position.z=10.5-push*2.3-Math.min(t/24,1)*.4;camera.position.y=3.08+Math.sin(t*.65)*.035;camera.lookAt(0,1.2,0);
 if(hero){
   const speed=motion==="run"?10:motion==="walk"?5:1.7;
   const amount=motion==="run"?.72:motion==="walk"?.38:.025;
   const swing=Math.sin(t*speed)*amount;
   hero.position.y=motion==="idle"?Math.sin(t*1.7)*.035:Math.abs(Math.sin(t*speed*2))*(motion==="run"?.11:.045);
   hero.rotation.y=Number(document.getElementById("turnControl").value)*Math.PI/180+Math.sin(t*.32)*.025;
   armPivots[0].rotation.x=swing;armPivots[1].rotation.x=-swing;
   legPivots[0].rotation.x=-swing*.85;legPivots[1].rotation.x=swing*.85;
   headPivot.rotation.y=Math.sin(t*.8)*.035;
 }
 scene.fog.density=.008+(Number(fogControl.value)/100)*.035;renderer.render(scene,camera);
 timeReadout.textContent="00:"+String(Math.floor(elapsed)%60).padStart(2,"0");
}
playButton.addEventListener("click",()=>{running=!running;playButton.textContent=running?"Ⅱ   Pause scene":"▶   Play scene";statusLabel.textContent=running?"WORLD ONLINE":"SCENE PAUSED"});
resetButton.addEventListener("click",()=>{elapsed=0;pushControl.value="48";fogControl.value="40";document.getElementById("pushValue").textContent="48%";document.getElementById("fogValue").textContent="65%"});
pushControl.addEventListener("input",()=>document.getElementById("pushValue").textContent=pushControl.value+"%");
fogControl.addEventListener("input",()=>document.getElementById("fogValue").textContent=fogControl.value+"%");
recordButton.addEventListener("click",()=>{
 if(recording)return;if(!renderer.domElement.captureStream||!window.MediaRecorder){recordHint.textContent="Canvas recording is unsupported here. Use your phone screen recorder.";return}
 const stream=renderer.domElement.captureStream(30),mime=MediaRecorder.isTypeSupported("video/webm;codecs=vp9")?"video/webm;codecs=vp9":"video/webm";
 try{recorder=new MediaRecorder(stream,{mimeType:mime})}catch(e){recordHint.textContent="Recording could not start. Use your phone screen recorder.";return}
 const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 recorder.onstop=()=>{const blob=new Blob(chunks,{type:mime}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="arc-lab-scene.webm";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);recordButton.disabled=false;recordButton.innerHTML='<span class="record-dot"></span> Record 10-second scene';recordHint.textContent="Recording finished. Check your downloads.";recording=false};
 recorder.start();recording=true;recordButton.disabled=true;recordButton.textContent="● Recording...";recordHint.textContent="Recording for 10 seconds. Keep this page open.";
 recordTimer=setTimeout(()=>{if(recorder&&recorder.state!=="inactive")recorder.stop();clearTimeout(recordTimer)},10000);
});
document.querySelectorAll("[data-motion]").forEach(button=>button.addEventListener("click",()=>{
 motion=button.dataset.motion;document.querySelectorAll("[data-motion]").forEach(item=>item.classList.toggle("active",item===button));
 document.getElementById("motionHint").textContent=motion==="idle"?"Idle: subtle breathing and a calm stance.":motion==="walk"?"Walk: steady steps with natural arm swing.":"Run: faster strides and stronger body movement.";
}));
document.getElementById("turnControl").addEventListener("input",event=>document.getElementById("turnValue").textContent=event.target.value+"°");
window.addEventListener("resize",resize);document.addEventListener("visibilitychange",()=>{if(document.hidden&&recording&&recorder&&recorder.state!=="inactive")recorder.stop()});
try{init()}catch(e){console.error(e);loadingLabel.textContent="SCENE FAILED TO LOAD — CHECK INTERNET AND RELOAD";statusLabel.textContent="LOAD ERROR"}