'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=fs.existsSync(path.join(__dirname,'dist','catalog.js')) ? path.join(__dirname,'dist') : __dirname;
const {catalog,tokyoDate}=require(path.join(root,'catalog.js'));
const names=['works','events','members','news','banners'];
const data={};
const missing=new Set();
function checkFiles(value) {
  if(typeof value==='string' && value.startsWith('assets/')){
    const file=path.join(root,value);
    if(!fs.existsSync(file)||!fs.statSync(file).isFile()||!fs.statSync(file).size)missing.add(value);
  }else if(value && typeof value==='object')Object.values(value).forEach(checkFiles);
}
try {
  for(const name of names){
    try{data[name]=JSON.parse(fs.readFileSync(path.join(root,'data',name+'.json'),'utf8').replace(/^\uFEFF/,''))}
    catch(e){throw Error(name+'.json の読み込みに失敗しました。'+e.message)}
  }
  const db=catalog(data);
  checkFiles(data);
  checkFiles(['assets/book.svg','assets/memory.mp3','assets/mincho.woff','assets/bold.woff','assets/sky.webp','assets/winter.webp']);
  if(missing.size)throw Error('ファイルが見つかりません。'+[...missing].join(', '));
  console.log('データ確認OK　日本時間 '+tokyoDate()+'　作品 '+db.works.length+' / イベント予定 '+db.upcoming.length+' / 履歴 '+db.past.length+' / お知らせ '+db.news.length+' / メンバー '+db.members.length+' / バナー '+db.slides.length);
} catch(err) {console.error(err.message);process.exit(1)}
// Boundary tests run in memory without modifying published content.
assert.equal(tokyoDate(new Date('2028-02-29T14:59:59Z')),'2028-02-29');
assert.equal(tokyoDate(new Date('2028-02-29T15:00:00Z')),'2028-03-01');
const sample={members:[],works:[],news:[],banners:[{eventId:'example'}],events:[{id:'example',name:'Test',date:'2028-02'}]};
assert.equal(catalog(sample,'2028-02-29').upcoming.length,1);
assert.equal(catalog(sample,'2028-03-01').past.length,1);
assert.equal(catalog(sample,'2028-03-01').slides.length,0);
Object.assign(sample.events[0],{date:'2028-02-01',endDate:'2028-02-03'});
assert.equal(catalog(sample,'2028-02-03').upcoming.length,1);
assert.equal(catalog(sample,'2028-02-04').past.length,1);
assert.throws(()=>catalog({...sample,events:[]}));
assert.throws(()=>catalog({...sample,events:[...sample.events,...sample.events]}));
console.log('日付の境界、バナーの終了、ID照合のテストOK');
