/* Keep the unmodified GPL Mailspring engine under its original component name. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../app'));
const candidates = [root, path.join(root, 'resources/app'), path.join(root, 'resources/app.asar.unpacked')];
let found = false;
for (const directory of candidates) {
  for (const extension of ['', '.exe']) {
    const original = path.join(directory, 'mailsync' + extension);
    const named = path.join(directory, 'mailspring-sync' + extension);
    if (fs.existsSync(original)) {
      assert.ok(!fs.existsSync(named), 'Refusing to overwrite an existing sync engine');
      fs.renameSync(original, named);
      console.log('Preserved native component name:', path.relative(root, named));
      found = true;
    } else if (fs.existsSync(named)) found = true;
  }
}
assert.ok(found, 'No packaged native sync engine was found');
