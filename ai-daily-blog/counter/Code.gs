/**
 * AI一日ブログ：共有閲覧数専用 GAS（AI API不要）
 * 新しいプロジェクトの Code.gs に全貼り付け。
 * setupCounter を一度実行して権限を許可し、ウェブアプリとしてデプロイ。
 * 実行するユーザー：自分 / アクセス：全員
 * スプレッドシートは自動作成。閲覧数だけを保存する。
 */
const TZ_ = 'Asia/Tokyo';
const START_ = '2026-12';
const SLOTS_ = ['am','noon','pm','night'];
function setupCounter(){
  const lock=LockService.getScriptLock();lock.waitLock(20000);
  try{
    const p=PropertiesService.getScriptProperties();
    if(p.getProperty('BLOG_COUNTER_SHEET_ID')){console.log('設定済み');return;}
    const db=SpreadsheetApp.create('AI一日ブログ・共有閲覧数');
    db.setSpreadsheetTimeZone(TZ_);
    const s=db.getSheets()[0];s.setName('Site');s.getRange(1,1,2,2).setValues([['区分','閲覧数'],['site',0]]);
    s.setFrozenRows(1);SpreadsheetApp.flush();
    p.setProperty('BLOG_COUNTER_SHEET_ID',db.getId());
    console.log('設定完了。ウェブアプリとしてデプロイしてください。');
  }finally{lock.releaseLock();}
}
function db_(){
  const id=PropertiesService.getScriptProperties().getProperty('BLOG_COUNTER_SHEET_ID');
  if(!id)throw Error('setupCounter が未実行です');
  return SpreadsheetApp.openById(id);
}
function today_(){return Utilities.formatDate(new Date(),TZ_,'yyyy-MM-dd');}
function monthOK_(m){return typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m)&&m>=START_&&m<=today_().slice(0,7);}
function days_(m){return new Date(Date.UTC(Number(m.slice(0,4)),Number(m.slice(5)),0)).getUTCDate();}
function number_(v){const n=Number(v);return Number.isSafeInteger(n)&&n>=0?n:0;}
function monthSheet_(db,m,create){
  let s=db.getSheetByName(m);
  if(!s&&create){s=db.insertSheet(m);s.getRange(1,1,1,5).setValues([['日','朝','昼','夕方','夜']]);s.getRange(2,1,31,5).setValues(Array.from({length:31},(_,i)=>[i+1,0,0,0,0]));s.setFrozenRows(1);}
  return s;
}
function out_(v,cb){
  const str=JSON.stringify(v);
  if(typeof cb==='string'&&/^blogCount_\d{1,16}_\d{1,8}$/.test(cb))return ContentService.createTextOutput(cb+'('+str+');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(str).setMimeType(ContentService.MimeType.JSON);
}
function doGet(e){
  const p=e&&e.parameter||{},m=p.month||today_().slice(0,7),cb=p.callback;
  try{
    if(!monthOK_(m))return out_({ok:false},cb);
    const db=db_(),counts={site:number_(db.getSheetByName('Site').getRange('B2').getValue())};
    const s=monthSheet_(db,m,false),rows=s?s.getRange(2,2,days_(m),4).getValues():[];
    for(let i=0;i<days_(m);i++)for(let j=0;j<4;j++)counts[m+'-'+String(i+1).padStart(2,'0')+'-'+SLOTS_[j]]=number_(rows[i]&&rows[i][j]);
    return out_({ok:true,counts},cb);
  }catch(err){return out_({ok:false},cb);}
}
function doPost(e){
  let lock;
  try{
    const body=e&&e.postData&&e.postData.contents||'';
    if(body.length>250)return out_({ok:false});
    const k=JSON.parse(body).key;
    let m,day,slot;
    if(k!=='site'){
      if(typeof k!=='string'||!(/^\d{4}-\d{2}-\d{2}-(am|noon|pm|night)$/).test(k))return out_({ok:false});
      m=k.slice(0,7);day=Number(k.slice(8,10));slot=SLOTS_.indexOf(k.slice(11));
      if(!monthOK_(m)||day<1||day>days_(m)||k.slice(0,10)>today_()||slot<0)return out_({ok:false});
      if(k.slice(0,10)===today_()&&Number(Utilities.formatDate(new Date(),TZ_,'H'))<[7,12,17,22][slot])return out_({ok:false});
    }
    lock=LockService.getScriptLock();if(!lock.tryLock(5000))return out_({ok:false});
    const db=db_(),cell=k==='site'?db.getSheetByName('Site').getRange('B2'):monthSheet_(db,m,true).getRange(day+1,slot+2);
    const n=number_(cell.getValue())+1;cell.setValue(n);SpreadsheetApp.flush();
    return out_({ok:true,count:n});
  }catch(err){return out_({ok:false});}finally{if(lock&&lock.hasLock())lock.releaseLock();}
}
