import * as THREE from "three";
import { RoundedBoxGeometry } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/geometries/RoundedBoxGeometry.js";
const host=document.getElementById("sceneHost"),loadingLabel=document.getElementById("loadingLabel"),statusLabel=document.getElementById("sceneStatus"),timeReadout=document.getElementById("timeReadout");
const playButton=document.getElementById("playButton"),resetButton=document.getElementById("resetButton"),recordButton=document.getElementById("recordButton"),recordHint=document.getElementById("recordHint");
const pushControl=document.getElementById("pushControl"),fogControl=document.getElementById("fogControl");
let scene,camera,renderer,hero,headPivot,armPivots=[],legPivots=[],running=true,elapsed=0,recording=false,recorder=null,recordTimer=null,motion="idle";const clock=new THREE.Clock();
function mat(color,roughness=.85,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
function box(parent,size,pos,m){const o=new THREE.Mesh(new THREE.BoxGeometry(...size),m);o.position.set(...pos);o.castShadow=true;parent.add(o);return o}
function softBox(parent,size,pos,m,r=.07){const g=new RoundedBoxGeometry(size[0],size[1],size[2],3,r);const o=new THREE.Mesh(g,m);o.position.set(...pos);o.castShadow=true;parent.add(o);return o}
function orb(parent,pos,scale,m){const o=new THREE.Mesh(new THREE.SphereGeometry(1,12,10),m);o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;parent.add(o);return o}
function rod(parent,a,b,r,m){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(end,start);const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(start).add(end).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());parent.add(o);return o}
function buildHero(){
 hero=new THREE.Group();
 const skin=mat("#efbd91"),hoodie=mat("#171820"),hoodieEdge=mat("#292b35"),pants=mat("#242631"),shoe=mat("#e8e8ed"),sole=mat("#aeb2bd"),hair=mat("#211a1a"),hairHi=mat("#302626"),eye=mat("#100e12"),white=mat("#fffaf2"),stringMat=mat("#dedde2");
 // Oversized rounded-square head and messy layered hair
 headPivot=new THREE.Group();headPivot.position.set(0,2.02,0);hero.add(headPivot);
 softBox(headPivot,[.94,.92,.82],[0,.43,0],skin,.13);
 // ears
 softBox(headPivot,[.16,.25,.2],[-.5,.42,0],skin,.07);softBox(headPivot,[.16,.25,.2],[.5,.42,0],skin,.07);
 // Hair cap and side volume, with individual swept clumps
 orb(headPivot,[0,.91,-.015],[.53,.29,.47],hair);
 orb(headPivot,[-.35,.78,.03],[.23,.32,.39],hair);
 orb(headPivot,[.35,.78,.03],[.23,.32,.39],hair);
 const locks=[
  [-.39,1.02,.18,.22,.19,.22],[-.18,1.14,.23,.24,.2,.24],[.08,1.16,.18,.22,.2,.23],[.31,1.06,.17,.23,.19,.22],
  [-.48,.83,.25,.23,.2,.22],[-.25,.91,.36,.22,.2,.23],[.02,.94,.38,.23,.2,.22],[.28,.9,.34,.22,.2,.22],[.47,.82,.22,.2,.18,.22],
  [-.36,.62,.38,.2,.19,.22],[-.08,.72,.42,.22,.18,.2],[.2,.69,.39,.22,.2,.2],[.42,.65,.3,.18,.18,.2]
 ];
 for(let i=0;i<locks.length;i++){const v=locks[i];orb(headPivot,[v[0],v[1],v[2]],[v[3],v[4],v[5]],i%3===0?hairHi:hair)}
 // Front fringe falls over the forehead
 for(const v of [[-.32,.68,.48],[-.12,.73,.51],[.1,.7,.51],[.3,.67,.47]]){const tuft=new THREE.Mesh(new THREE.ConeGeometry(.16,.34,7),hair);tuft.position.set(v[0],v[1],v[2]);tuft.rotation.z=(v[0]*-1.2);tuft.rotation.x=-.22;headPivot.add(tuft)}
 // Face: large oval eyes and a friendly open smile
 orb(headPivot,[-.2,.43,.421],[.065,.105,.035],eye);orb(headPivot,[.2,.43,.421],[.065,.105,.035],eye);
 orb(headPivot,[-.215,.47,.45],[.018,.025,.012],white);orb(headPivot,[.185,.47,.45],[.018,.025,.012],white);
 orb(headPivot,[0,.19,.43],[.19,.105,.035],eye);
 softBox(headPivot,[.24,.045,.018],[0,.245,.455],white,.018);
 // Hoodie body, hood and front pocket
 softBox(hero,[1.08,1.08,.58],[0,1.39,0],hoodie,.11);
 softBox(hero,[.66,.48,.22],[0,1.95,-.25],hoodieEdge,.12);
 softBox(hero,[.78,.22,.08],[0,1.02,.31],hoodieEdge,.06);
 // Hoodie chest mark and drawstrings
 softBox(hero,[.19,.19,.035],[.31,1.58,.305],white,.025);
 softBox(hero,[.105,.105,.045],[.31,1.58,.33],hoodie,.015);
 rod(hero,[-.12,1.83,.31],[-.12,1.43,.32],.018,stringMat);
 rod(hero,[.08,1.83,.31],[.08,1.43,.32],.018,stringMat);
 softBox(hero,[-.0+0.045,.09,.045],[-.12,1.4,.32],stringMat,.015);
 softBox(hero,[.045,.09,.045],[.08,1.4,.32],stringMat,.015);
 // Separate block arms with hoodie sleeves and skin hands
 armPivots=[];legPivots=[];
 for(const side of [-1,1]){
   const arm=new THREE.Group();arm.position.set(side*.73,1.82,0);hero.add(arm);
   softBox(arm,[.42,.83,.52],[0,-.39,0],hoodie,.09);
   softBox(arm,[.42,.23,.52],[0,-.88,.015],skin,.055);
   armPivots.push(arm);
   const leg=new THREE.Group();leg.position.set(side*.27,.86,0);hero.add(leg);
   softBox(leg,[.47,.88,.53],[0,-.42,0],pants,.055);
   // subtle stitched cargo pocket
   softBox(leg,[.29,.25,.025],[0,-.42,.277],hoodieEdge,.025);
   softBox(leg,[.31,.045,.03],[0,-.29,.295],hoodieEdge,.018);
   softBox(leg,[.5,.19,.67],[0,-.91,.08],shoe,.065);
   softBox(leg,[.51,.07,.68],[0,-1.015,.08],sole,.025);
   legPivots.push(leg);
 }
 scene.add(hero);
}}