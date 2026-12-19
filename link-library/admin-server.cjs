"use strict";
const http=require("node:http"),crypto=require("node:crypto");
const origin=process.env.FRONTEND_ORIGIN||"https://link-library-xkwa.onrender.com";
const announcementOrigin=process.env.ANNOUNCEMENTS_ADMIN_ORIGIN||"https://n-gzounlnqi5mzq2zqbtasdmbur5rgi6hr22iumdy-0lu-script.googleusercontent.com";
const repo=process.env.CATALOG_REPO||"",branch=process.env.CATALOG_BRANCH||"main",path=process.env.CATALOG_PATH||"catalog.json",token=process.env.CATALOG_TOKEN||"",password=process.env.ADMIN_PASSWORD||"";
const configured=()=>/^[\w.-]+\/[\w.-]+$/.test(repo)&&!!token&&!!password&&!!branch&&!!path;
const sessionKey=crypto.randomBytes(32),failures=new Map(),globalFailures={count:0,until:0};
const sha=s=>crypto.createHash("sha256").update(s).digest(),sign=s=>crypto.createHmac("sha256",sessionKey).update(s).digest("base64url");
const same=(a,b)=>crypto.timingSafeEqual(sha(String(a)),sha(String(b)));
function session(scope){const data=Buffer.from(JSON.stringify({scope,exp:Date.now()+8*60*60*1000,nonce:crypto.randomBytes(16).toString("hex")})).toString("base64url");return data+"."+sign(data)}
function admin(req,scope="library"){const t=(req.headers.authorization||"").replace(/^Bearer /,"");if(t.length>512)return false;const [data,sig,...rest]=t.split(".");if(!data||!sig||rest.length||!same(sig,sign(data)))return false;try{const s=JSON.parse(Buffer.from(data,"base64url"));return s.exp>Date.now()&&(s.scope==="library"||s.scope===scope)}catch{return false}}
function reply(req,res,status,body,allowedOrigin=origin){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin",...(req.headers.origin===allowedOrigin?{"Access-Control-Allow-Origin":allowedOrigin,"Access-Control-Allow-Methods":"GET,POST,PUT,OPTIONS","Access-Control-Allow-Headers":"Content-Type,Authorization"}:{})});res.end(JSON.stringify(body))}
async function read(req){const chunks=[];let n=0;for await(const c of req){n+=c.length;if(n>2*1024*1024)throw Object.assign(Error("データが大きすぎます"),{status:413});chunks.push(c)}try{return JSON.parse(Buffer.concat(chunks).toString("utf8"))}catch{throw Object.assign(Error("JSONが不正です"),{status:400})}}
const clip=(s,n)=>typeof s==="string"?s.trim().slice(0,n):"";
function clean(raw){if(!raw||!Array.isArray(raw.items)||!Array.isArray(raw.folders)||raw.items.length>2500||raw.folders.length>500)throw Error("作品またはフォルダの形式が不正です");const folders=[],fids=new Set(),ids=new Set(),keys=new Set();for(const x of raw.folders){const id=clip(x?.id,100),name=clip(x?.name,80);if(!id||!name||fids.has(id))throw Error("フォルダが不正です");fids.add(id);folders.push({id,name,created:Number(x.created)||Date.now()})}const items=[];for(const x of raw.items){const id=clip(x?.id,100),title=clip(x?.title,160);if(!id||!title||ids.has(id)||!Array.isArray(x.links)||!x.links.length||x.links.length>100)throw Error("作品が不正です");ids.add(id);const links=[];for(const l of x.links){const u=new URL(clip(l?.url,4096));if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error("URLが不正です");const key=(u.hostname==="padlet.com"||u.hostname.endsWith(".padlet.com"))&&/\/wish\/[^/]+\/?$/.test(u.pathname)?u.origin+u.pathname.replace(/\/$/,""):u.href;if(keys.has(key))throw Error("同じURLが重複しています");keys.add(key);links.push({url:u.href,room:clip(l.room,100)||u.hostname})}items.push({id,title,url:links[0].url,links,folder:fids.has(x.folder)?x.folder:"",genre:clip(x.genre,60)||"未分類",memo:clip(x.memo,5000),created:Number(x.created)||Date.now()})}return{items,folders,categories:[...new Set([...(Array.isArray(raw.categories)?raw.categories.slice(0,500).map(x=>clip(x,60)):[]),...items.map(x=>x.genre)].filter(x=>x&&x!=="未分類"))]}}
const endpoint=()=> "https://api.github.com/repos/"+repo+"/contents/"+path.split("/").map(encodeURIComponent).join("/");
async function gh(method,body){const res=await fetch(endpoint()+(method==="GET"?"?ref="+encodeURIComponent(branch):""),{method,headers:{"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","User-Agent":"link-library-admin","X-GitHub-Api-Version":"2022-11-28",...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});let data={};try{data=await res.json()}catch{}return{status:res.status,data}}
async function catalog(){const r=await gh("GET");if(r.status===404){const check=await fetch("https://api.github.com/repos/"+repo+"/branches/"+encodeURIComponent(branch),{headers:{"Authorization":"Bearer "+token,"User-Agent":"link-library-admin","Accept":"application/vnd.github+json"},signal:AbortSignal.timeout(10000)});if(!check.ok)throw Object.assign(Error("保存先リポジトリまたはブランチを確認してください"),{status:503});return{catalog:{items:[],folders:[],categories:[]},revision:null}}if(r.status!==200||typeof r.data.content!=="string")throw Object.assign(Error("保存先を読み込めません"),{status:503});return{catalog:clean(JSON.parse(Buffer.from(r.data.content,"base64").toString("utf8"))),revision:r.data.sha}}
function limited(ip){const now=Date.now();for(const [k,v] of failures)if(v.until<now)failures.delete(k);if(globalFailures.until<now){globalFailures.count=0;globalFailures.until=now+15*60*1000}let r=failures.get(ip);if(!r){r={count:0,until:now+15*60*1000};failures.set(ip,r)}return{blocked:r.count>=8||globalFailures.count>=60,fail(){r.count++;globalFailures.count++},clear(){failures.delete(ip)}}}
async function login(req,res,scope,allowedOrigin){
 const respond=(status,body)=>reply(req,res,status,body,allowedOrigin);
 if(!password)return respond(503,{error:"管理者パスワードの設定が必要です"});
 const ip=String(req.headers["x-forwarded-for"]||req.socket.remoteAddress).split(",").pop().trim(),lim=limited(ip);
 if(lim.blocked)return respond(429,{error:"試行回数の上限です。15分後に再試行してください"});
 const b=await read(req);
 if(typeof b?.password!=="string"||b.password.length>1024||!same(b.password,password)){
   lim.fail();return respond(401,{error:"管理者パスワードが違います"});
 }
 lim.clear();
 return respond(200,{token:session(scope),expiresAt:Date.now()+8*60*60*1000,shared:configured()});
}
const {createAnnouncements,githubStore}=require("../link-library-server/announcement-service.cjs");
const announcementStore=githubStore({
  repo:process.env.ANNOUNCEMENTS_REPO,branch:process.env.ANNOUNCEMENTS_BRANCH||"main",token:process.env.ANNOUNCEMENTS_TOKEN,
});
const messageDeployment="https://script.google.com/macros/s/AKfycbxD3VZU0S6O2QhTghJzE8WXEXtoneYEYi0YTb7l0MOFIhtwCkZCNZJLKZSatt06qn4BbA/exec";
async function readMessageScript(payload){
 const signal=AbortSignal.timeout(18000);
 let response=await fetch(messageDeployment,{
  method:"POST",redirect:"manual",signal,headers:{"Content-Type":"application/json"},
  body:JSON.stringify(payload),
 });
 if(response.status===302||response.status===303){
  const target=new URL(response.headers.get("location"));
  if(target.origin!=="https://script.googleusercontent.com")throw Error("Unexpected Apps Script redirect");
  response=await fetch(target,{redirect:"error",signal});
 }
 if(!response.ok)throw Error("Apps Script unavailable");
 return response.json();
}
const siteControlCache=new Map(),siteControlPending=new Map(),controlSites=new Set(["mini","workshop","unity","library"]);
async function getSiteControl(site){
 const old=siteControlCache.get(site);if(old&&Date.now()-old.at<12000)return old.data;
 if(siteControlPending.has(site))return siteControlPending.get(site);
 const task=(async()=>{try{
  const result=await readMessageScript({action:"public-site-control",site});
  if(result.ok!==true||result.site!==site||typeof result.paused!=="boolean"||typeof result.onlinePaused!=="boolean"||typeof result.message!=="string")throw Error("Invalid control data");
  const data={site,paused:result.paused,onlinePaused:result.onlinePaused,message:result.message};siteControlCache.set(site,{at:Date.now(),data});return data;
 }catch(e){if(old)return old.data;throw e;}finally{siteControlPending.delete(site)}})();
 siteControlPending.set(site,task);return task;
}
async function publicSiteControl(req,res,url){
 const site=url.searchParams.get("site");let status=200,data;
 if(req.method!=="GET"||!controlSites.has(site)){status=400;data={error:"invalid request"}}
 else try{data=await getSiteControl(site)}catch{status=503;data={error:"status unavailable"}}
 res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Access-Control-Allow-Origin":"*","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(JSON.stringify(data));
}
let appsScriptAnnouncementsReady=false;
async function loadPublicAnnouncements(site){
 const result=await readMessageScript({action:"public-announcements",site});
 // Older deployments return {ok:false} for actions they don't recognize.
 if(result.ok===false){appsScriptAnnouncementsReady=false;return null;}
 if(result.ok!==true||result.site!==site||!Array.isArray(result.items))throw Error("Invalid announcement feed");
 appsScriptAnnouncementsReady=true;
 return result.items.map(({id,title,body,publishedAt})=>({id,title,body,publishedAt}));
}
let activeGrantChecks=0;
async function announcementAdmin(req){
 if(admin(req,"announcements"))return true;
 const match=/^AnnouncementGrant ([a-f0-9]{64})$/.exec(req.headers.authorization||"");
 if(!match||req.headers.origin!==announcementOrigin)return false;
 const ip=String(req.headers["x-forwarded-for"]||req.socket.remoteAddress).split(",").pop().trim();
 const limiter=limited(ip);
 if(limiter.blocked||activeGrantChecks>=6)throw Object.assign(Error("配信認証が混み合っています。少し待ってお試しください"),{status:429});
 activeGrantChecks++;
 try{
  const result=await readMessageScript({action:"redeem-announcement-grant",grant:match[1]});
  if(typeof result.ok!=="boolean")throw Error("Invalid verification response");
  if(!result.ok)limiter.fail();
  return result.ok;
 }catch{
  throw Object.assign(Error("配信認証と通信できません。管理画面の更新を確認して、再試行してください"),{status:503});
 }finally{
  activeGrantChecks--;
 }
}
const announcements=createAnnouncements({admin:announcementAdmin,read,adminOrigin:origin,announcementOrigin,store:announcementStore,loadPublicAnnouncements});
http.createServer(async(req,res)=>{try{const url=new URL(req.url,"http://localhost"),p=url.pathname,m=req.method;
if(p==="/site-status")return await publicSiteControl(req,res,url);
if(p==="/admin/announcements/login"){
 if(req.headers.origin!==announcementOrigin)return reply(req,res,403,{error:"許可されていない接続元です"});
 if(m==="OPTIONS")return reply(req,res,200,{},announcementOrigin);
 if(m!=="POST")return reply(req,res,405,{error:"この操作は使えません"},announcementOrigin);
 try{return await login(req,res,"announcements",announcementOrigin)}
 catch(e){return reply(req,res,e.status||503,{error:e.status?e.message:"認証サーバーと通信できません"},announcementOrigin)}
}
if(p==="/announcements"||p==="/admin/announcements")return await announcements(req,res,url);if(req.headers.origin&&req.headers.origin!==origin)return reply(req,res,403,{error:"許可されていない接続元です"});if(m==="OPTIONS")return reply(req,res,200,{});if(p==="/health"&&m==="GET")return reply(req,res,200,{configured:configured(),loginReady:!!password,announcementsConfigured:announcementStore.ready||appsScriptAnnouncementsReady});if(p==="/login"&&m==="POST")return await login(req,res,"library",origin);if(p==="/session"&&m==="GET")return reply(req,res,admin(req)?200:401,{admin:admin(req)});if(!configured())return reply(req,res,503,{error:"共有保存先の設定が必要です"});if(p==="/catalog"&&m==="GET")return reply(req,res,200,await catalog());
if(p==="/catalog"&&m==="PUT"){if(!admin(req))return reply(req,res,401,{error:"管理者ログインが必要です"});const b=await read(req);let data;try{data=clean(b.catalog)}catch(e){return reply(req,res,400,{error:"登録データが不正です: "+e.message})}const current=await catalog();if(current.revision!==b.revision)return reply(req,res,409,{error:"他の編集が先に保存されました。再読み込みしてください"});const encoded=Buffer.from(JSON.stringify(data,null,2),"utf8");if(encoded.length>700000)return reply(req,res,413,{error:"保存容量の上限を超えています"});const result=await gh("PUT",{message:"Update Link Library catalog",content:encoded.toString("base64"),branch,...(current.revision?{sha:current.revision}:{})});if(result.status!==200&&result.status!==201)return reply(req,res,result.status===409||result.status===422?409:503,{error:"保存できませんでした。保存先の権限と状態を確認してください"});return reply(req,res,200,{catalog:data,revision:result.data.content.sha})}
return reply(req,res,404,{error:"Not found"})}catch(e){return reply(req,res,e.status||503,{error:e.status?e.message:"保存先との通信に失敗しました"})}}).listen(Number(process.env.PORT)||10000,"0.0.0.0");
