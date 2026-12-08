/* Assemble Windows/app assets from the company's approved logo variants. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const asset = name => fs.readFileSync(path.join(root, 'branding', name));
function write(name, data) {
  const destination = path.join(root, name);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, data);
}
function ico(sizes, read) {
  const images = sizes.map(read);
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((size, i) => {
    const entry = 6 + i * 16;
    header[entry] = size === 256 ? 0 : size; header[entry + 1] = header[entry];
    header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(images[i].length, entry + 8); header.writeUInt32LE(offset, entry + 12);
    offset += images[i].length;
  });
  return Buffer.concat([header, ...images]);
}
const icon = ico([16, 24, 32, 48, 64, 128, 256], size => asset(`icons/${size}.png`));
for (const name of ['HOSTSTORM-Mail.ico', 'mailspring-square.ico', 'mailspring.ico']) write('app/build/resources/win/' + name, icon);
write('app/static/images/mailspring.png', asset('icons/256.png'));
write('app/static/images/hoststorm-wordmark.png', asset('hoststorm-wordmark.png'));
write('app/build/resources/win/loading.gif', asset('hoststorm-loading.gif'));
for (const [folder, name] of [['preferences/providers', 'ic-settings-account-hoststorm'], ['onboarding/providers', 'setup-icon-provider-hoststorm']]) {
  for (const [suffix, size] of [['', 64], ['@1x', 64], ['@2x', 128]]) {
    write(`app/static/images/${folder}/${name}${suffix}.png`, asset(`icons/${size}.png`));
  }
}
for (const size of [75, 150]) write(`app/build/resources/win/mailspring-${size}px.png`, asset(`icons/${size}.png`));
const manifest = path.join(root, 'app/build/resources/win/mailspring.VisualElementsManifest.xml');
if (fs.existsSync(manifest)) write('app/build/resources/win/HOSTSTORM-Mail.VisualElementsManifest.xml', fs.readFileSync(manifest));
for (const [state, variant] of [['Zero', 'zero'], ['Full', null], ['Full-UnreadItems', 'unread'], ['Full-NewItems', 'new']]) {
  const read = size => asset(variant ? `tray/${variant}-${size}.png` : `icons/${size}.png`);
  for (const theme of ['', '-dark']) {
    const base = `app/internal_packages/system-tray/assets/win32/MenuItem-Inbox-${state}${theme}`;
    write(base + '.ico', ico([16, 32], read));
    write(base + '.png', read(16)); write(base + '@2x.png', read(32));
  }
}
console.log('HOSTSTORM company logo, Windows icons and notification tray assets generated.');

