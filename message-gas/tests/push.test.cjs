const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const props=new Map(),cache=new Map();
const ctx=vm.createContext({BigInt:undefined,console,PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperties:o=>Object.entries(o).forEach(([k,v])=>props.set(k,v))})},CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v)})},Utilities:{
 DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},
 computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()],
 computeHmacSha256Signature:(v,k)=>[...crypto.createHmac('sha256',Buffer.from(k)).update(Buffer.from(v)).digest()],
 base64EncodeWebSafe:a=>Buffer.from(a).toString('base64url'),
 getUuid:()=>crypto.randomUUID()
}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../Code.gs'),'utf8'),ctx);
const run=s=>vm.runInContext(s,ctx);
for(let i=0;i<20;i++){
 const ecdh=crypto.createECDH('prime256v1');ecdh.generateKeys();const d=ecdh.getPrivateKey().toString('hex'),pub=ecdh.getPublicKey();
 assert.equal(run('(()=>{const p=wpMul_(wpHex_("'+d+'"));return wpB64_([4].concat(wpBytes_(p[0]),wpBytes_(p[1])))})()'),pub.toString('base64url'));
 props.set('PUSH_PRIVATE',d);props.set('PUSH_PUBLIC',pub.toString('base64url'));
 const jwt=run('wpJwt_("https://web.push.apple.com")');const [a,b,c]=jwt.split('.');
 const key=crypto.createPublicKey({key:{kty:'EC',crv:'P-256',x:pub.subarray(1,33).toString('base64url'),y:pub.subarray(33).toString('base64url')},format:'jwk'});
 assert.equal(crypto.verify('sha256',Buffer.from(a+'.'+b),{key,dsaEncoding:'ieee-p1363'},Buffer.from(c,'base64url')),true);
 const claims=JSON.parse(Buffer.from(b,'base64url'));assert.equal(claims.aud,'https://web.push.apple.com');assert(claims.exp>Date.now()/1000);assert.equal(run('wpJwt_("https://web.push.apple.com")'),jwt);
}
for(const endpoint of ['https://web.push.apple.com/QWER','https://fcm.googleapis.com/fcm/send/abc:123','https://updates.push.services.mozilla.com/wpush/v2/abc'])assert(run('pushEndpoint_('+JSON.stringify(endpoint)+')'));
for(const endpoint of ['http://web.push.apple.com/a','https://fcm.googleapis.com.evil.test/a','https://fcm.googleapis.com@evil.test/a','https://127.0.0.1/a','https://evil.test/a','https://web.push.apple.com:443/a','https://web.push.apple.com/a\n'])assert.throws(()=>run('pushEndpoint_('+JSON.stringify(endpoint)+')'));
// Verify setup itself under a runtime where BigInt is unavailable, and key preservation.
props.delete('PUSH_PRIVATE');props.delete('PUSH_PUBLIC');
ctx.Session={getActiveUser:()=>({getEmail:()=>'owner@example.test'}),getEffectiveUser:()=>({getEmail:()=>'owner@example.test'})};
ctx.UrlFetchApp={getRequest:()=>({})};
run('need_=()=>{};lock_=fn=>fn();pushSheet_=()=>{};setupPush()');
const privateKey=props.get('PUSH_PRIVATE'),publicKey=props.get('PUSH_PUBLIC');
assert.match(privateKey,/^[a-f0-9]{64}$/);assert.match(publicKey,/^B[A-Za-z0-9_-]{86}$/);
const ec=crypto.createECDH('prime256v1');ec.setPrivateKey(Buffer.from(privateKey,'hex'));assert.equal(ec.getPublicKey().toString('base64url'),publicKey);
run('setupPush()');assert.equal(props.get('PUSH_PRIVATE'),privateKey);assert.equal(props.get('PUSH_PUBLIC'),publicKey);
console.log('20 native OpenSSL P-256/JWT verification vectors and endpoint allowlist tests passed');
