const note=document.getElementById('notice');
const field=document.getElementById('field');
const show=message=>{note.textContent=message;note.classList.add('show');};
show('3Dゲームを読み込み中…');
async function loadModule(urls,name){let failure;for(const url of urls){try{return await import(url)}catch(error){failure=error;console.warn(name+' failed from '+url,error)}}throw new Error(name+': '+(failure?.message||'読み込み失敗'))}
(async()=>{try{
if(!document.createElement('canvas').getContext('webgl2')&&!document.createElement('canvas').getContext('webgl'))throw new Error('この端末ではWebGLが使用できません');
const THREE=await loadModule(['https://cdnjs.cloudflare.com/ajax/libs/three.js/0.160.1/three.module.js','https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js','https://unpkg.com/three@0.160.1/build/three.module.js'],'Three.js');
const CANNON=await loadModule(['https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js','https://unpkg.com/cannon-es@0.20.0/dist/cannon-es.js','https://esm.sh/cannon-es@0.20.0'],'Cannon-es');
const game=await import('./game-3d.js?v=3');
if(!game.start3D)throw new Error('3Dプログラムが見つかりません');
game.start3D(THREE,CANNON);
note.classList.remove('show');
}catch(error){console.error('Collapse Tower 3D startup failed',error);show('3Dの起動に失敗しました。2Dモードに切り替えられます。');
const box=document.createElement('div');box.style.cssText='position:absolute;z-index:20;left:50%;top:53%;transform:translate(-50%,-50%);width:min(92%,370px);padding:20px;border:1px solid #7891b7;border-radius:16px;background:#152844;color:white;text-align:center;box-shadow:0 12px 45px #000b';
const title=document.createElement('h2');title.textContent='3D画面を表示できませんでした';title.style.margin='0 0 8px';
const detail=document.createElement('p');detail.textContent='通信や端末の3D機能が原因の可能性があります。';
const retry=document.createElement('button');retry.textContent='3Dを再読み込み';retry.onclick=()=>location.reload();
const fallback=document.createElement('button');fallback.textContent='2D版で遊ぶ';fallback.style.marginLeft='8px';fallback.onclick=()=>location.href='./legacy-2d.html';
box.append(title,detail,retry,fallback);field.append(box);
}})();
