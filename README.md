# fastener-quote-math

A dependency-free ES module for comparing fastener prices by piece, carton, kilogram, metric tonne or thousand pieces. It also calculates order net weight, carton count and the last carton fill. Maintained by SilverMount.

[中文说明](README.zh-CN.md) · [Related web calculator](https://silvermount-boltscale.pages.dev/)

## Run locally

Use Node.js 20+ or a modern browser supporting ES modules, BigInt and Object.hasOwn. Save `index.mjs` next to your script. No package installation, credentials or network access required. From the project directory run `node --test`.

```js
import { calculateQuote } from './index.mjs';

const order = {
  gramsPerPiece: '25',
  piecesPerCarton: 500,
  quantity: 12001,
  unit: 'tonne',
  price: '1800',
  extras: '60'
};

console.log(calculateQuote(order));
// {
//   netKg: '300.025', cartons: 25, lastCartonPieces: 1,
//   goods: '540.05', total: '600.05',
//   rates: { piece: '0.045', carton: '22.5', kg: '1.8',
//            tonne: '1800', thousand: '45' }
// }
```

These are illustrative numbers. The estimate assumes identical pieces, proportional billing and order-level charges paid once. A 500-piece carton priced at 22.50 gives the same result as 1,800 per metric tonne for this sample.

## Inputs

| Property | Meaning |
| --- | --- |
| `gramsPerPiece` | Measured net grams per part. Exclude packaging. |
| `quantity`, `piecesPerCarton` | Whole pieces ordered and full carton capacity. |
| `price`, `unit` | Price of one `piece`, `carton`, `kg`, `tonne` (1,000 kg) or `thousand` (1,000 pieces). |
| `extras` | Optional additional packing and freight for the order. Defaults to zero. |
| `moneyDigits`, `rateDigits` | Optional integer numbers from 0 to 24. Defaults to 2 fixed decimal places for amounts and up to 18 for rates. |

Supply measurements and prices as plain decimal strings such as `'0.045'`. Use at most ten integer digits, a dot and up to six fractional digits. Safe integer numbers are also accepted. Counts accept only integers or strings of digits. The range is positive through 1,000,000,000 inclusive, with zero allowed for `extras`. Omit grouping separators, currency symbols, signs and exponents. Pass all monetary inputs in one currency. No exchange rates, taxes or duties are inferred.

Invalid formats, missing inputs, unknown keys and unsupported units throw `TypeError`. Zero where prohibited, values above the limit and invalid precision throw `RangeError`.

## Interpretation and precision

- Multiply the quoted price by the ratio of the desired unit mass to the quoted unit mass. A carton contains exactly `piecesPerCarton` pieces. Equivalent `rates` exclude extras.
- Net kilograms equal grams per piece times quantity divided by 1,000. The carton count rounds up. A full last carton reports its actual capacity. For full-carton-only orders, adjust the quantity before calling.
- The module evaluates fractions with BigInt and rounds half up only at display boundaries. `total` includes extras added to the **unrounded** goods value. Low display precision can show a small positive value as zero. Increase the relevant precision if needed.
- Only the two counts are numbers. All other outputs are decimal strings. Net weight is exact to nine decimal places, with trailing zeros removed. Output can be serialized with JSON directly.

Use actual supplier weights and confirm pack sizes and billing terms before ordering. The calculation is an estimate.

