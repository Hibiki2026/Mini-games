(function(root){'use strict';
function demand(minute){const h=((minute%1440)+1440)%1440/60;const morning=Math.exp(-(((h-8)/1.35)**2)),evening=Math.exp(-(((h-18)/1.6)**2)),day=h>=6&&h<22?.80:.48;return Math.min(1,day+.28*Math.max(morning,evening));}
function shouldRun(serial,minute){return ((serial*37)%101)/101<demand(minute);}
const api={demand,shouldRun};if(typeof module==='object'&&module.exports)module.exports=api;else root.CityTrafficPolicy=Object.freeze(api);
})(globalThis);
