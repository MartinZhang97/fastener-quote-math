/**
 * @typedef {string|number} Decimal Decimal text or a safe integer.
 * @typedef {'piece'|'carton'|'kg'|'tonne'|'thousand'} Unit
 */

const SCALE = 1_000_000n;
const MAX = 1_000_000_000n;
const FIELDS = new Set([
  'gramsPerPiece', 'piecesPerCarton', 'quantity', 'unit', 'price', 'extras',
  'moneyDigits', 'rateDigits',
]);

function parse(value, name, integer = false) {
  if (typeof value === 'number' && Number.isSafeInteger(value)) value = String(value);
  const pattern = integer ? /^\d{1,10}$/ : /^\d{1,10}(?:\.\d{1,6})?$/;
  if (typeof value !== 'string' || !pattern.test(value)) {
    throw new TypeError(name + (integer
      ? ' must be a whole count'
      : ' must be decimal text with up to six fractional digits or a safe integer'));
  }
  const [whole, frac = ''] = value.split('.');
  const n = integer ? BigInt(whole) : BigInt(whole + frac.padEnd(6, '0'));
  if (n > MAX * (integer ? 1n : SCALE) || (n === 0n && name !== 'extras')) {
    throw new RangeError(name + ' is outside the allowed range');
  }
  return n;
}

function precision(n, name) {
  if (!Number.isInteger(n) || n < 0 || n > 24) {
    throw new RangeError(name + ' must be an integer from 0 to 24');
  }
  return n;
}

// Round the final non-negative fraction half up, never the intermediate price.
function format(num, den, digits, trim = false) {
  const scaled = num * 10n ** BigInt(digits);
  const rounded = (scaled + den / 2n) / den;
  const s = rounded.toString().padStart(digits + 1, '0');
  if (!digits) return s;
  const decimal = s.slice(0, -digits) + '.' + s.slice(-digits);
  return trim ? decimal.replace(/0+$/, '').replace(/\.$/, '') : decimal;
}

/**
 * Estimate one line of identical parts. No IO, currency conversion or tax rules.
 * @param {object} input
 * @param {Decimal} input.gramsPerPiece Net mass, excluding packaging.
 * @param {Decimal} input.piecesPerCarton Whole pieces in a full carton.
 * @param {Decimal} input.quantity Whole pieces purchased.
 * @param {Unit} input.unit Unit covered by the quoted price.
 * @param {Decimal} input.price Price for one quoted unit.
 * @param {Decimal} [input.extras=0] Extra charges for the entire order.
 * @param {number} [input.moneyDigits=2] Decimal places in monetary totals.
 * @param {number} [input.rateDigits=18] Maximum decimal places in rates.
 */
export function calculateQuote(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Expected a quote object');
  }
  for (const name of Object.keys(input)) {
    if (!FIELDS.has(name)) throw new TypeError('Unknown field: ' + name);
  }
  const { gramsPerPiece, piecesPerCarton, quantity, unit, price,
    extras = 0, moneyDigits = 2, rateDigits = 18 } = input;
  const weight = parse(gramsPerPiece, 'gramsPerPiece');
  const size = parse(piecesPerCarton, 'piecesPerCarton', true);
  const count = parse(quantity, 'quantity', true);
  const amount = parse(price, 'price');
  const fees = parse(extras, 'extras');
  precision(moneyDigits, 'moneyDigits');
  precision(rateDigits, 'rateDigits');

  // Each factor represents the unit's mass in millionths of a gram.
  const factors = {
    piece: weight,
    carton: size * weight,
    kg: 1000n * SCALE,
    tonne: 1_000_000n * SCALE,
    thousand: 1000n * weight,
  };
  if (typeof unit !== 'string' || !Object.hasOwn(factors, unit)) {
    throw new TypeError('unit must be piece, carton, kg, tonne or thousand');
  }
  const basis = factors[unit];
  const denominator = SCALE * basis;
  const goods = amount * count * weight;
  const rates = Object.fromEntries(Object.entries(factors).map(([key, factor]) =>
    [key, format(amount * factor, denominator, rateDigits, true)]));

  return {
    netKg: format(weight * count, 1000n * SCALE, 9, true),
    cartons: Number((count + size - 1n) / size),
    lastCartonPieces: Number((count - 1n) % size + 1n),
    goods: format(goods, denominator, moneyDigits),
    total: format(goods + fees * basis, denominator, moneyDigits),
    rates,
  };
}

