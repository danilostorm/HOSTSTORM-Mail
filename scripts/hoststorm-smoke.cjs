const { chromium }=require('@playwright/test');
const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');const {spawn,spawnSync}=require('child_process');
const cwd=path.resolve(__dirname,'..');const evidence=path.join(cwd,'hoststorm-evidence');fs.mkdirSync(evidence,{recursive:true});
const log=fs.createWriteStream(path.join(evidence,'application.log'));
let child,browser;
const watchdog=setTimeout(()=>{console.error('HOSTSTORM smoke test exceeded 180s');cleanup();process.exit(1)},180000);watchdog.unref();
function cleanup(){try{if(child&&child.pid)spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000})}catch(_){}log.end()}
(async()=>{
 const exe=path.join(cwd,'app/dist/HOSTSTORM-Mail-win32-x64/HOSTSTORM-Mail.exe');
 const state=path.join(process.env.RUNNER_TEMP||cwd,'hoststorm-mail-smoke');
 child=spawn(exe,['--remote-debugging-port=9333','--config-dir-path',state,'--disable-gpu','--enable-logging=stderr'],{cwd,stdio:['ignore','pipe','pipe']});
 child.stdout.pipe(log,{end:false});child.stderr.pipe(log,{end:false});
 child.on('exit',(code,signal)=>console.log('App exit',code,signal));
 child.on('error',err=>console.error('App spawn error',err));
 const until=Date.now()+90000;
 let connected=false;
 while(Date.now()<until){
  try{const r=await fetch('http://127.0.0.1:9333/json/version',{signal:AbortSignal.timeout(1500)});if(r.ok){connected=true;break}}catch(_){}
  await new Promise(resolve=>setTimeout(resolve,500));
 }
 assert.ok(connected,'Electron did not expose its local debug port; see application.log');
 browser=await chromium.connectOverCDP('http://127.0.0.1:9333',{timeout:15000});
 let window;const ready=Date.now()+45000;
 while(Date.now()<ready&&!window){
  for(const context of browser.contexts())for(const p of context.pages()){
   try{if(await p.getByRole('heading',{name:'HOSTSTORM Mail',exact:true}).isVisible()){window=p;break}}catch(_){}
  }
  if(!window)await new Promise(resolve=>setTimeout(resolve,500));
 }
 if(!window){
  for(const context of browser.contexts())for(const [i,p] of context.pages().entries()){
   try{await p.screenshot({path:path.join(evidence,'failure-'+i+'.png')});console.log('WINDOW',p.url(),(await p.locator('body').innerText()).slice(0,1500))}catch(_){}
  }
  throw Error('HOSTSTORM onboarding did not appear');
 }
 await window.screenshot({path:path.join(evidence,'account-choose.png')});
 await window.getByText('HOSTSTORM',{exact:true}).click({timeout:10000});
 await window.getByText(/Digite seu e-mail e a senha da caixa/).waitFor({timeout:15000});
 await window.screenshot({path:path.join(evidence,'onboarding.png')});
 const detected=await window.evaluate(async()=>require(require('path').join(AppEnv.getLoadSettings().resourcePath,'internal_packages/onboarding/lib/hoststorm-discovery.js')).discoverHoststormSettings('qa@hoststorm.net'));
 assert.equal(detected.imap_host,'mail.hoststorm.com.br');assert.equal(detected.smtp_security,'STARTTLS');
 console.log('Packaged Windows app, provider form and live detection verified; no message sent.');
})().then(()=>{clearTimeout(watchdog);cleanup();process.exit(0)}).catch(e=>{console.error(e);clearTimeout(watchdog);cleanup();process.exit(1)});
