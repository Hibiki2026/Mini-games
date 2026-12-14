// Competitive hot streaks. Time is simulation time, so pausing never consumes a boost.
(function(root){
  'use strict';
  function create(){
    const streak=[0,0],skill=[0,0],until=[0,0];
    const hot=(side,time)=>until[side]>time;
    function charge(side,time,n){
      const was=hot(side,time);skill[side]=Math.min(5,skill[side]+n);
      if(skill[side]>=5){until[side]=time+12;skill[side]=0;}
      return !was&&hot(side,time);
    }
    return Object.freeze({
      hot,power:(side,time)=>hot(side,time)?1.12:1,
      point(side,time){streak[side]++;streak[1-side]=0;skill[1-side]=Math.max(0,skill[1-side]-1);return charge(side,time,streak[side]>=3?5:1);},
      skill:(side,time)=>charge(side,time,1),
      reset(){streak.fill(0);skill.fill(0);until.fill(0);}
    });
  }
  if(typeof module==='object'&&module.exports)module.exports={create};
  else root.GameForm=Object.freeze({create});
})(globalThis);
