import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateQuote } from './index.mjs';

const sample = Object.freeze({
  gramsPerPiece: '25', piecesPerCarton: 500, quantity: 12000,
  unit: 'tonne', price: '1800', extras: '60',
});
const quote = patch => calculateQuote({ ...sample, ...patch });
const rates = { piece: '0.045', carton: '22.5', kg: '1.8', tonne: '1800', thousand: '45' };

for (const [unit, price] of Object.entries(rates)) {
  test('equivalent ' + unit + ' quote', () => {
    assert.deepEqual(quote({ unit, price }), {
      netKg: '300', cartons: 24, lastCartonPieces: 500,
      goods: '540.00', total: '600.00', rates,
    });
  });
}

test('partial carton bills only pieces ordered, with charges added once', () => {
  const r = quote({ quantity: 12001 });
  assert.equal(r.cartons, 25);
  assert.equal(r.lastCartonPieces, 1);
  assert.equal(r.netKg, '300.025');
  assert.equal(r.goods, '540.05');
  assert.equal(r.total, '600.05');
});

test('one piece, exact decimal half-up rounding and optional charges', () => {
  const r = quote({ unit: 'piece', price: '1.005', quantity: '1', extras: undefined });
  assert.equal(r.cartons, 1);
  assert.equal(r.lastCartonPieces, 1);
  assert.equal(r.total, '1.01');
  assert.equal(r.netKg, '0.025');
});

test('total does not use the rounded rate or rounded goods', () => {
  const r = quote({ unit: 'carton', piecesPerCarton: 3, price: 1, quantity: 2,
    extras: '0.005', moneyDigits: 2, rateDigits: 1 });
  assert.equal(r.rates.piece, '0.3');
  assert.equal(r.goods, '0.67');
  assert.equal(r.total, '0.67');
  assert.equal(quote({ unit: 'carton', piecesPerCarton: 3, price: 1 }).rates.piece,
    '0.333333333333333333');
});

test('smallest mass and price stay visible at sufficient precision', () => {
  const r = quote({ quantity: 1, gramsPerPiece: '0.000001', price: '0.000001',
    moneyDigits: 18, extras: 0 });
  assert.equal(r.netKg, '0.000000001');
  assert.equal(r.rates.piece, '0.000000000000000001');
  assert.equal(r.total, '0.000000000000000001');
});

test('large intermediates beyond safe floating point range are exact', () => {
  const r = quote({ quantity: 1000000000, gramsPerPiece: 1000000000,
    price: 1000000000, extras: 0, moneyDigits: 0 });
  assert.equal(r.total, '1000000000000000000000');
  assert.equal(r.cartons, 2000000);
  assert.equal(r.netKg, '1000000000000000');
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
});

test('carton counts recover the original quantity including exact multiples', () => {
  for (const size of [1, 3, 20, 500]) {
    for (const n of [1, size, size + 1, size * 10 - 1, size * 10]) {
      const r = quote({ quantity: n, piecesPerCarton: size });
      assert.ok(r.lastCartonPieces > 0 && r.lastCartonPieces <= size);
      assert.equal((r.cartons - 1) * size + r.lastCartonPieces, n);
    }
  }
});

test('rejects invalid units, misspelled fields, decimal numbers and malformed text', () => {
  for (const v of [null, undefined, [], '']) assert.throws(() => calculateQuote(v), TypeError);
  for (const patch of [{unit:'ton'}, {unit:'__proto__'}, {unit:['piece']}, {extra:1},
    {quantity:'1.1'}, {piecesPerCarton:2.5}, {price:0.1}, {price:'0.1234567'},
    {price:'1e6'}, {price:'1,000'}, {price:' 5'}, {price:Infinity}, {extras:-1},
    {gramsPerPiece:NaN}, {quantity:undefined}, {quantity:'1'.repeat(10000)}]) {
    assert.throws(() => quote(patch), TypeError);
  }
});

test('rejects nonpositive inputs, out-of-range values and bad precision', () => {
  for (const patch of [{price:0}, {quantity:0}, {piecesPerCarton:0}, {gramsPerPiece:0},
    {quantity:1000000001}, {price:'1000000000.000001'}, {moneyDigits:25}, {rateDigits:-1},
    {moneyDigits:1.2}, {rateDigits:'3'}]) assert.throws(() => quote(patch), RangeError);
});

