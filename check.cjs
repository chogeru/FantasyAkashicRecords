'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=fs.existsSync(path.join(__dirname,'dist','catalog.js')) ? path.join(__dirname,'dist') : __dirname;
const {catalog,tokyoDate,heroImage}=require(path.join(root,'catalog.js'));
const names=['works','events','members','news','banners'];
const data={};
const missing=new Set();
function checkFiles(value) {
  if(typeof value==='string' && value.startsWith('assets/')){
    const file=path.join(root,value);
    if(!fs.existsSync(file)||!fs.statSync(file).isFile()||!fs.statSync(file).size)missing.add(value);
  }else if(value && typeof value==='object')Object.values(value).forEach(checkFiles);
}
// Security checks: hidden control characters, image file contents and the page's protection settings.
const signatures={webp:b=>b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP',
  png:b=>b.readUInt32BE(0)===0x89504e47, jpg:b=>b[0]===0xff&&b[1]===0xd8, jpeg:b=>b[0]===0xff&&b[1]===0xd8,
  gif:b=>b.toString('latin1',0,4)==='GIF8', avif:b=>b.toString('latin1',4,8)==='ftyp',
  svg:b=>!/<script|\son\w+\s*=|javascript:|<foreignObject/i.test(b.toString('utf8'))};
function checkSecurity(data) {
  const problems=[];
  const walk=(value,where)=>{
    if(typeof value==='string'){
      if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮⁦-⁩]/.test(value))problems.push(where+' に見えない制御文字が含まれています');
      if(value.startsWith('assets/')){
        const file=path.join(root,value), ext=path.extname(value).slice(1).toLowerCase();
        if(fs.existsSync(file)&&signatures[ext]&&!signatures[ext](fs.readFileSync(file)))problems.push(value+' の中身が拡張子 .'+ext+' と一致しません');
      }
    }else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))walk(v,where+'.'+k);
  };
  walk(data,'data');
  walk(['assets/book.svg'],'assets');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  if(!/<meta http-equiv="Content-Security-Policy"[^>]*script-src 'self'/.test(html))problems.push('index.html のセキュリティ設定 (Content-Security-Policy) が見つかりません');
  if(/<script(?![^>]*\ssrc=)[^>]*>/i.test(html))problems.push('index.html に直接書かれた script があります。外部ファイルに移してください');
  if(/<[^>]+\son[a-z]+\s*=/i.test(html)||/javascript:/i.test(html))problems.push('index.html に onclick などのインライン処理があります');
  if(problems.length)throw Error('セキュリティ確認で問題が見つかりました。\n'+problems.join('\n'));
}
// Tamper detection: integrity.json records a SHA-256 fingerprint of every image, font and program file.
// After an intended change, run `node check.cjs --update` to record the new fingerprints.
function checkIntegrity() {
  const crypto=require('node:crypto');
  const list=['index.html','site.css','site.js','catalog.js','check.cjs','build.cjs','go.js',...fs.readdirSync(path.join(root,'assets')).map(f=>'assets/'+f)].sort();
  const now=Object.fromEntries(list.filter(f=>fs.statSync(path.join(root,f)).isFile())
    .map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')]));
  const file=path.join(root,'integrity.json');
  if(process.argv.includes('--update')||!fs.existsSync(file)){
    fs.writeFileSync(file,JSON.stringify(now,null,1)+'\n');
    return '改ざん検知用の記録を更新しました（'+Object.keys(now).length+' ファイル）';
  }
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  const changed=[...new Set([...Object.keys(saved),...Object.keys(now)])].filter(f=>saved[f]!==now[f])
    .map(f=>f+(saved[f]?now[f]?'（内容が変更）':'（削除）':'（追加）'));
  if(changed.length)throw Error('記録と異なるファイルがあります。意図した変更なら node check.cjs --update を実行してください。\n'+changed.join('\n'));
  return '改ざん検知OK（'+Object.keys(now).length+' ファイル）';
}
// index.html preloads the first banner image so it starts downloading immediately.
function checkHeroPreload(db) {
  const file=path.join(root,'index.html'), html=fs.readFileSync(file,'utf8');
  const want=heroImage(db.slides[0]), tag=/<link rel="preload" href="([^"]*)" as="image" fetchpriority="high">/;
  const have=html.match(tag)?.[1];
  if(have===want)return;
  if(!process.argv.includes('--update'))throw Error('トップ画像の先読み設定（index.html）が '+(have||'未設定')+' のままです。最初のバナー画像は '+want+' です。node check.cjs --update で更新してください');
  fs.writeFileSync(file,have?html.replace(tag,`<link rel="preload" href="${want}" as="image" fetchpriority="high">`):html.replace('<link rel="preload" href="assets/mincho',`<link rel="preload" href="${want}" as="image" fetchpriority="high">\n<link rel="preload" href="assets/mincho`));
  console.log('トップ画像の先読みを '+want+' に更新しました');
}
// Cache busting: every ?v= in site.css and index.html is the file's own fingerprint, so a changed file is never served stale
// and the font preload in index.html always matches the URL in site.css.
function checkVersions() {
  const crypto=require('node:crypto');
  const update=process.argv.includes('--update'), stale=[];
  const ref=/((?:assets\/)?[\w.-]+\.(?:css|js|woff2?))\?v=[0-9a-z]+/g;
  for(const name of ['site.css','index.html']){
    const file=path.join(root,name), text=fs.readFileSync(file,'utf8');
    const next=text.replace(ref,(all,f)=>f+'?v='+crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex').slice(0,10));
    if(next===text)continue;
    stale.push(name);
    if(update)fs.writeFileSync(file,next);
  }
  if(stale.length&&!update)throw Error('読み込み用の ?v= が最新のファイルと一致しません。node check.cjs --update で更新してください\n'+stale.join('\n'));
  if(stale.length)console.log('?v= を更新しました（'+stale.join('、')+'）');
}
// work/, event/, sitemap.xml and the <noscript> copy in index.html are generated by build.cjs from data/.
function checkStatic(db,data) {
  const update=process.argv.includes('--update');
  const stale=require(path.join(__dirname,'build.cjs')).run(root,db,data,update);
  if(!stale.length)return;
  if(!update)throw Error('静的ページ（JavaScript なしの表示・共有用プレビュー）が data/ と一致しません。node check.cjs --update で更新してください\n'+stale.join('\n'));
  console.log('静的ページを更新しました（'+stale.length+' ファイル）');
}
try {
  for(const name of names){
    try{data[name]=JSON.parse(fs.readFileSync(path.join(root,'data',name+'.json'),'utf8').replace(/^\uFEFF/,''))}
    catch(e){throw Error(name+'.json の読み込みに失敗しました。'+e.message)}
  }
  const db=catalog(data);
  checkFiles(data);
  checkFiles(['assets/book.svg','assets/mincho.woff','assets/bold.woff','assets/mincho.woff2','assets/bold.woff2','assets/sky.webp','assets/winter.webp','assets/og-site.jpg']);
  if(missing.size)throw Error('ファイルが見つかりません。'+[...missing].join(', '));
  checkSecurity(data);
  checkHeroPreload(db);
  checkVersions();
  checkStatic(db,data);
  console.log(checkIntegrity());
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
const bad=(field,value)=>assert.throws(()=>catalog({members:[],news:[],banners:[],events:[],works:[{id:'x',date:'2028-01-01',title:'t',genre:'g',status:'s',image:'assets/a.webp',[field]:value}]}));
bad('image','assets/a.html');
bad('image','https://example.com/a.webp');
bad('image','assets/../index.webp');
bad('price',-1);
bad('summary',123);
bad('id','chapter-story');
console.log('日付の境界、バナーの終了、ID照合、入力値の安全性のテストOK');
