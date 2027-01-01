'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), os=require('node:os'), crypto=require('node:crypto'), cp=require('node:child_process');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
test('packaged offline snapshot contains exact shipped Unity, 2D runtime and credits; version is deterministic',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'unremembered-offline-'));
 try {
  cp.execFileSync(process.execPath,[path.resolve(__dirname,'../tools/package-site.cjs'),dir]);
  const file=path.join(dir,'offline-manifest.json'),m=JSON.parse(fs.readFileSync(file));
  const walk=(at,prefix='')=>fs.readdirSync(at,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(at,e.name),prefix+e.name+'/'):[prefix+e.name]);
  const expected=walk(dir).filter(p=>!['offline-worker.js','offline-manifest.json'].includes(p)).sort().map(p=>{const b=fs.readFileSync(path.join(dir,p));return {path:p,bytes:b.length,sha256:sha(b)}});
  assert.deepEqual(m.files,expected);assert.equal(m.gameId,'unremembered');assert.equal(m.entry,'index.html');assert.equal(m.version,sha(JSON.stringify(expected)));assert.equal(m.totalBytes,expected.reduce((n,f)=>n+f.bytes,0));
  for(const p of ['index.html','hub.config.json','LICENSE','ATTRIBUTION.md','img/guide/view.jpg','fonts/Sans-Normalcy.woff2','fonts/OFL.txt','js/view2d.js','js/view3d.js','view3d/files.json'])assert(expected.some(f=>f.path===p),p);
  const unity=JSON.parse(fs.readFileSync(path.join(dir,'view3d/files.json')));assert.equal(unity.length,4);for(const p of unity)assert(expected.some(f=>f.path==='view3d/'+p),p);
  assert.deepEqual(fs.readFileSync(path.join(dir,'offline-worker.js')),fs.readFileSync(path.resolve(__dirname,'../offline-worker.js')));
  cp.execFileSync(process.execPath,[path.resolve(__dirname,'../tools/generate-offline-manifest.cjs'),dir,m.gameId,...expected.map(f=>f.path).reverse()]);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)),m);
 } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
