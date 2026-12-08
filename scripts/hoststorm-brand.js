/* Reproducible HOSTSTORM geometric icon, no image libraries needed. */
const fs = require('fs'); const path = require('path'); const zlib = require('zlib');
const root=path.resolve(__dirname,'..');
function crc(buffer){let c=0xffffffff;for(const b of buffer){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,data){const name=Buffer.from(type);const head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([head,name,data,tail])}
function png(size){
 const raw=Buffer.alloc((size*4+1)*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const nx=x/size,ny=y/size,off=y*(size*4+1)+1+x*4;
  const t=(nx+ny)/2;let rgba=[Math.round(137-35*t),Math.round(125-38*t),Math.round(247-20*t),255];
  const margin=.03,r=.17;const cx=Math.max(margin+r,Math.min(1-margin-r,nx));const cy=Math.max(margin+r,Math.min(1-margin-r,ny));
  if(Math.hypot(nx-cx,ny-cy)>r)rgba[3]=0;
  const box=nx>.21&&nx<.79&&ny>.31&&ny<.72;
  const edge=box&&(nx<.235||nx>.765||ny<.335||ny>.695);
  const flap=box&&Math.abs(ny-(.335+.32*(1-Math.abs((nx-.5)/.29))))<.018;
  if(edge||flap)rgba=[255,255,255,255];
  for(let i=0;i<4;i++)raw[off+i]=rgba[i];
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(size,0);h.writeUInt32BE(size,4);h[8]=8;h[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
function write(name,data){const p=path.join(root,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,data)}
const sizes=[16,24,32,48,64,128,256], images=sizes.map(png), header=Buffer.alloc(6+16*sizes.length);header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4);let offset=header.length;
sizes.forEach((n,i)=>{let p=6+i*16;header[p]=n===256?0:n;header[p+1]=header[p];header.writeUInt16LE(1,p+4);header.writeUInt16LE(32,p+6);header.writeUInt32LE(images[i].length,p+8);header.writeUInt32LE(offset,p+12);offset+=images[i].length});
write('app/build/resources/win/mailspring-square.ico',Buffer.concat([header,...images]));
write('app/static/images/mailspring.png',png(256));
for(const [folder,name] of [['preferences/providers','ic-settings-account-hoststorm'],['onboarding/providers','setup-icon-provider-hoststorm']]){
 for(const [suffix,size] of [['',64],['@1x',64],['@2x',128]])write('app/static/images/'+folder+'/'+name+suffix+'.png',png(size));
}
console.log('HOSTSTORM icons generated');

for(const size of [75,150])write('app/build/resources/win/mailspring-'+size+'px.png',png(size));
const oldManifest=path.join(root,'app/build/resources/win/mailspring.VisualElementsManifest.xml');
if(fs.existsSync(oldManifest))write('app/build/resources/win/HOSTSTORM-Mail.VisualElementsManifest.xml',fs.readFileSync(oldManifest));
