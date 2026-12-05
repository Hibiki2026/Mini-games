"use strict";

async function verifyAutoplayPassword(password){
  const saltHex='9c04bb239060079fb7add351db279460';
  const expectedHex='dba005ed9b02a1c60a13bdf0db0b91da00e9650022d73ffc9d1a4a7304b04ee1';
  const fromHex=hex=>Uint8Array.from(hex.match(/.{2}/g),pair=>parseInt(pair,16));

  const key=await window.crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await window.crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:fromHex(saltHex),iterations:600000},key,256);
  const actual=new Uint8Array(bits),expected=fromHex(expectedHex);
  let difference=actual.length^expected.length;
  for(let i=0;i<expected.length;i++)difference|=(actual[i]||0)^expected[i];
  return difference===0;
}
