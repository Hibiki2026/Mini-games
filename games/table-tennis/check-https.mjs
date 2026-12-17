import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const page=readFileSync(process.argv[2]??new URL('./index.html',import.meta.url),'utf8');
// HTTPS signaling alone doesn't count; both pairing and play must stay on HTTPS.
assert.doesNotMatch(page,/RTCPeerConnection|createDataChannel|\/api\/signal|\bWebSocket\s*\(|peerjs@/i);
assert.match(page,/function transportPeer\(\)\{return httpPeer\(\);\}/);
assert.match(page,/const httpOnlineUrl='https:\/\//);
assert.match(page,/new EventSource\(httpOnlineUrl\+'\/api\/stream/);
assert.match(page,/post\('\/api\/exchange'/);
assert.match(page,/dispatch\(d\.events\)/);
console.log('卓球：ロビーと対戦のHTTPS専用チェックに合格');
