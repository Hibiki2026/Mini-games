export function crashVisuals(T,scene){
const limit=48,states=Array.from({length:limit},()=>({life:0})),geometry=new T.BoxGeometry(1,1,1),material=new T.MeshStandardMaterial({color:0x778d99,roughness:.45}),mesh=new T.InstancedMesh(geometry,material,limit),dummy=new T.Object3D();mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);let cursor=0;
function hit(body,world,speed){if(speed<9)return;const model=body.model||body;model.updateMatrixWorld(true);const point=model.worldToLocal(new T.Vector3(world.x,.8,world.z)),w=body.spec?.w||1.8,l=body.spec?.l||4;
 if(!body.cracked){const vertices=[],side=Math.abs(point.x)>w*.35;for(let i=0;i<9;i++){const a=i*2.4,r=.12+(i%4)*.055,x=Math.max(-w*.4,Math.min(w*.4,point.x)),z=side?point.z:l*.17;vertices.push(x,1.07,z,x+Math.cos(a)*r,1.07+Math.sin(a)*r,z+.03);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));const cracks=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xdde9e8,transparent:true,opacity:.75}));model.add(cracks);body.cracked=cracks;}
 if(speed<14)return;
 const anchors=body.anchors||[];for(const a of anchors){if(!a.part.visible||a.home.distanceTo(point)>1.1)continue;a.part.visible=false;}
 const n=Math.min(10,Math.floor(speed*.35));for(let i=0;i<n;i++){const s=states[cursor++%limit],angle=i*2.4;Object.assign(s,{x:world.x,y:.7,z:world.z,vx:Math.cos(angle)*2,vy:2+i%3,vz:Math.sin(angle)*2,spin:angle,life:1.8,size:.08+i%3*.06});}
}
function reset(body){if(body.cracked){body.cracked.geometry.dispose();body.cracked.material.dispose();body.cracked.removeFromParent();delete body.cracked;}for(const a of body.anchors||[])a.part.visible=true;}
function update(dt){let count=0;for(const s of states){if(s.life<=0)continue;s.life-=dt;s.vy-=9.81*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(s.y<.06){s.y=.06;s.vy=Math.abs(s.vy)*.2;s.vx*=.9;s.vz*=.9;}dummy.position.set(s.x,s.y,s.z);dummy.rotation.set(s.spin+s.life*4,s.spin,0);dummy.scale.set(s.size,s.size*.4,s.size*1.8);dummy.updateMatrix();mesh.setMatrixAt(count++,dummy.matrix);}mesh.count=count;mesh.instanceMatrix.needsUpdate=true;}
return {hit,reset,update,dispose(){mesh.dispose();geometry.dispose();material.dispose();scene.remove(mesh);}};
}
