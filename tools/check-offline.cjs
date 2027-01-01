/* Install the exact staged Pages release through the Hub cache contract.
 * A same-origin Hub protocol fixture tests genuinely disconnected play and
 * close/reopen. Tests never inject a journey or substitute the game rules. */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../_site'),manifest=JSON.parse(fs.readFileSync(path.join(root,'offline-manifest.json')));
const scope='/scp/',profile='1'.repeat(32),other='2'.repeat(32),saveKey='switch-hub-save-v1:'+profile+':unremembered:campaign',otherKey='switch-hub-save-v1:'+other+':unremembered:campaign';
const fixture=`<!doctype html><html><body style="margin:0"><button id="launch">Launch</button><div id="holder"></div><script>
window.settings=JSON.parse(localStorage.getItem('narbe-scan-settings')||'null')||{autoScan:false,scanInterval:1000,parking:'off',waitForSpeech:true,spaceBrake:false,inputSensitivity:50};
window.voiceCalls=[];window.SwitchHubSpeech={version:1,speak(w,t,done){voiceCalls.push(t);setTimeout(done,0);return true;},cancel(){}};
window.launch=(version,offline=true,entry='index.html')=>{const frame=document.createElement('iframe');frame.id='game';frame.title='SCP: Unremembered';frame.style='width:100%;height:95vh;border:0';frame.sandbox='allow-scripts allow-same-origin allow-pointer-lock';frame.src='${scope}'+entry+'?hubProfile=${profile}'+(offline?'&hubOffline=1&hubOfflineVersion='+version:'');document.getElementById('holder').replaceChildren(frame);};
addEventListener('message',e=>{const frame=document.querySelector('#game');if(e.origin!==location.origin||e.source!==frame?.contentWindow)return;const type=e.data?.type;
 if(type==='narbe-scan-settings-request')frame.contentWindow.postMessage({type:'narbe-scan-settings-changed',settings},location.origin);
 if(type==='narbe-voice-settings-request')frame.contentWindow.postMessage({type:'narbe-voice-settings-changed',settings:JSON.parse(localStorage.getItem('narbe-voice-settings'))},location.origin);
 if(e.data?.action==='focusBackButton'){frame.remove();document.getElementById('launch').focus();}});
</script></body></html>`;
const fixtureWorker="self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open('test-scp-hub-shell');await c.add('/switch/');await self.skipWaiting()})()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(caches.match('/switch/'))})";
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.txt':'text/plain','.ttf':'font/ttf','.bin':'application/octet-stream','.woff2':'font/woff2','.md':'text/plain','.jpg':'image/jpeg','.unityweb':'application/octet-stream'},hits=[];
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');hits.push(u.pathname);const send=(code,type,body)=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);};
 if(u.pathname==='/switch/')return send(200,'text/html',fixture);if(u.pathname==='/switch/worker.js')return send(200,'text/javascript',fixtureWorker);
 if(u.pathname===scope+'network-only.txt')return send(200,'text/plain','live network');if(!u.pathname.startsWith(scope))return send(404,'text/plain','Not found');
 const file=path.resolve(root,decodeURIComponent(u.pathname.slice(scope.length)||'index.html'));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return send(404,'text/plain','Not found');
 return send(200,types[path.extname(file)]||'application/octet-stream',fs.readFileSync(file));});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function playProfile(browser,origin,auto){
 const context=await browser.newContext({viewport:auto?{width:853,height:480}:{width:1280,height:720},reducedMotion:'reduce'});
 let page=await context.newPage(),errors=[];function observe(p){p.on('pageerror',e=>errors.push(e.message));}observe(page);
 await context.addInitScript(({auto,scope})=>{if(!location.pathname.startsWith(scope))return;
 Math.random=()=>42/2**32; // reproducible new game only, never inject a save
 const real=HTMLCanvasElement.prototype.getContext;window.__webgl=false;HTMLCanvasElement.prototype.getContext=function(type,...args){const ctx=real.call(this,type,...args);if(/^webgl/.test(type)&&ctx)window.__webgl=true;return ctx};
 const cloud={name:'Cloud',lang:'en-GB',localService:false},local={name:'Device',lang:'en-GB',localService:true};window.__spoken=[];
 Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:function(text){this.text=text;}});
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>auto?[cloud,local]:[cloud],cancel(){},speak(u){window.__spoken.push({voice:u.voice?.name||'default',text:u.text});setTimeout(()=>u.onend?.(),0);}}});
 },{auto,scope});
 await page.goto(origin+'/switch/');await page.evaluate(({auto,otherKey})=>{settings.autoScan=auto;localStorage.setItem('narbe-scan-settings',JSON.stringify(settings));localStorage.setItem('narbe-voice-settings',JSON.stringify({ttsEnabled:true,voiceName:'Cloud',voiceIndex:0}));localStorage.setItem(otherKey,'{"sentinel":"other profile"}');localStorage.setItem('scp-unremembered-campaign','{"sentinel":"standalone"}');},{auto,otherKey});
 const installed=await page.evaluate(async scope=>{const base=new URL(scope,location.origin),digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const m=await(await fetch(new URL('offline-manifest.json',base),{cache:'no-store'})).json();if(await digest(new TextEncoder().encode(JSON.stringify(m.files)))!==m.version)throw Error('Invalid manifest digest');
 const cacheName='switch-hub-offline-v1:'+m.gameId+':'+m.version,cache=await caches.open(cacheName);
 let next=0;await Promise.all(Array.from({length:6},async()=>{while(next<m.files.length){const f=m.files[next++],u=new URL(f.path,base),r=await fetch(u,{cache:'no-store'}),bytes=await r.clone().arrayBuffer();if(!r.ok||bytes.byteLength!==f.bytes||await digest(bytes)!==f.sha256)throw Error('Wrong '+f.path);await cache.put(u.href,r);}}));
 const game=await(await cache.match(new URL('hub.config.json',base))).json();await(await caches.open('switch-hub-offline-meta-v1')).put(new URL('offline-installed.json',base).href,new Response(JSON.stringify({...m,cacheName,game:{...game,path:base.pathname}}),{headers:{'Content-Type':'application/json'}}));
 const reg=await navigator.serviceWorker.register(new URL('offline-worker.js',base).href,{scope:base.pathname});const end=Date.now()+15000;while(!reg.active||reg.active.state!=='activated'){if(Date.now()>end)throw Error('Worker did not activate');await new Promise(r=>setTimeout(r,100));}
 await navigator.serviceWorker.register('/switch/worker.js',{scope:'/switch/'});await navigator.serviceWorker.ready;return {version:m.version,files:m.files.length,scope:reg.scope};},scope);
 assert.deepEqual(installed,{version:manifest.version,files:manifest.files.length,scope:origin+scope});
 const raw=()=>page.evaluate(k=>localStorage.getItem(k),saveKey);assert.equal(await raw(),null,'install did not create a journey');

 const beforeHits=hits.length;await context.setOffline(true);
 const responses=[];context.on('response',r=>{if(r.url().includes(scope))responses.push({path:new URL(r.url()).pathname,status:r.status(),sw:r.fromServiceWorker()});});
 async function launch(entry='index.html'){await page.evaluate(({entry,version})=>launch(version,true,entry),{entry,version:manifest.version});await page.frameLocator('#game').locator('#choices button').first().waitFor({timeout:45000});const f=page.frames().find(f=>f.url().includes(scope));await f.locator('#screen-title').click();await f.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/scp/offline-worker.js'));return f;}
 async function choose(f,label){const b=f.getByRole('button',{name:label,exact:typeof label==='string'});await b.waitFor({timeout:30000});if(auto)await f.waitForFunction(label=>document.querySelector('#choices .scan-hi')?.textContent===label,await b.textContent(),{timeout:60000});else for(let i=0;!(await b.evaluate(e=>e.classList.contains('scan-hi')));i++){assert(i<30,'unreachable '+label);await page.keyboard.press('Space',{delay:25});await pause(110);}
  await page.keyboard.press('Enter',{delay:25});await pause(120);
 }
 async function hints(f){while(await f.getByRole('button',{name:'Got it',exact:true}).isVisible())await choose(f,'Got it');}
 const title=f=>f.locator('#screen-title').innerText();
 let f=await launch();assert.match(await f.locator('#offline-speech-note').innerText(),auto?/Offline device voice/:/Offline speech unavailable/);assert.equal(await f.evaluate(()=>fetch('network-only.txt').then(r=>r.status)),503);
 await choose(f,'Settings');assert.match(await f.locator('#offline-speech-note').innerText(),/saved voice is unchanged/);
 assert.equal(await f.getByRole('button',{name:/^Voice:/}).count(),0);
 // Opt into the actual Unity build in both cases. One browser deliberately
 // lacks WebGL; the other must render original shipped Unity scene.
 await choose(f,'Graphics: Auto (2D)');assert(await f.getByRole('button',{name:'Graphics: High (3D)',exact:true}).isVisible());
 await choose(f,'Back');await choose(f,'New game');await choose(f,'Story campaign');await choose(f,'Straight to the story');await choose(f,'Skip the story');await choose(f,'Begin');await hints(f);
 const first=JSON.parse(await raw());assert.equal(first.day,1);assert.equal(first.mode,'story');
 if(auto){assert(await f.locator('#view').isVisible());assert(await f.locator('#view3d').evaluate(e=>e.hidden||e.classList.contains('off')));}
 else {
   await f.waitForFunction(()=>!document.querySelector('#view3d').hidden&&!document.querySelector('#view3d').classList.contains('off'),null,{timeout:150000});
   assert(await f.locator('#view3d').isVisible(),'Unity bridge ready and original 3D canvas visible');
   assert.equal(await f.evaluate(()=>typeof createUnityInstance),'function');
   for(const asset of ['files.json','unremembered.loader.js','unremembered.data.unityweb','unremembered.framework.js.unityweb','unremembered.wasm.unityweb'])assert(responses.some(r=>r.path.endsWith('/'+asset)&&r.sw&&r.status===200),asset+' missing');
 }
 await choose(f,'Turn right');if(await f.getByRole('button',{name:'Turn anyway',exact:true}).isVisible())await choose(f,'Turn anyway');await hints(f);
 const turned=JSON.parse(await raw());assert.notDeepEqual(turned,first);
 await choose(f,'Night');if(await f.getByRole('button',{name:'End the day',exact:true}).isVisible())await choose(f,'End the day');await hints(f);
 assert.match(await title(f),/^Dawn, day 2/);assert.equal(JSON.parse(await raw()).day,2);
 for(let i=0;i<30&&(await title(f)).startsWith('Dawn');i++){const b=f.getByRole('button',{name:'Back to the day',exact:true});await choose(f,await b.isVisible()?'Back to the day':'Next');}
 await hints(f);assert(await f.getByRole('button',{name:'Pause',exact:true}).isVisible());await choose(f,'Pause');await choose(f,'I Need Help');assert.match(await f.locator('#status').innerText(),/I need help, please!/);
 assert.equal(await page.evaluate(()=>voiceCalls.length),0);
 assert.deepEqual(await f.evaluate(()=>[...new Set(window.__spoken.map(x=>x.voice))]),auto?['Device']:[]);
 if(!auto)assert.match(await f.locator('#status').innerText(),/Offline speech unavailable/);
 await choose(f,'Exit Game');await page.locator('#game').waitFor({state:'detached'});const saved=await raw();
 const cdp=await context.newCDPSession(page);await cdp.send('ServiceWorker.enable');await cdp.send('ServiceWorker.stopAllWorkers');await cdp.detach();await page.close();page=await context.newPage();observe(page);await page.goto(origin+'/switch/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith('/switch/worker.js'));
 f=await launch('');await choose(f,'Continue');await hints(f);assert.equal(await raw(),saved,'exact day 2 campaign saved; no extra turns');
 await choose(f,'Pause');await choose(f,'Exit Game');await page.locator('#game').waitFor({state:'detached'});
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),otherKey),'{"sentinel":"other profile"}');assert.equal(await page.evaluate(()=>localStorage.getItem('scp-unremembered-campaign')),'{"sentinel":"standalone"}');assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('narbe-voice-settings')).voiceName),'Cloud');assert(!hits.slice(beforeHits).some(p=>p.startsWith(scope)&&p!==scope+'offline-worker.js'));assert.deepEqual(errors,[]);console.log(auto?'one switch, actual fallback':'two switch, actual 3D','completed turn and first night, saved day 2, reopened/resumed/returned',responses.length,'scoped responses');await context.close();
}
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;for(const auto of [false,true]){browser=await chromium.launch({args:['--no-sandbox','--disable-background-timer-throttling',...(auto?['--disable-webgl','--disable-gpu']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])],...(process.env.SCP_CHROMIUM_EXECUTABLE?{executablePath:process.env.SCP_CHROMIUM_EXECUTABLE}:{})});await playProfile(browser,origin,auto);await browser.close();browser=null;}}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
