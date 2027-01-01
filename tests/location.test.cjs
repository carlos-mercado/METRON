const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const source = readFileSync(new URL('../src/location.ts', `file://${__filename}`), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const context = { exports: {} };
vm.runInNewContext(compiled, context);
const { distanceMeters, formatDistance } = context.exports;

test('measures distance between two points', () => {
    assert.equal(distanceMeters({ lat: 36, lng: -119 }, { lat: 36, lng: -119 }), 0);
    assert.equal(Math.round(distanceMeters({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })), 111195);
});

test('shows miles or kilometers to match the weight unit', () => {
    assert.equal(formatDistance(1609.344, 'lbs'), '1.0 mi');
    assert.equal(formatDistance(1500, 'kg'), '1.5 km');
});
