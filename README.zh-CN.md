# 紧固件重量与报价换算

SilverMount 维护的独立 JavaScript ES 模块，可在本地比较件价、箱价、千克价、公吨价和千件价。无第三方依赖，无网络请求。

[English](README.md) · [网页版计算工具](https://silvermount-boltscale.pages.dev/zh/)

## 使用

将 `index.mjs` 与调用脚本放在同一目录，建议使用 Node.js 20 或更高版本。在项目目录运行 `node --test` 即可执行测试。

```js
import { calculateQuote } from './index.mjs';

const result = calculateQuote({
  gramsPerPiece: '25',
  piecesPerCarton: 500,
  quantity: 12001,
  unit: 'tonne',
  price: '1800',
  extras: '60'
});

console.log(result.total);            // '600.05'
console.log(result.netKg);            // '300.025'
console.log(result.cartons);          // 25
console.log(result.lastCartonPieces); // 1
console.log(result.rates.piece);      // '0.045'
```

示例假设每件净重 25 克，每箱 500 件，订购 12,001 件，公吨价 1,800，整单额外包装和运费 60。货款精确值为 540.045，加上费用后按两位小数四舍五入，总价为 600.05。数字仅作演示，采购前请核对实际单重和计价条件。

## 输入规则

- `gramsPerPiece` 填同规格产品的实测单件净重，单位为克，不含包装。`quantity` 为订购件数，`piecesPerCarton` 为每箱件数，二者必须是整数。
- `price` 是一个计价单位的价格。`unit` 可取 `piece`（件）、`carton`（箱）、`kg`（千克）、`tonne`（公吨，1,000 千克）或 `thousand`（千件）。
- `extras` 仅填整单另计的包装、运费等费用，默认为 0。金额使用同一币种，不做汇率转换，不自动计算税费。
- 数值上限为 10 亿，除 `extras` 可为零外均须为正数。整数可传数字或纯数字字符串。小数必须传字符串，例如 `'0.045'`。整数部分最多 10 位，小数部分最多 6 位，不接受千位分隔符、正负号、指数或币种符号。
- 可选参数 `moneyDigits` 和 `rateDigits` 分别控制总金额和单价的显示精度，使用 0 至 24 的整数数字，默认分别为 2 和 18。
- 格式错误、缺少参数、多余字段和未知计价单位会抛出 `TypeError`。不允许的零值、超出上限或无效精度会抛出 `RangeError`。

## 结果

总净重 `netKg` 等于单件克重乘件数再除以 1,000。箱数 `cartons` 向上取整，末箱装满时 `lastCartonPieces` 返回整箱件数。货款按订购件数等比例折算，如供应商只售整箱，先将订购件数调整至整箱倍数。

`rates` 给出五种不含额外费用的等效单价。`goods` 是货款，`total` 是未舍入货款与额外费用之和再四舍五入。计算过程采用 BigInt 分数运算。极小价格可能因显示精度不足而显示为零，请按需调高精度。两个箱数相关字段为数字，其余数值为十进制字符串，可直接序列化为 JSON。

