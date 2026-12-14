(function(root){
 'use strict';
 // Residents choose their own timetable; the city save remains the source of truth.
 function create({index,home,job,school,shop,route,speed=.55}){
  const occupation=index%5===0&&school?'student':job?'worker':'resident';
  const shift=index%7*5-15;
  let site=home,goal=null,path=[],leg=0,failed=null;
  const position={...home.position};let yaw=0;
  const desired=minute=>{
   const time=((minute-shift)%1440+1440)%1440;
   if(occupation==='student'&&time>=450&&time<900)return school;
   if(occupation==='worker'&&time>=465&&time<1020)return job;
   if(shop&&time>=1080&&time<1170)return shop;
   return home;
  };
  return {position,occupation,get visible(){return path.length>0;},get destination(){return goal?.kind||site.kind;},get yaw(){return yaw;},desired,
   step(minute,dt){
    const next=desired(minute);
    if(!path.length&&next!==site&&failed!==next){
     const nodes=route(site.node,next.node);
     if(nodes===null)return; // A bounded city routing queue may still be working.
     if(!nodes.length){failed=next;return;}
     failed=null;goal=next;path=[...nodes.map(p=>({...p})),{...next.position}];leg=0;
    }
    if(next===site)failed=null;
    let remaining=Math.max(0,Math.min(.25,dt))*speed;
    while(path.length&&remaining>0){
     const target=path[leg],dx=target.x-position.x,dz=target.z-position.z,d=Math.hypot(dx,dz);
     if(d>.0001)yaw=Math.atan2(dx,dz);
     if(d<=remaining){Object.assign(position,target);remaining-=d;leg++;if(leg>=path.length){site=goal;goal=null;path=[];}}
     else {position.x+=dx/d*remaining;position.z+=dz/d*remaining;remaining=0;}
    }
   }
  };
 }
 if(typeof module==='object'&&module.exports)module.exports={create};else root.CityDailyLife=Object.freeze({create});
})(globalThis);
