const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const source = readFileSync(new URL('../src/leaderboard.ts', `file://${__filename}`), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const context = { exports: {} };
vm.runInNewContext(compiled, context);
const { rankLift, rankTotals, gymMaster, toKg, formatWeight } = context.exports;

const record = (userId, lift, weight, date = 1, unit = 'lbs') => ({ userId, lift, weight, unit, date });
const ids = list => Array.from(list, entry => entry.userId);

test('ranks one best lift per person across units', () => {
    const ranked = rankLift([
        record('ann', 'bench', 200),
        record('ann', 'bench', 225),
        record('bob', 'bench', 105, 1, 'kg'), // about 231 lbs
        record('bob', 'squat', 500),
    ], 'bench');
    assert.deepEqual(ids(ranked), ['bob', 'ann']);
    assert.equal(ranked[1].weight, 225);
});

test('ties go to whoever lifted it first', () => {
    const records = [record('late', 'squat', 300, 2), record('early', 'squat', 300, 1)];
    assert.deepEqual(ids(rankLift(records, 'squat')), ['early', 'late']);
    assert.deepEqual(ids(rankTotals(records)), ['early', 'late']);
});

test('the gym master has the highest total', () => {
    const records = [
        record('presser', 'bench', 400),
        record('allround', 'squat', 300),
        record('allround', 'bench', 200),
        record('allround', 'deadlift', 350),
    ];
    assert.equal(gymMaster(records).userId, 'allround');
    assert.equal(gymMaster([]), undefined);
});

test('formats weights in either unit without conversion drift', () => {
    const kg = toKg(record('ann', 'squat', 315));
    assert.equal(formatWeight(kg, 'lbs'), '315 lbs');
    assert.equal(formatWeight(kg, 'kg'), '142.9 kg');
});
