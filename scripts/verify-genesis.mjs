import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const origin=process.env.TEST_URL||'http://127.0.0.1:4173';
const out=new URL('../qa/genesis/',import.meta.url);
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const results={responsive:[],states:[],reflow:[],accessibility:[],keyboard:[],errors:[],externalRequests:[]};
const widths=[280,320,360,480,594,669,760,820,951,1280,1920];
function rectangleCheck(){
 const visible=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>3&&r.height>3&&s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'};
 const controls=[...document.querySelectorAll('main a[href],main button,main summary,main textarea')].filter(visible);
 const collisions=[];
 for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){
  const a=controls[i],b=controls[j];if(a.contains(b)||b.contains(a))continue;
  const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
  if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>2&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>2)collisions.push([a.textContent.trim().slice(0,40),b.textContent.trim().slice(0,40)]);
 }
 return {scroll:document.documentElement.scrollWidth,width:innerWidth,collisions};
}
function contrastRead(el){
 const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);
 const lum=s=>{const v=rgb(s).slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return v[0]*.2126+v[1]*.7152+v[2]*.0722};
 let n=el;let bg='rgb(255,255,255)';
 while(n){const c=getComputedStyle(n).backgroundColor;if(c!=='transparent'&&rgb(c)[3]!==0){bg=c;break}n=n.parentElement}
 const s=getComputedStyle(el);const a=lum(s.color),b=lum(bg);return{foreground:s.color,background:bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
}
try{
 for(const width of widths){
  const p=await browser.newPage({viewport:{width,height:width<760?844:900}});
  p.on('pageerror',e=>results.errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin)&&!r.url().startsWith('data:'))results.externalRequests.push(r.url())});
  await p.goto(origin,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);
  const geometry=await p.evaluate(rectangleCheck);assert.ok(geometry.scroll<=width,`overflow at ${width}: ${geometry.scroll}`);assert.deepEqual(geometry.collisions,[],`controls collide at ${width}`);
  if(width<=390){const title=await p.locator('h1').evaluate(e=>({height:e.offsetHeight,line:parseFloat(getComputedStyle(e).lineHeight)}));assert.ok(Math.abs(title.height/title.line-3)<.1,`Headline needs 3 lines at ${width}`)}
  if(width===760||width===820){assert.ok(await p.getByRole('button',{name:'Menü öffnen'}).isVisible())}
  results.responsive.push({...geometry,passed:true});
  if([760,820,1280].includes(width))await p.screenshot({path:fileURLToPath(new URL(`hero-${width}.png`,out))});
  await p.close();
 }
 for(const route of ['/','/impressum/','/datenschutz/','/404.html','/design-system/']){
  for(const width of [390,1440]){
   const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});await p.goto(origin+route,{waitUntil:'networkidle'});await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
   const a=await p.evaluate(async()=>{const a=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return a.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))});assert.deepEqual(a,[],`${route} at ${width}: ${JSON.stringify(a)}`);results.accessibility.push({route,width,violations:a});
   await p.keyboard.press('Tab');const first=await p.evaluate(()=>({skip:document.activeElement.classList.contains('skip-link'),y:document.activeElement.getBoundingClientRect().y}));assert.ok(first.skip&&first.y>=0);results.keyboard.push({route,width,check:'skip link first and visible',passed:true});
   await p.evaluate(()=>document.activeElement.blur());await p.mouse.move(0,0);
   if(route==='/design-system/')await p.screenshot({path:fileURLToPath(new URL(`system-${width}.png`,out)),fullPage:true});
   if(route==='/impressum/'||route==='/datenschutz/'||route==='/404.html')await p.screenshot({path:fileURLToPath(new URL(`${route.split('/').filter(Boolean)[0]}-${width}.png`,out))});
   await p.close();
  }
 }
 const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});await p.goto(origin,{waitUntil:'networkidle'});
 for(const selector of ['.hero-actions .button','.hero-actions .text-link','.project-form button[type=submit]','.interest-options input:checked+span','textarea','.copy-email']){
  const e=p.locator(selector).first();await e.scrollIntoViewIfNeeded();
  for(const state of ['default','hover','focus']){
   await p.mouse.move(0,0);if(state==='hover')await e.hover();if(state==='focus')await e.focus();
   const ratio=await e.evaluate(contrastRead);assert.ok(ratio.ratio>=4.5,`${selector} ${state} contrast ${ratio.ratio}`);results.states.push({selector,state,...ratio,passed:true});
  }
 }
 await p.close();
 // Browser zoom changes the CSS viewport. This checks the equivalent 200% reflow,
 // separately from pinch zoom or CSS zoom, neither of which represents browser zoom.
 for(const desktopWidth of [1440,1024]){
  const width=desktopWidth/2;const p=await browser.newPage({viewport:{width,height:450},deviceScaleFactor:2,reducedMotion:'reduce'});await p.goto(origin,{waitUntil:'networkidle'});
  await p.locator('.service').evaluateAll(list=>list.forEach(d=>d.open=true));await p.locator('#lebenslauf').evaluate(d=>d.open=true);await p.locator('#project-description').fill('Langer Inhalt: '.repeat(100));
  const geometry=await p.evaluate(rectangleCheck);assert.ok(geometry.scroll<=width);assert.deepEqual(geometry.collisions,[]);results.reflow.push({desktopWidth,effectiveCSSWidth:width,deviceScaleFactor:2,expandedDetails:true,...geometry,passed:true});
  await p.locator('#kontakt').scrollIntoViewIfNeeded();await p.screenshot({path:fileURLToPath(new URL(`reflow-200-${desktopWidth}.png`,out))});await p.close();
 }
 const loss=await browser.newPage({viewport:{width:1280,height:900}});await loss.goto(origin,{waitUntil:'networkidle'});await loss.waitForFunction(()=>document.querySelector('.assembly-stage').dataset.ready==='true');
 await loss.evaluate(()=>document.querySelector('.assembly-stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());await loss.waitForFunction(()=>!document.documentElement.classList.contains('assembly-live'));
 assert.equal(await loss.locator('.hero-browser').evaluate(e=>getComputedStyle(e).opacity),'1');results.contextLossFallback=true;await loss.close();
 assert.deepEqual(results.errors,[]);assert.deepEqual(results.externalRequests,[]);results.passed=true;
}catch(e){results.passed=false;results.error=e.message;throw e}
finally{await fs.writeFile(new URL('extended-results.json',out),JSON.stringify(results,null,2));await browser.close()}
console.log(JSON.stringify({passed:results.passed,additionalWidths:results.responsive.length,a11yRoutesAndViewports:results.accessibility.length,contrastStates:results.states.length,reflowChecks:results.reflow.length,externalRequests:results.externalRequests.length},null,2));
