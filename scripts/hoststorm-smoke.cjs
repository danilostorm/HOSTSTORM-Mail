const { chromium }=require('@playwright/test');
const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');const {spawn,spawnSync}=require('child_process');
const cwd=path.resolve(__dirname,'..');const evidence=path.join(cwd,'hoststorm-evidence');fs.mkdirSync(evidence,{recursive:true});
const log=fs.createWriteStream(path.join(evidence,'application.log'));
let child,browser;
const watchdog=setTimeout(()=>{console.error('HOSTSTORM smoke test exceeded 180s');cleanup();process.exit(1)},180000);watchdog.unref();
function cleanup(){try{if(child&&child.pid)spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore',timeout:10000})}catch(_){}log.end()}
(async()=>{
 const exe=path.join(cwd,'app/dist/HOSTSTORM-Mail-win32-x64/HOSTSTORM-Mail.exe');
 assert.ok(fs.existsSync(path.join(path.dirname(exe),'resources/HOSTSTORM-Mail.ico')),'Dedicated Windows taskbar icon must be packaged');
 const state=path.join(process.env.RUNNER_TEMP||cwd,'hoststorm-mail-smoke');
 const resourceDirectories=['app','app.asar.unpacked'].map(name=>path.join(path.dirname(exe),'resources',name));
 const engine=resourceDirectories.map(dir=>path.join(dir,'mailspring-sync.exe')).find(file=>fs.existsSync(file));
 assert.ok(engine,'Packaged Mailspring sync component is missing');
 const probeState=state+'-engine-check';fs.mkdirSync(probeState,{recursive:true});
 const probe=spawnSync(engine,['--mode','migrate'],{env:{...process.env,CONFIG_DIR_PATH:probeState,IDENTITY_SERVER:'unknown'},encoding:'utf8',timeout:20000});
 fs.writeFileSync(path.join(evidence,'native-engine.json'),JSON.stringify({status:probe.status,error:String(probe.error||''),stdout:probe.stdout,stderr:probe.stderr},null,2));
 assert.equal(probe.status,0,'Native database migration failed; see native-engine.json');
 child=spawn(exe,['--remote-debugging-port=9333','--config-dir-path',state,'--disable-gpu','--enable-logging=stderr'],{cwd,stdio:['ignore','pipe','pipe']});
 let debugOutput='';
 child.stderr.on('data',data=>{debugOutput=(debugOutput+data.toString()).slice(-24000)});
 child.stdout.pipe(log,{end:false});child.stderr.pipe(log,{end:false});
 child.on('exit',(code,signal)=>console.log('App exit',code,signal));
 child.on('error',err=>console.error('App spawn error',err));
 const until=Date.now()+90000;
 let debugSocket;
 while(Date.now()<until){
  const match=debugOutput.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:9333\/devtools\/browser\/[^\s]+)/);
  if(match){debugSocket=match[1];break}
  if(child.exitCode!==null)throw Error('Application exited before debugger became ready: '+child.exitCode);
  await new Promise(resolve=>setTimeout(resolve,500));
 }
 assert.ok(debugSocket,'Electron did not report its debugger; see application.log');
 console.log('Connecting directly to Electron debugger');
 browser=await chromium.connectOverCDP(debugSocket,{timeout:20000});
 console.log('Connected to Electron debugger');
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
 await window.screenshot({path:path.join(evidence,'account-choose.png'),animations:'disabled'});
 await window.getByText('HOSTSTORM',{exact:true}).click({timeout:10000});
 await window.getByText(/Digite seu e-mail e a senha da caixa/).waitFor({timeout:15000});
 await window.screenshot({path:path.join(evidence,'onboarding.png'),animations:'disabled'});
 // Use the debugger protocol directly: the app intentionally forbids window.eval.
 const session=await window.context().newCDPSession(window);
 const result=await session.send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(async()=>{
   const {Account}=require('mailspring-exports');
   const helper=require(require('path').join(AppEnv.getLoadSettings().resourcePath,'internal_packages/onboarding/lib/onboarding-helpers.js'));
   const account=await helper.expandAccountWithCommonSettings(new Account({name:'HOSTSTORM QA',emailAddress:'qa@hoststorm.net',provider:'hoststorm',settings:{imap_password:'non-authenticating-test-value'}}));
   const s=account.settings;
   const {Folder,MessageStore}=require('mailspring-exports');
   const legacy=new Folder({path:'Mailspring'});
   const currentWindow=require('@electron/remote').getCurrentWindow();
   const nativeWindowHandle=currentWindow.getNativeWindowHandle().readBigUInt64LE().toString();
   const previousThread=MessageStore._thread;
   let emptyTitle,subjectTitle;
   try {
     MessageStore._thread=null;MessageStore._setWindowTitle();emptyTitle=currentWindow.getTitle();
     MessageStore._thread={subject:'Assunto de teste'};MessageStore._setWindowTitle();subjectTitle=currentWindow.getTitle();
   } finally {MessageStore._thread=previousThread;MessageStore._setWindowTitle()}
   const icon=require('fs').readFileSync(require('path').join(AppEnv.getLoadSettings().resourcePath,'static/images/mailspring.png'));
   return {nativeWindowHandle,imap_host:s.imap_host,imap_port:s.imap_port,imap_username:s.imap_username,imap_security:s.imap_security,smtp_host:s.smtp_host,smtp_port:s.smtp_port,smtp_security:s.smtp_security,smtp_verification:s.smtp_verification,passwordPreserved:s.smtp_password===s.imap_password,container:s.container_folder,legacyLabel:legacy.displayName,legacyPath:legacy.path,childLabel:new Folder({path:'HOSTSTORM/Projetos'}).displayName,emptyTitle,subjectTitle,iconHash:require('crypto').createHash('sha256').update(icon).digest('hex')};
 })()`});
 assert.ok(!result.exceptionDetails,JSON.stringify(result.exceptionDetails));
 const detected=result.result.value;
 const taskbar=spawnSync('powershell.exe',['-NoProfile','-File',path.join(cwd,'scripts/hoststorm-taskbar-check.ps1'),'-WindowHandle',detected.nativeWindowHandle,'-EvidenceDirectory',evidence],{encoding:'utf8',timeout:20000});
 fs.writeFileSync(path.join(evidence,'taskbar-check.log'),(taskbar.stdout||'')+(taskbar.stderr||''));
 assert.equal(taskbar.status,0,'Native Windows taskbar icon check failed; see taskbar-check.log');

 assert.equal(detected.imap_host,'mail.hoststorm.com.br');assert.equal(detected.imap_port,993);
 assert.equal(detected.imap_username,'qa@hoststorm.net');assert.equal(detected.imap_security,'SSL / TLS');
 assert.equal(detected.smtp_host,'mail.hoststorm.com.br');assert.equal(detected.smtp_port,587);
 assert.equal(detected.smtp_security,'STARTTLS');assert.equal(detected.smtp_verification,'login');
 assert.equal(detected.passwordPreserved,true);
 assert.equal(detected.container,'HOSTSTORM');assert.equal(detected.legacyLabel,'HOSTSTORM');
 assert.equal(detected.legacyPath,'Mailspring');assert.equal(detected.childLabel,'Projetos');
 assert.equal(detected.emptyTitle,'HOSTSTORM Mail');assert.equal(detected.subjectTitle,'HOSTSTORM Mail · Assunto de teste');
 const iconHash=require('crypto').createHash('sha256').update(fs.readFileSync(path.join(cwd,'branding/icons/256.png'))).digest('hex');
 assert.equal(detected.iconHash,iconHash,'Packaged icon must be the company logo');
 fs.writeFileSync(path.join(evidence,'discovery.json'),JSON.stringify(detected,null,2));
 console.log('Packaged Windows app, company logo, window titles, legacy folder alias and live detection verified; no message sent.');
})().then(()=>{clearTimeout(watchdog);cleanup();process.exit(0)}).catch(e=>{console.error(e);clearTimeout(watchdog);cleanup();process.exit(1)});

