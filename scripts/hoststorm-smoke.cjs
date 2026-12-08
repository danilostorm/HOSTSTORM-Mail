const { _electron: electron }=require('@playwright/test');
const assert=require('node:assert/strict');const fs=require('fs');const path=require('path');
(async()=>{
 const cwd=path.resolve(__dirname,'..');const exe=path.join(cwd,'app/dist/HOSTSTORM-Mail-win32-x64/HOSTSTORM-Mail.exe');
 const state=path.join(process.env.RUNNER_TEMP||cwd,'hoststorm-mail-smoke');
 const app=await electron.launch({executablePath:exe,args:['--config-dir-path',state,'--disable-gpu'],timeout:90000});
 try{
  await app.firstWindow({timeout:90000});
  let window;
  const until=Date.now()+90000;
  while(Date.now()<until && !window){
    for(const w of app.windows()) {
      try { if(await w.getByRole('heading',{name:'HOSTSTORM Mail',exact:true}).isVisible()) {window=w;break;} } catch(_) {}
    }
    if(!window) await new Promise(resolve=>setTimeout(resolve,500));
  }
  if(!window)throw new Error('HOSTSTORM onboarding did not appear');
  assert.ok(await window.getByText('HOSTSTORM',{exact:true}).count());
  await window.getByText('HOSTSTORM',{exact:true}).click();
  await window.getByText(/Digite seu e-mail e a senha da caixa/).waitFor();
  assert.equal(await app.evaluate(({app})=>app.getName()),'HOSTSTORM Mail');
  assert.ok((await app.evaluate(({app})=>app.getPath('userData'))).includes('hoststorm-mail-smoke'));
  fs.mkdirSync(path.join(cwd,'hoststorm-evidence'),{recursive:true});
  await window.screenshot({path:path.join(cwd,'hoststorm-evidence/onboarding.png')});
  const detect=await window.evaluate(async()=>require(require('path').join(AppEnv.getLoadSettings().resourcePath,'internal_packages/onboarding/lib/hoststorm-discovery.js')).discoverHoststormSettings('qa@hoststorm.net'));
  assert.equal(detect.imap_host,'mail.hoststorm.com.br');assert.equal(detect.smtp_security,'STARTTLS');
  console.log('Packaged app starts; HOSTSTORM form and live domain detection verified. No account login or message sent.');
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exit(1)});
