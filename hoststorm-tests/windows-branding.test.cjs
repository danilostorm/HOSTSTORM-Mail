const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function fixture(iconAvailable=true){
 const p=path.win32,profile='C:\\Users\\qa',folder=p.join(profile,'AppData/Local/HOSTSTORMMail/app-1.0.2');
 const appdata=p.join(profile,'AppData/Roaming'),root=p.dirname(folder);
 const pinned=p.join(appdata,'Microsoft/Internet Explorer/Quick Launch/User Pinned/TaskBar');
 const start=p.join(appdata,'Microsoft/Windows/Start Menu/Programs/HOSTSTORM Mail.lnk');
 const desktop=p.join(profile,'Desktop/HOSTSTORM Mail.lnk');
 const custom=p.join(pinned,'My Mail.lnk'),foreign=p.join(pinned,'Other App.lnk');
 const records=new Map([
  [start,{target:p.join(root,'Update.exe'),args:'--processStart HOSTSTORM-Mail.exe --background',description:'Personal shortcut'}],
  [desktop,{target:p.join(root,'HOSTSTORM-Mail.exe'),args:'',description:'Mail'}],
  [custom,{target:p.join(folder,'HOSTSTORM-Mail.exe'),args:'--background',description:'Pinned'}],
  [foreign,{target:'C:\\Other\\other.exe',args:'--custom',description:'Unrelated'}],
 ]);
 const icon=p.join(folder,'resources/HOSTSTORM-Mail.ico'),writes=[],exports={};
 const context={exports,module:{exports},process:{execPath:p.join(folder,'HOSTSTORM-Mail.exe'),env:{APPDATA:appdata,USERPROFILE:profile}},console:{warn(){}},setTimeout,
  require(name){
   if(name==='path')return p;
   if(name==='fs')return {existsSync:file=>records.has(file)||file===pinned||(file===icon&&iconAvailable),readdirSync:()=>['My Mail.lnk','Other App.lnk']};
   if(name==='electron')return {shell:{readShortcutLink:file=>({...records.get(file)}),writeShortcutLink:(file,operation,details)=>writes.push({file,operation,details})}};
   return require(name);
  }};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/src/browser/windows-updater.js'),'utf8'),context);
 return {run:exports.refreshBrandShortcuts,writes,records,icon,foreign};
}
test('refreshes owned desktop, Start Menu and pinned icons without changing launch arguments',()=>{
 const f=fixture();f.run();assert.equal(f.writes.length,3);
 for(const write of f.writes){const old=f.records.get(write.file);assert.equal(write.operation,'update');assert.equal(write.details.target,old.target);assert.equal(write.details.args,old.args);assert.equal(write.details.description,old.description);assert.equal(write.details.icon,f.icon);assert.equal(write.details.appUserModelId,'com.squirrel.HOSTSTORMMail.HOSTSTORM-Mail');}
});
test('never changes another application pinned to the taskbar',()=>{
 const f=fixture();f.run();assert.ok(f.writes.every(write=>write.file!==f.foreign));
});
test('missing icon leaves existing shortcuts intact',()=>{
 const f=fixture(false);f.run();assert.equal(f.writes.length,0);
});
