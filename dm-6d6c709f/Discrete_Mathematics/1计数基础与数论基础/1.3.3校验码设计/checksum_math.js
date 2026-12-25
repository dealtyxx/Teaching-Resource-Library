/* ISBN-10 与 Luhn 校验位。纯计算，不接触页面。 */
(function (root) {
  'use strict';
  /** 前 9 位 d₁…d₉ 的加权和 S = Σ i·dᵢ。校验位 c 满足 S + 10c ≡ 0 (mod 11)，即 c = S mod 11；10 记为 X。 */
  function isbn10(nine) {
    const sum = nine.reduce((s, d, i) => s + (i + 1) * d, 0), check = sum % 11;
    return { sum, check, symbol: check === 10 ? 'X' : String(check), total: sum + 10 * check };
  }
  /** 从右数第 1、3、5… 位加倍，两位数再把两位数字相加；校验位使总和是 10 的倍数。 */
  function luhn(digits) {
    const sum = digits.slice().reverse().reduce((s, d, i) => { const v = i % 2 ? d : 2 * d; return s + (v > 9 ? v - 9 : v); }, 0);
    return { sum, check: (10 - sum % 10) % 10 };
  }
  const api = { isbn10, luhn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ChecksumMath = api;
})(typeof self !== 'undefined' ? self : this);
