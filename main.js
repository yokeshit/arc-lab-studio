import * as THREE from "three";
import { RoundedBoxGeometry } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/geometries/RoundedBoxGeometry.js";

const host=document.getElementById("sceneHost");
const loadingLabel=document.getElementById("loadingLabel");
const statusLabel=document.getElementById("sceneStatus");
const timeReadout=document.getElementById("timeReadout");
const playButton=document.getElementById("playButton");
const resetButton=document.getElementById("resetButton");
const recordButton=document.getElementById("recordButton");
const recordHint=document.getElementById("recordHint");
const pushControl=document.getElementById("pushControl");
const fogControl=document.getElementById("fogControl");
const turnControl=document.getElementById("turnControl");
const moveTargetX=document.getElementById("moveTargetX");
const moveTargetZ=document.getElementById("moveTargetZ");
const moveDuration=document.getElementById("moveDuration");
const moveButton=document.getElementById("moveButton");
const stopMoveButton=document.getElementById("stopMoveButton");

let scene,camera,renderer,hero,headPivot,armPivots=[],legPivots=[],avatarMaterials={},faceParts={};
let characters=[],activeCharacter=null,nextCharacterId=1;
let running=true,elapsed=0,motion="idle",recorder=null,recordTimer=null,recording=false;
const clock=new THREE.Clock();

function material(color,roughness=.82,metalness=0){
 return new THREE.MeshStandardMaterial({color,roughness,metalness});
}
function softBox(parent,size,pos,mat,radius=.06){
 const geometry=new RoundedBoxGeometry(size[0],size[1],size[2],3,radius);
 const mesh=new THREE.Mesh(geometry,mat);
 mesh.position.set(pos[0],pos[1],pos[2]);
 mesh.castShadow=true;
 mesh.receiveShadow=true;
 parent.add(mesh);
 return mesh;
}
function orb(parent,pos,scale,mat){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),mat);
 mesh.position.set(...pos);
 mesh.scale.set(...scale);
 mesh.castShadow=true;
 parent.add(mesh);
 return mesh;
}
function rod(parent,a,b,radius,mat){
 const start=new THREE.Vector3(...a);
 const end=new THREE.Vector3(...b);
 const direction=new THREE.Vector3().subVectors(end,start);
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,direction.length(),8),mat);
 mesh.position.copy(start).add(end).multiplyScalar(.5);
 mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
 parent.add(mesh);
 return mesh;
}

function buildHero(){
 hero=new THREE.Group();
 const skin=material("#efbd91");
 const hoodie=material("#171820");
 const hoodieEdge=material("#292b35");
 const pants=material("#242631");
 const shoe=material("#e8e8ed");
 const sole=material("#aeb2bd");
 const hair=material("#211a1a");
 const hairHi=material("#302626");
 const eye=material("#100e12");
 const white=material("#fffaf2");
 const strings=material("#dedde2");
 avatarMaterials={skin,hoodie,hair,hairHi,pants,shoe};

 headPivot=new THREE.Group();
 headPivot.name="headPivot";
 headPivot.position.set(0,2.02,0);
 hero.add(headPivot);
 softBox(headPivot,[.94,.92,.82],[0,.43,0],skin,.13);
 softBox(headPivot,[.16,.25,.2],[-.5,.42,0],skin);
 softBox(headPivot,[.16,.25,.2],[.5,.42,0],skin);

 orb(headPivot,[0,.91,-.015],[.53,.29,.47],hair);
 orb(headPivot,[-.35,.78,.03],[.23,.32,.39],hair);
 orb(headPivot,[.35,.78,.03],[.23,.32,.39],hair);
 const locks=[
 [-.39,1.02,.18,.22,.19,.22],[-.18,1.14,.23,.24,.2,.24],[.08,1.16,.18,.22,.2,.23],[.31,1.06,.17,.23,.19,.22],
 [-.48,.83,.25,.23,.2,.22],[-.25,.91,.36,.22,.2,.23],[.02,.94,.38,.23,.2,.22],[.28,.9,.34,.22,.2,.22],[.47,.82,.22,.2,.18,.22],
 [-.36,.62,.38,.2,.19,.22],[-.08,.72,.42,.22,.18,.2],[.2,.69,.39,.22,.2,.2],[.42,.65,.3,.18,.18,.2]
 ];
 locks.forEach((v,i)=>orb(headPivot,[v[0],v[1],v[2]],[v[3],v[4],v[5]],i%3===0?hairHi:hair));
 [[-.32,.68,.48],[-.12,.73,.51],[.1,.7,.51],[.3,.67,.47]].forEach(v=>{
  const tuft=new THREE.Mesh(new THREE.ConeGeometry(.16,.34,7),hair);
  tuft.position.set(v[0],v[1],v[2]);
  tuft.rotation.z=-v[0]*1.2;
  tuft.rotation.x=-.22;
  headPivot.add(tuft);
 });
 faceParts.leftEye=orb(headPivot,[-.2,.43,.421],[.065,.105,.035],eye);
 faceParts.rightEye=orb(headPivot,[.2,.43,.421],[.065,.105,.035],eye);
 orb(headPivot,[-.215,.47,.45],[.018,.025,.012],white);
 orb(headPivot,[.185,.47,.45],[.018,.025,.012],white);
 faceParts.mouth=orb(headPivot,[0,.19,.43],[.19,.105,.035],eye);
 faceParts.mouth.name="faceMouth";
 faceParts.teeth=softBox(headPivot,[.24,.045,.018],[0,.245,.455],white,.018);
 faceParts.teeth.name="faceTeeth";
 faceParts.mouth.material=eye;

 softBox(hero,[1.08,1.08,.58],[0,1.39,0],hoodie,.11);
 softBox(hero,[.66,.48,.22],[0,1.95,-.25],hoodieEdge,.12);
 softBox(hero,[.78,.22,.08],[0,1.02,.31],hoodieEdge,.06);
 softBox(hero,[.19,.19,.035],[.31,1.58,.305],white,.025);
 softBox(hero,[.105,.105,.045],[.31,1.58,.33],hoodie,.015);
 rod(hero,[-.12,1.83,.31],[-.12,1.43,.32],.018,strings);
 rod(hero,[.08,1.83,.31],[.08,1.43,.32],.018,strings);
 softBox(hero,[.045,.09,.045],[-.12,1.4,.32],strings,.015);
 softBox(hero,[.045,.09,.045],[.08,1.4,.32],strings,.015);

 armPivots=[];
 legPivots=[];
 for(const side of [-1,1]){
  const arm=new THREE.Group();
  arm.name=side===-1?"armLeft":"armRight";
  arm.position.set(side*.73,1.82,0);
  hero.add(arm);
  softBox(arm,[.42,.83,.52],[0,-.39,0],hoodie,.09);
  softBox(arm,[.42,.23,.52],[0,-.88,.015],skin,.055);
  armPivots.push(arm);

  const leg=new THREE.Group();
  leg.name=side===-1?"legLeft":"legRight";
  leg.position.set(side*.27,.86,0);
  hero.add(leg);
  softBox(leg,[.47,.88,.53],[0,-.42,0],pants,.055);
  softBox(leg,[.29,.25,.025],[0,-.42,.277],hoodieEdge,.025);
  softBox(leg,[.31,.045,.03],[0,-.29,.295],hoodieEdge,.018);
  softBox(leg,[.5,.19,.67],[0,-.76,.08],shoe,.065);
  softBox(leg,[.51,.07,.68],[0,-.86,.08],sole,.025);
  legPivots.push(leg);
 }
 hero.name="arcCharacter";
 scene.add(hero);
}

function getCharacterParts(group,map){
 const get=name=>group.getObjectByName(name),materials={};
 Object.entries(avatarMaterials).forEach(([key,original])=>{materials[key]=map.get(original.uuid)});
 return {group,materials,head:get("headPivot"),arms:[get("armLeft"),get("armRight")],legs:[get("legLeft"),get("legRight")],face:{mouth:get("faceMouth"),teeth:get("faceTeeth")}};
}
function cloneCharacter(source,name){
 const group=source.group.clone(true),map=new Map();
 group.traverse(object=>{
  if(!object.isMesh)return;
  const copy=original=>{if(!map.has(original.uuid))map.set(original.uuid,original.clone());return map.get(original.uuid)};
  object.material=Array.isArray(object.material)?object.material.map(copy):copy(object.material);
 });
 const item=getCharacterParts(group,map);item.id=nextCharacterId++;item.name=name;item.expression=source.expression||"happy";item.motion="idle";group.name="arcCharacter-"+item.id;scene.add(group);return item;
}
function renderCharacterManager(){
 const list=document.getElementById("characterList");if(!list)return;list.innerHTML="";
 characters.forEach(item=>{
  const row=document.createElement("div");row.className="character-row"+(item===activeCharacter?" selected":"");
  const select=document.createElement("button");select.className="character-select";select.textContent=item.name;select.addEventListener("click",()=>selectCharacter(item.id));
  const motionSelect=document.createElement("select");motionSelect.className="character-motion";
  [["idle","Idle"],["walk","Walk"],["run","Run"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;motionSelect.append(option)});
  motionSelect.value=item.motion||"idle";motionSelect.addEventListener("change",()=>{item.motion=motionSelect.value});
  const remove=document.createElement("button");remove.className="character-delete";remove.textContent="×";remove.disabled=characters.length===1;remove.addEventListener("click",()=>deleteCharacter(item.id));
  row.append(select,motionSelect,remove);list.append(row);
 });
 document.getElementById("characterCount").textContent=characters.length+" / 4 CHARACTERS";
}
function registerFirstCharacter(){
 const map=new Map();Object.values(avatarMaterials).forEach(mat=>map.set(mat.uuid,mat));
 const item=getCharacterParts(hero,map);item.id=nextCharacterId++;item.name="Character 1";item.expression="happy";item.motion="idle";characters.push(item);activeCharacter=item;renderCharacterManager();
}
function layoutCharacters(){
 const gap=1.15,start=-(characters.length-1)*gap/2;characters.forEach((item,index)=>item.group.position.x=start+index*gap);
}
function selectCharacter(id){
 const item=characters.find(entry=>entry.id===id);if(!item)return;
 activeCharacter=item;hero=item.group;avatarMaterials=item.materials;headPivot=item.head;armPivots=item.arms;legPivots=item.legs;faceParts=item.face;
 turnControl.value=Math.round(THREE.MathUtils.radToDeg(hero.rotation.y));
 document.getElementById("characterNameInput").value=item.name;
 document.getElementById("characterX").value=item.group.position.x;
 document.getElementById("characterZ").value=item.group.position.z;
 document.getElementById("characterXValue").textContent=Number(item.group.position.x).toFixed(1);
 document.getElementById("characterZValue").textContent=Number(item.group.position.z).toFixed(1);
 ["skin","hair","hoodie","pants"].forEach(key=>{document.getElementById(key+"Select").value="#"+avatarMaterials[key].color.getHexString()});
 document.getElementById("expressionSelect").value=item.expression||"happy";
 renderCharacterManager();renderTimeline(item);
}
function addCharacter(){
 if(characters.length>=4){document.getElementById("characterManagerHint").textContent="Maximum 4 characters for smooth mobile performance.";return}
 const item=cloneCharacter(activeCharacter,"Character "+(characters.length+1));characters.push(item);layoutCharacters();selectCharacter(item.id);
 document.getElementById("characterManagerHint").textContent=item.name+" added. Customize it independently.";
}
function deleteCharacter(id){
 if(characters.length<=1)return;const index=characters.findIndex(item=>item.id===id);if(index<0)return;
 const [item]=characters.splice(index,1);scene.remove(item.group);
 item.group.traverse(object=>{if(object.isMesh){if(Array.isArray(object.material))object.material.forEach(mat=>mat.dispose());else object.material.dispose()}});
 layoutCharacters();if(activeCharacter===item)selectCharacter(characters[Math.max(0,index-1)].id);else renderCharacterManager();
 document.getElementById("characterManagerHint").textContent=item.name+" removed.";
}

function applyExpression(value){
 if(!faceParts.mouth)return;
 const mouth=faceParts.mouth;
 faceParts.teeth.visible=value==="happy";
 if(value==="happy"){mouth.position.y=.19;mouth.scale.set(.19,.105,.035);faceParts.teeth.position.y=.245}
 if(value==="neutral"){mouth.position.y=.2;mouth.scale.set(.13,.025,.025);faceParts.teeth.visible=false}
 if(value==="surprised"){mouth.position.y=.19;mouth.scale.set(.09,.14,.04);faceParts.teeth.visible=false}
 if(value==="angry"){mouth.position.y=.18;mouth.scale.set(.15,.035,.03);faceParts.teeth.visible=false}
}
function applyAvatarCustomization(){
 if(!avatarMaterials.skin)return;
 const skinColor=document.getElementById("skinSelect").value;
 const hairColor=document.getElementById("hairSelect").value;
 const hoodieColor=document.getElementById("hoodieSelect").value;
 const pantsColor=document.getElementById("pantsSelect").value;
 avatarMaterials.skin.color.set(skinColor);
 avatarMaterials.hair.color.set(hairColor);
 avatarMaterials.hairHi.color.set(hairColor);
 avatarMaterials.hoodie.color.set(hoodieColor);
 avatarMaterials.pants.color.set(pantsColor);
 Object.values(avatarMaterials).forEach(material=>{if(material){material.needsUpdate=true}});
 applyExpression(document.getElementById("expressionSelect").value);
 if(activeCharacter)activeCharacter.expression=document.getElementById("expressionSelect").value;
}
function resetAvatarCustomization(){
 document.getElementById("skinSelect").value="#efbd91";
 document.getElementById("hairSelect").value="#211a1a";
 document.getElementById("hoodieSelect").value="#171820";
 document.getElementById("pantsSelect").value="#242631";
 document.getElementById("expressionSelect").value="happy";
 applyAvatarCustomization();
}

function addWorld(){
 scene.background=new THREE.Color("#29243f");
 scene.fog=new THREE.FogExp2("#29243f",.018);
 scene.add(new THREE.HemisphereLight("#e1e4ff","#665b78",2.15));
 const key=new THREE.DirectionalLight("#fff0dc",2.5);
 key.position.set(-4,8,6);
 scene.add(key);
 const rim=new THREE.PointLight("#9388ff",22,18);
 rim.position.set(3,4,-3);
 scene.add(rim);

 const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),material("#343047"));
 floor.rotation.x=-Math.PI/2;
 floor.position.y=-.04;
 floor.receiveShadow=true;
 scene.add(floor);
 const grid=new THREE.GridHelper(32,32,"#8982ad","#5b5579");
 grid.position.y=-.025;
 scene.add(grid);

 const pillarMat=material("#514a6d");
 [[-4,0,-5],[4,0,-7],[-2.5,0,-9],[2.6,0,-11]].forEach((p,i)=>{
  const pillar=new THREE.Mesh(new THREE.BoxGeometry(.8,2.8+(i%2)*1.4,.8),pillarMat);
  pillar.position.set(p[0],1.4+(i%2)*.7,p[2]);
  pillar.castShadow=true;
  scene.add(pillar);
 });
}

function resize(){
 if(!renderer||!camera)return;
 const width=Math.max(1,host.clientWidth);
 const height=Math.max(1,host.clientHeight);
 renderer.setSize(width,height,false);
 camera.aspect=width/height;
 camera.updateProjectionMatrix();
}
function updateControls(){
 const push=Number(pushControl.value)/100;
 camera.position.z=8.4-push*2.4;
 camera.position.x=.18;
 camera.lookAt(0,1.65,0);
 scene.fog.density=.006+(Number(fogControl.value)/100)*.026;
 document.getElementById("pushValue").textContent=pushControl.value+"%";
 document.getElementById("fogValue").textContent=fogControl.value+"%";
 document.getElementById("turnValue").textContent=turnControl.value+"°";
}
function animate(){
 requestAnimationFrame(animate);
 const delta=Math.min(clock.getDelta(),.05);
 if(running)elapsed+=delta;
 const t=elapsed;
 characters.forEach((item,index)=>{
  if(item.movement&&running){
   const move=item.movement;
   move.progress=Math.min(1,move.progress+delta/move.duration);
   const p=move.progress;
   const eased=p*p*(3-2*p);
   item.group.position.x=THREE.MathUtils.lerp(move.fromX,move.toX,eased);
   item.group.position.z=THREE.MathUtils.lerp(move.fromZ,move.toZ,eased);
   if(p>=1){item.group.position.x=move.toX;item.group.position.z=move.toZ;item.movement=null;item.motion="idle";if(item.timelinePlaying){startNextTimelineStep(item)}else if(item===activeCharacter){document.getElementById("movementStatus").textContent="ARRIVED · IDLE";renderCharacterManager()}}
  }
  const currentMotion=item.movement?"walk":(item.motion||"idle");
  const speed=currentMotion==="run"?10:currentMotion==="walk"?5:1.7;
  const amount=currentMotion==="run"?.62:currentMotion==="walk"?.34:.018;
  const swing=Math.sin(t*speed+index*.35)*amount;
  item.group.position.y=currentMotion==="idle"?Math.sin(t*1.7+index*.3)*.025:Math.abs(Math.sin(t*speed*2+index*.3))*(currentMotion==="run"?.09:.035);
  if(item===activeCharacter&&!item.movement)item.group.rotation.y=Number(turnControl.value)*Math.PI/180;
  item.arms[0].rotation.x=swing;item.arms[1].rotation.x=-swing;
  item.legs[0].rotation.x=-swing*.8;item.legs[1].rotation.x=swing*.8;
  item.head.rotation.y=Math.sin(t*.8+index*.2)*.025;
 });
 timeReadout.textContent="00:"+String(Math.floor(elapsed)%60).padStart(2,"0");
 renderer.render(scene,camera);
}
function init(){
 try{
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(42,1,.1,100);
  camera.position.set(.18,3.1,6.1);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;
  renderer.shadowMap.enabled=false;
  host.insertBefore(renderer.domElement,loadingLabel);
  addWorld();
  buildHero();
  registerFirstCharacter();
  applyAvatarCustomization();
  resize();
  updateControls();
  loadingLabel.style.display="none";
  statusLabel.textContent="WORLD ONLINE";
  animate();
 }catch(error){
  console.error("ARC LAB scene initialization failed:",error);
  statusLabel.textContent="SCENE ERROR";
  loadingLabel.textContent="SCENE FAILED TO LOAD — REFRESH";
 }
}

playButton.addEventListener("click",()=>{
 running=!running;
 playButton.textContent=running?"Ⅱ  Pause scene":"▶  Play scene";
 if(running)clock.getDelta();
});
resetButton.addEventListener("click",()=>{
 elapsed=0;
 running=true;
 motion="idle";
 playButton.textContent="Ⅱ  Pause scene";
 pushControl.value="48";
 fogControl.value="40";
 turnControl.value="0";
 document.querySelectorAll("[data-motion]").forEach(button=>button.classList.toggle("active",button.dataset.motion==="idle"));
 updateControls();
});
pushControl.addEventListener("input",updateControls);
fogControl.addEventListener("input",updateControls);
turnControl.addEventListener("input",updateControls);
["skinSelect","hairSelect","hoodieSelect","pantsSelect","expressionSelect"].forEach(id=>{
 const control=document.getElementById(id);
 control.addEventListener("input",applyAvatarCustomization);
 control.addEventListener("change",applyAvatarCustomization);
});
document.getElementById("avatarReset").addEventListener("click",resetAvatarCustomization);
document.getElementById("addCharacterButton").addEventListener("click",addCharacter);
document.getElementById("characterNameInput").addEventListener("change",event=>{if(!activeCharacter)return;const name=event.target.value.trim();if(!name){event.target.value=activeCharacter.name;return}activeCharacter.name=name;renderCharacterManager()});
document.getElementById("characterX").addEventListener("input",event=>{if(!activeCharacter)return;activeCharacter.group.position.x=Number(event.target.value);document.getElementById("characterXValue").textContent=Number(event.target.value).toFixed(1)});
document.getElementById("characterZ").addEventListener("input",event=>{if(!activeCharacter)return;activeCharacter.group.position.z=Number(event.target.value);document.getElementById("characterZValue").textContent=Number(event.target.value).toFixed(1)});
function startCharacterMove(){
 if(!activeCharacter)return;
 const item=activeCharacter;
 running=true;
 playButton.textContent="Ⅱ  Pause scene";
 const fromX=item.group.position.x,fromZ=item.group.position.z;
 const toX=Number(moveTargetX.value),toZ=Number(moveTargetZ.value);
 const distance=Math.hypot(toX-fromX,toZ-fromZ);
 if(distance<.05){document.getElementById("movementStatus").textContent="ALREADY AT DESTINATION";return;}
 item.movement={fromX,fromZ,toX,toZ,duration:Number(moveDuration.value),progress:0};
 item.motion="walk";
 item.group.rotation.y=Math.atan2(toX-fromX,toZ-fromZ);
 document.getElementById("movementStatus").textContent="WALKING TO DESTINATION";
 document.getElementById("characterManagerHint").textContent=item.name+" is moving to the selected destination.";
 renderCharacterManager();
}
function stopCharacterMove(){if(!activeCharacter)return;activeCharacter.movement=null;activeCharacter.motion="idle";document.getElementById("movementStatus").textContent="MOVEMENT STOPPED";renderCharacterManager();}
function renderTimeline(item=activeCharacter){
 const steps=document.getElementById("timelineSteps");if(!steps||!item)return;
 const queue=item.timeline||[];
 document.getElementById("timelineCount").textContent=queue.length+" STEPS";
 steps.innerHTML="";
 if(!queue.length){const empty=document.createElement("p");empty.className="timeline-empty";empty.textContent="No movement steps yet.";steps.append(empty);return}
 queue.forEach((step,index)=>{const row=document.createElement("div");row.className="timeline-step";const label=document.createElement("span");label.textContent=(index+1)+". Move to X "+step.x.toFixed(1)+" · Z "+step.z.toFixed(1);const duration=document.createElement("small");duration.textContent=step.duration+" sec";row.append(label,duration);steps.append(row)});
}
function addTimelineStep(){
 if(!activeCharacter)return;
 const item=activeCharacter;item.timeline=item.timeline||[];
 item.timeline.push({x:Number(moveTargetX.value),z:Number(moveTargetZ.value),duration:Number(moveDuration.value)});
 renderTimeline(item);
 document.getElementById("movementStatus").textContent="STEP ADDED · "+item.timeline.length+" TOTAL";
}
function startNextTimelineStep(item){
 if(!item.timelinePlaying)return;
 if(item.timelineIndex>=item.timeline.length){
  item.timelinePlaying=false;item.motion="idle";
  if(item===activeCharacter){document.getElementById("movementStatus").textContent="TIMELINE COMPLETE";renderTimeline(item);renderCharacterManager()}
  return;
 }
 const step=item.timeline[item.timelineIndex++];
 const fromX=item.group.position.x,fromZ=item.group.position.z;
 const distance=Math.hypot(step.x-fromX,step.z-fromZ);
 if(distance<.05){startNextTimelineStep(item);return}
 item.group.rotation.y=Math.atan2(step.x-fromX,step.z-fromZ);
 item.movement={fromX,fromZ,toX:step.x,toZ:step.z,duration:step.duration,progress:0};
 item.motion="walk";
 if(item===activeCharacter)document.getElementById("movementStatus").textContent="TIMELINE · STEP "+item.timelineIndex+"/"+item.timeline.length;
}
function playCharacterTimeline(){
 if(!activeCharacter||!activeCharacter.timeline||!activeCharacter.timeline.length){document.getElementById("movementStatus").textContent="ADD A STEP FIRST";return}
 const item=activeCharacter;item.movement=null;item.timelinePlaying=true;item.timelineIndex=0;running=true;playButton.textContent="Ⅱ  Pause scene";startNextTimelineStep(item);
}
function clearCharacterTimeline(){
 if(!activeCharacter)return;
 activeCharacter.timeline=[];activeCharacter.timelinePlaying=false;activeCharacter.timelineIndex=0;activeCharacter.movement=null;activeCharacter.motion="idle";renderTimeline(activeCharacter);document.getElementById("movementStatus").textContent="TIMELINE CLEARED";
}

moveButton.addEventListener("click",startCharacterMove);
stopMoveButton.addEventListener("click",stopCharacterMove);
document.getElementById("addTimelineStep").addEventListener("click",addTimelineStep);
document.getElementById("playTimeline").addEventListener("click",playCharacterTimeline);
document.getElementById("clearTimeline").addEventListener("click",clearCharacterTimeline);
moveTargetX.addEventListener("input",()=>document.getElementById("targetXValue").textContent=Number(moveTargetX.value).toFixed(1));
moveTargetZ.addEventListener("input",()=>document.getElementById("targetZValue").textContent=Number(moveTargetZ.value).toFixed(1));
moveDuration.addEventListener("input",()=>document.getElementById("durationValue").textContent=moveDuration.value+" sec");
document.querySelectorAll("[data-motion]").forEach(button=>{
 button.addEventListener("click",()=>{
  motion=button.dataset.motion;
  if(activeCharacter){activeCharacter.motion=motion;renderCharacterManager()}
  document.querySelectorAll("[data-motion]").forEach(item=>item.classList.toggle("active",item===button));
  document.getElementById("motionHint").textContent=motion==="idle"?"Idle: subtle breathing and a calm stance.":motion==="walk"?"Walk: steady steps with natural arm swing.":"Run: faster strides and stronger body movement.";
 });
});
recordButton.addEventListener("click",()=>{
 if(!renderer||recording)return;
 if(!renderer.domElement.captureStream||!window.MediaRecorder){
  recordHint.textContent="Video recording is not supported by this browser.";
  return;
 }
 const stream=renderer.domElement.captureStream(30);
 const mimeType=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(type=>MediaRecorder.isTypeSupported(type));
 try{
  recorder=new MediaRecorder(stream,mimeType?{mimeType}:undefined);
  const chunks=[];
  recorder.ondataavailable=event=>{if(event.data&&event.data.size)chunks.push(event.data)};
  recorder.onstop=()=>{
   const blob=new Blob(chunks,{type:recorder.mimeType||"video/webm"});
   const url=URL.createObjectURL(blob);
   const link=document.createElement("a");
   link.href=url;
   link.download="arc-lab-scene.webm";
   link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1500);
   recordHint.textContent="Your 10-second scene has been exported.";
   recordButton.disabled=false;
   recordButton.innerHTML='<span class="record-dot"></span> Record 10-second scene';
   recording=false;
   stream.getTracks().forEach(track=>track.stop());
  };
  recording=true;
  recordButton.disabled=true;
  recordButton.textContent="Recording scene...";
  recordHint.textContent="Keep this tab open while the scene records.";
  recorder.start();
  recordTimer=setTimeout(()=>{if(recorder&&recorder.state!=="inactive")recorder.stop()},10000);
 }catch(error){
  console.error("Recording failed:",error);
  recordHint.textContent="Recording could not start on this browser.";
  recording=false;
  recordButton.disabled=false;
 }
});
window.addEventListener("resize",resize);
document.addEventListener("visibilitychange",()=>{if(document.hidden&&running)clock.getDelta()});
init();
