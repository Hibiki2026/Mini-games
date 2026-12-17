import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page=readFileSync(process.argv[2]??new URL('./index.html',import.meta.url),'utf8');
// The lobby and signaling use HTTPS; an accepted invitation must start WebRTC.
assert.doesNotMatch(page,/\bWebSocket\s*\(|peerjs@/i);
assert.match(page,/const httpOnlineUrl='https:\/\//);
assert.match(page,/post\('\/api\/exchange'/);
assert.match(page,/httpOnlineUrl\+'\/api\/signal'/);
assert.match(page,/direct=directMatch\(m,token/);
assert.match(page,/new RTCPeerConnection/);
assert.match(page,/createDataChannel\('tt'/);
assert.match(page,/createDataChannel\('motion'/);
console.log('卓球：HTTPSロビー・WebRTC対戦のチェックに合格');
