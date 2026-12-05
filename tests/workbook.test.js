const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const Core = require('../web/app.js');
const XLSX = require('../web/vendor/xlsx.full.min.js');
const lock = require('../native/package-lock.json');

const bundle = readFileSync(path.join(__dirname, '../web/vendor/xlsx.full.min.js'));
assert.equal(createHash('sha256').update(bundle).digest('hex'), 'cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41');
assert.equal(XLSX.version, '0.20.3');
assert.equal(lock.packages['node_modules/xlsx'].version, XLSX.version);

const source = [['time', 'signal'], [0, 1.5], [0.25, -3]];
const book = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(source), 'Measurements');
for (const bookType of ['xls', 'xlsx']) {
  const bytes = XLSX.write(book, { bookType, type: 'array' });
  const imported = XLSX.read(bytes, { type: 'array' });
  const matrix = XLSX.utils.sheet_to_json(imported.Sheets[imported.SheetNames[0]], { header: 1, raw: true });
  assert.deepEqual(matrix, source);
  const result = Core.fromMatrix(matrix);
  assert.deepEqual(result.headers, ['time', 'signal']);
  assert.deepEqual(Core.numericColumn(result, 'signal'), [1.5, -3]);
}
console.log('workbook imports and vendor integrity: PASS');
