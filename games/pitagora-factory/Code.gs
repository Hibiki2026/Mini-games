/**
 * 無限ピタゴラ工房 みんなの工房 API
 * 新規Google Apps Scriptにこのコードを全部貼る。
 * デプロイ > 新しいデプロイ > ウェブアプリ
 * 実行するユーザー: 自分 / アクセスできるユーザー: 全員
 * 発行された /exec URLをゲーム内「GAS接続設定」に貼る。
 * 初回アクセスでスプレッドシートが自動作成される。
 */
const SHEET_NAME='PitagoWorks';
const MAX_WORKS=1500;
function store_(){
  const p=PropertiesService.getScriptProperties();
  let id=p.getProperty('PITAGORA_SHEET_ID');
  if(!id){
    const lock=LockService.getScriptLock();lock.waitLock(15000);
    try{
      id=p.getProperty('PITAGORA_SHEET_ID');
      if(!id){const ss=SpreadsheetApp.create('無限ピタゴラ工房・公開作品データ');id=ss.getId();ss.getActiveSheet().setName(SHEET_NAME);ss.getActiveSheet().appendRow(['id','date','name','author','code','count']);p.setProperty('PITAGORA_SHEET_ID',id);}
    }finally{lock.releaseLock();}
  }
  return SpreadsheetApp.openById(id).getSheetByName(SHEET_NAME);
}
function clean_(v,max){return String(v||'').replace(/[<>\\\u0000-\u001f]/g,'').trim().slice(0,max);}
function output_(e,data){
  const cb=String(e.parameter.callback||'');
  if(!/^[A-Za-z_$][A-Za-z0-9_$]{0,100}$/.test(cb)){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);}
  const safe=JSON.stringify(data).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  return ContentService.createTextOutput(cb+'('+safe+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
}
function doGet(e){
  try{
    const action=String(e.parameter.action||'list');
    if(!['list','get','publish','health'].includes(action))throw Error('不明な操作です');
    if(action==='health')return output_(e,{ok:true,service:'pitagora'});
    const sheet=store_();
    if(action==='publish'){
      const name=clean_(e.parameter.name,40),author=clean_(e.parameter.author,20)||'匿名',code=String(e.parameter.code||'');
      if(!name)throw Error('工房名が必要です');
      if(code.length>7000||code.length<8||!/^[A-Za-z0-9_-]+$/.test(code))throw Error('コードが不正です');
      const raw=Utilities.newBlob(Utilities.base64DecodeWebSafe(code)).getDataAsString('UTF-8');
      const value=JSON.parse(raw);
      if(value.v!==1||!Array.isArray(value.p)||value.p.length>180)throw Error('作品形式が不正です');
      const keys={};
      value.p.forEach(p=>{
        if(!Array.isArray(p)||p.length!==4||!p.every(Number.isInteger)||p[0]<0||p[0]>9||p[1]<1||p[1]>23||p[2]<1||p[2]>13||p[3]<0||p[3]>3)throw Error('装置が不正です');
        const key=p[1]+':'+p[2];if(keys[key])throw Error('装置の重複があります');keys[key]=true;
      });
      const lock=LockService.getScriptLock();lock.waitLock(20000);
      try{
        const row=sheet.getLastRow();
        if(row>MAX_WORKS)throw Error('公開作品が上限に達しました');
        const id=Utilities.getUuid().replace(/-/g,'').slice(0,12);
        sheet.appendRow([id,new Date(),"'"+name,"'"+author,code,value.p.length]);
        return output_(e,{ok:true,id});
      }finally{lock.releaseLock();}
    }
    const rows=sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,6).getValues():[];
    if(action==='get'){
      const id=clean_(e.parameter.id,20);
      const r=rows.find(r=>r[0]===id);
      if(!r)throw Error('作品が見つかりません');
      return output_(e,{ok:true,id:r[0],code:r[4]});
    }
    const q=clean_(e.parameter.q,40).toLowerCase();
    const items=rows.filter(r=>!q||String(r[2]).toLowerCase().includes(q)||String(r[3]).toLowerCase().includes(q)).slice(-60).reverse().map(r=>({id:r[0],date:Utilities.formatDate(new Date(r[1]),'Asia/Tokyo','yyyy/MM/dd'),name:String(r[2]).replace(/^'/,''),author:String(r[3]).replace(/^'/,''),count:r[5]}));
    return output_(e,{ok:true,items});
  }catch(err){return output_(e,{ok:false,error:String(err.message||err)});}
}
