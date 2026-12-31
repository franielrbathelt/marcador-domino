const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const DL=require('./app/src/main/assets/logic.js');
assert.deepEqual(DL.running([{t:1,p:8},{t:0,p:5,other:7}]),[[0,8],[5,15]]);
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,timezoneId:'America/Santo_Domingo'});
 p.setDefaultTimeout(2500);
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.goto(pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
 assert.equal(await p.evaluate(()=>DL.localDay(Date.parse('2026-10-02T02:00:00Z'))),'2026-10-01');
 assert(await p.evaluate(()=>new Promise(resolve=>{const a=new Audio('chivo.wav');a.oncanplay=()=>resolve(a.duration>1.27 && a.duration<1.29);a.onerror=()=>resolve(false)})));
 const act=(a,x='')=>p.locator('[data-act="'+a+'"]'+x).first().click();
 const type=async v=>{for(const n of v)await act('key','[data-v="'+n+'"]')};
 const state=()=>p.evaluate(()=>window.__dominoState());
 await act('add');
 await p.waitForFunction(()=>document.getAnimations().length===0);
 const sheet=p.locator('.sheet');
 const before=await sheet.boundingBox();
 await type('12');await act('eteam','[data-t="1"]');await type('8');
 assert.deepEqual(await sheet.boundingBox(),before);
 await act('commit');
 assert.deepEqual(DL.totals((await state()).game.rounds),[12,8]);
 await act('edit');await act('bksp');await act('commit');
 assert.deepEqual(DL.totals((await state()).game.rounds),[1,8]);
 await act('undo');assert.equal((await state()).game.rounds.length,0);
 await p.evaluate(()=>{const s=window.__dominoState();for(let i=0;i<35;i++)DL.addRound(s,i%2,1);localStorage.setItem('domino-score-v1',JSON.stringify(s))});
 await p.reload();
 for(const [width,height] of [[320,568],[390,844],[740,360]]){
  await p.setViewportSize({width,height});
  const sc=await p.locator('.rounds').evaluate(e=>{e.scrollTop=9000;return [e.scrollTop,e.clientHeight]});
  console.log(width,sc);assert(sc[0]>0&&sc[1]>0);
  await act('add');await type('13');await act('eteam','[data-t="1"]');await type('7');
  assert.equal(await sheet.evaluate(e=>e.scrollWidth-e.clientWidth),0);
  await act('closesheet');
 }
 await p.setViewportSize({width:320,height:568});
 await act('add');await type('200');await act('commit');
 await p.evaluate(()=>window.handleBack());
 await act('nav','[data-v="history"]');await act('detail');
 await p.waitForFunction(()=>document.getAnimations().length===0);
 assert(await p.locator('[data-act=sharehist]').evaluate(b=>{const r=b.getBoundingClientRect(),i=b.querySelector('svg').getBoundingClientRect();return i.left>=r.left&&i.right<=r.right&&r.right<=innerWidth&&i.height<=r.height}));
 await act('closesheet');
 for(const v of ['history','board']){
  await act('nav','[data-v="'+v+'"]');
  assert.equal(await p.locator('.period [aria-pressed=true]').innerText(),'Hoy');
  await act('period','[data-v=date]');await p.fill('#day','2001-01-01');
  assert.equal(await p.locator('.empty').count(),1);
  await act('period','[data-v=all]');assert.equal(await p.locator('.empty').count(),0);
 }
 await act('settings');
 const theme=()=>p.evaluate(()=>document.documentElement.dataset.theme);
 await p.emulateMedia({colorScheme:'dark'});
 await p.waitForSelector('html[data-theme=dark]');
 await act('theme','[data-v=light]');await p.reload();assert.equal(await theme(),'light');
 await act('settings');await act('theme','[data-v=dark]');await p.emulateMedia({colorScheme:'light'});
 await p.reload();assert.equal(await theme(),'dark');
 await act('settings');await act('theme','[data-v=system]');assert.equal(await theme(),'light');
 await act('color');assert.equal(await p.locator('.palette button').count(),6);
 assert.equal(await p.locator('#hex').count(),0);
 await act('sample');await p.locator('#hue').press('End');
 await p.locator('#plane').click({position:{x:110,y:60}});
 const preview=await p.locator('#preview').evaluate(e=>e.style.backgroundColor);
 await act('apply');await p.reload();
 await act('settings');await act('color');
 assert.equal(await p.locator('#preview').evaluate(e=>e.style.backgroundColor),preview);
 await act('closesheet');await act('back');
 await p.evaluate(()=>{window.calls=0;window.Audio=class{play(){window.calls++;return Promise.reject(Error('missing'))}}});
 for(const n of [1,1]){
  await act('rematch');await act('add');await type('200');await act('commit');
  assert.equal(await p.evaluate(()=>window.calls),n);
  await p.evaluate(()=>window.handleBack());await act('settings');await act('toggoat');await act('back');
 }
 assert.deepEqual(errors,[]);console.log('OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
