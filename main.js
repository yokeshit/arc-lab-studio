import * as THREE from "three";
const host=document.getElementById("sceneHost"),loadingLabel=document.getElementById("loadingLabel"),statusLabel=document.getElementById("sceneStatus"),timeReadout=document.getElementById("timeReadout");
const playButton=document.getElementById("playButton"),resetButton=document.getElementById("resetButton"),recordButton=document.getElementById("recordButton"),recordHint=document.getElementById("recordHint");
const pushControl=document.getElementById("pushControl"),fogControl=document.getElementById("fogControl");
let scene,camera,renderer,hero,running=true,elapsed=0,recording=false,recorder=null,recordTimer=null;const clock=new THREE.Clock();
function mat(color,roughness=.85,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function box(parent,size,pos,m){const o=new THREE.Mesh(new THREE.BoxGeometry(...size),m);o.position.set(...pos);o.castShadow=true;parent.add(o);return o}
function buildHero(){
 hero=new THREE.Group();const dark=mat("#17142b"),coat=mat("#29234a"),skin=mat("#b8a18f"),silver=mat("#aeb8d4",.38,.2);
 box(hero,[.72,.92,.42],[0,1.18,0],coat);box(hero,[.5,.52,.46],[0,1.93,0],skin);box(hero,[.55,.17,.5],[0,2.22,0],dark);
 box(hero,[.17,.12,.06],[-.12,1.98,.24],silver);box(hero,[.17,.12,.06],[.12,1.98,.24],silver);
 const a=box(hero,[.2,.78,.22],[-.48,1.23,0],coat),b=box(hero,[.2,.78,.22],[.48,1.23,0],coat);
 box(hero,[.25,.78,.28],[-.2,.39,0],dark);box(hero,[.25,.78,.28],[.2,.39,0],dark);hero.userData.arms=[a,b];scene.add(hero);
}
function resize(){if(!renderer||!camera)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color("#0a0416");scene.fog=new THREE.FogExp2("#0a0416",.055);
 camera=new THREE.PerspectiveCamera(38,1,.1,80);camera.position.set(0,3.1,9.8);camera.lookAt(0,1.25,0);
 renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;host.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight("#8c91c9","#12091f",1.65));const key=new THREE.DirectionalLight("#c7c9ee",2.1);key.position.set(-3,6,5);scene.add(key);
 const rim=new THREE.PointLight("#5548c8",15,12);rim.position.set(2.8,3.1,-2);scene.add(rim);const ember=new THREE.PointLight("#a74133",4,8);ember.position.set(-3,1.2,1);scene.add(ember);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(50,50),mat("#100a20"));floor.rotation.x=-Math.PI/2;floor.position.y=-.03;scene.add(floor);
 const grid=new THREE.GridHelper(28,28,"#282052","#17132d");grid.position.y=.005;scene.add(grid);
 const pillarMat=mat("#1b1538");for(let i=-3;i<=3;i++){if(i===0)continue;const h=2.5+(Math.abs(i)%2)*1.2,p=new THREE.Mesh(new THREE.BoxGeometry(.55,h,.55),pillarMat);p.position.set(i*1.45,h/2,-2.8-(Math.abs(i)%2));scene.add(p)}
 buildHero();resize();loadingLabel.style.display="none";statusLabel.textContent="WORLD ONLINE";animate();
}
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(running)elapsed+=dt;const t=elapsed,push=Number(pushControl.value)/100;
 camera.position.z=10.5-push*2.3-Math.min(t/24,1)*.4;camera.position.y=3.08+Math.sin(t*.65)*.035;camera.lookAt(0,1.2,0);
 if(hero){hero.position.y=Math.sin(t*1.7)*.035;hero.rotation.y=Math.sin(t*.32)*.035;hero.userData.arms[0].rotation.z=Math.sin(t*1.4)*.025;hero.userData.arms[1].rotation.z=-Math.sin(t*1.4)*.025}
 scene.fog.density=.018+(Number(fogControl.value)/100)*.055;renderer.render(scene,camera);
 timeReadout.textContent="00:"+String(Math.floor(elapsed)%60).padStart(2,"0");
}
playButton.addEventListener("click",()=>{running=!running;playButton.textContent=running?"Ⅱ   Pause scene":"▶   Play scene";statusLabel.textContent=running?"WORLD ONLINE":"SCENE PAUSED"});
resetButton.addEventListener("click",()=>{elapsed=0;pushControl.value="48";fogControl.value="65";document.getElementById("pushValue").textContent="48%";document.getElementById("fogValue").textContent="65%"});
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
window.addEventListener("resize",resize);document.addEventListener("visibilitychange",()=>{if(document.hidden&&recording&&recorder&&recorder.state!=="inactive")recorder.stop()});
try{init()}catch(e){console.error(e);loadingLabel.textContent="SCENE FAILED TO LOAD — CHECK INTERNET AND RELOAD";statusLabel.textContent="LOAD ERROR"}