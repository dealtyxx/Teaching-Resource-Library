/* 代数系统与群论页面共用的计算。纯函数，不接触页面；tools 与 Node 都可以直接引用。
   约定与教材一致：置换 p∘q 先作用 q 再作用 p；左陪集 gH={g∘h}；运算表第 a 行第 b 列是 a∗b。 */
(function (root) {
  'use strict';
  const range = n => Array.from({ length: n }, (_, i) => i), mod = (a, n) => ((a % n) + n) % n;
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
  const pow = (a, k, n) => { let r = 1 % n; for (; k > 0; k--) r = r * a % n; return r; };

  /* ---- 一个集合配一个运算 ---- */
  const system = (name, els, op, extra) => Object.assign({ name, els, op }, extra);
  /** 各条性质第一个不成立的例子；成立时为 null。 */
  const closureFail = s => { for (const a of s.els) for (const b of s.els) if (!s.els.includes(s.op(a, b))) return [a, b, s.op(a, b)]; return null; };
  const assocFail = s => { for (const a of s.els) for (const b of s.els) for (const c of s.els) {
    const left = s.op(s.op(a, b), c), right = s.op(a, s.op(b, c)); if (left !== right) return [a, b, c, left, right]; } return null; };
  const commFail = s => { for (const a of s.els) for (const b of s.els) if (s.op(a, b) !== s.op(b, a)) return [a, b, s.op(a, b), s.op(b, a)]; return null; };
  const identity = s => { const e = s.els.find(x => s.els.every(a => s.op(x, a) === a && s.op(a, x) === a)); return e === undefined ? null : e; };
  const inverse = (s, a, e) => { const b = s.els.find(x => s.op(a, x) === e && s.op(x, a) === e); return b === undefined ? null : b; };
  /** 依次查封闭、结合、单位元、逆元，停在第一条不成立的。level：0 不封闭，1 广群，2 半群，3 独异点，4 群。 */
  function axioms(s) {
    const closed = closureFail(s); if (closed) return { level: 0, fail: 'closure', witness: closed, e: null };
    const assoc = assocFail(s); if (assoc) return { level: 1, fail: 'assoc', witness: assoc, e: identity(s) };
    const e = identity(s); if (e === null) return { level: 2, fail: 'identity', witness: null, e };
    const lone = s.els.find(a => inverse(s, a, e) === null);
    return lone === undefined ? { level: 4, fail: null, witness: null, e } : { level: 3, fail: 'inverse', witness: lone, e };
  }
  const order = (s, a, e) => { let x = a, k = 1; while (x !== e) { x = s.op(x, a); k++; if (k > s.els.length) return null; } return k; };

  const addMod = n => system('⟨Z' + sub(n) + ', +' + sub(n) + '⟩', range(n), (a, b) => (a + b) % n);
  const mulMod = n => system('⟨Z' + sub(n) + ', ×' + sub(n) + '⟩', range(n), (a, b) => a * b % n);
  const mulNonzero = n => system('⟨Z' + sub(n) + '−{0}, ×' + sub(n) + '⟩', range(n).slice(1), (a, b) => a * b % n);
  const units = n => system('⟨Z' + sub(n) + '*, ×' + sub(n) + '⟩', range(n).filter(x => gcd(x, n) === 1), (a, b) => a * b % n);
  const subMod = n => system('⟨Z' + sub(n) + ', 减法 mod ' + n + '⟩', range(n), (a, b) => mod(a - b, n));
  const maxOn = n => system('⟨{0,…,' + (n - 1) + '}, max⟩', range(n), Math.max);
  function sub(n) { return String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]); }

  /* ---- 置换：写成像的串，'231' 表示 1→2、2→3、3→1 ---- */
  const composePerm = (p, q) => q.split('').map(i => p[i - 1]).join('');
  function cycles(p) {
    const seen = new Set(), out = [];
    for (let i = 1; i <= p.length; i++) { if (seen.has(i)) continue; const c = []; let x = i;
      while (!seen.has(x)) { seen.add(x); c.push(x); x = +p[x - 1]; } if (c.length > 1) out.push('(' + c.join('') + ')'); }
    return out.join('') || 'e';
  }
  const permGroup = (name, images) => { const names = images.map(cycles), by = Object.fromEntries(names.map((n, i) => [n, images[i]]));
    return system(name, names, (a, b) => cycles(composePerm(by[a], by[b])), { image: by }); };
  const S3 = permGroup('S₃', ['123', '213', '321', '132', '231', '312']);
  const D4 = permGroup('D₄', ['1234', '2341', '3412', '4123', '2143', '4321', '3214', '1432']);
  const K4 = system('K₄', ['e', 'a', 'b', 'c'], (x, y) => x === 'e' ? y : y === 'e' ? x : x === y ? 'e' : ['a', 'b', 'c'].find(z => z !== x && z !== y));

  /* ---- 子群、陪集、商群 ---- */
  function subsetTest(G, H) {
    const e = identity(G), r = { e, nonempty: H.length > 0, closure: null, identity: H.includes(e), inverse: null };
    for (const a of H) for (const b of H) if (!r.closure && !H.includes(G.op(a, b))) r.closure = [a, b, G.op(a, b)];
    for (const a of H) if (r.inverse === null && !H.includes(inverse(G, a, e))) r.inverse = [a, inverse(G, a, e)];
    r.ok = r.nonempty && !r.closure && r.identity && !r.inverse;
    return r;
  }
  function generated(G, gens) {
    const out = [identity(G)];
    for (let i = 0; i < out.length; i++) for (const g of gens) { const x = G.op(out[i], g); if (!out.includes(x)) out.push(x); }
    return G.els.filter(x => out.includes(x));
  }
  function allSubgroups(G) {
    const found = new Map();
    for (const a of G.els) for (const b of G.els) for (const c of G.els) { const H = generated(G, [a, b, c]); found.set(H.join(), H); }
    return [...found.values()].sort((x, y) => x.length - y.length);
  }
  const inOrder = (G, xs) => G.els.filter(x => xs.includes(x));
  const leftCoset = (G, g, H) => inOrder(G, H.map(h => G.op(g, h)));
  const rightCoset = (G, H, g) => inOrder(G, H.map(h => G.op(h, g)));
  function cosets(G, H) { const out = []; for (const g of G.els) if (!out.some(c => c.includes(g))) out.push(leftCoset(G, g, H)); return out; }
  /** 第一个使 g∘h∘g⁻¹ 离开 H 的例子；H 正规时为 null。 */
  function normalFail(G, H) {
    const e = identity(G);
    for (const g of G.els) for (const h of H) { const x = G.op(G.op(g, h), inverse(G, g, e)); if (!H.includes(x)) return { g, h, x }; }
    return null;
  }

  /* ---- 映射 ---- */
  /** f(x)=kx mod m，从 Z_n 到 Z_m：分别检查加法、乘法和 1。 */
  function ringMap(n, m, k) {
    const f = range(n).map(x => k * x % m), r = { f, add: null, mul: null, one: f[1 % n] === 1 % m };
    for (const a of range(n)) for (const b of range(n)) {
      if (!r.add && f[(a + b) % n] !== (f[a] + f[b]) % m) r.add = [a, b, f[(a + b) % n], (f[a] + f[b]) % m];
      if (!r.mul && f[a * b % n] !== f[a] * f[b] % m) r.mul = [a, b, f[a * b % n], f[a] * f[b] % m];
    }
    return r;
  }
  const remainders = (m1, m2, r1, r2) => range(m1 * m2).filter(x => x % m1 === r1 && x % m2 === r2);

  /* ---- 幂与离散对数 ---- */
  const powers = (g, p) => { const out = []; let x = 1; do { x = x * g % p; out.push(x); } while (x !== 1 && out.length < p); return out; };
  const discreteLog = (g, y, p) => { const i = powers(g, p).indexOf(y); return i < 0 ? null : i + 1; };

  /* ---- 方块纹样：n×n 的格子，八种对称变换 ---- */
  const MOVES = {
    e: { name: '不动', at: (r, c, n) => [r, c] }, r: { name: '顺时针转 90°', at: (r, c, n) => [c, n - 1 - r] },
    r2: { name: '转 180°', at: (r, c, n) => [n - 1 - r, n - 1 - c] }, r3: { name: '逆时针转 90°', at: (r, c, n) => [n - 1 - c, r] },
    h: { name: '左右翻', at: (r, c, n) => [r, n - 1 - c] }, v: { name: '上下翻', at: (r, c, n) => [n - 1 - r, c] },
    d: { name: '沿主对角线翻', at: (r, c, n) => [c, r] }, u: { name: '沿副对角线翻', at: (r, c, n) => [n - 1 - c, n - 1 - r] },
  };
  /** 把每一格搬到新位置，返回新的纹样。 */
  function movePattern(rows, move) { const n = rows.length, out = range(n).map(() => Array(n).fill(''));
    rows.forEach((row, r) => [...row].forEach((x, c) => { const [a, b] = MOVES[move].at(r, c, n); out[a][b] = x; })); return out.map(x => x.join('')); }
  function changedCell(rows, move) { const now = movePattern(rows, move);
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows.length; c++) if (rows[r][c] !== now[r][c]) return { r, c, from: rows[r][c], to: now[r][c] }; return null; }
  /** 先做 b 再做 a 相当于哪一个变换。用一个没有对称的 3×3 纹样比较。 */
  function composeMove(a, b) { const probe = ['abc', 'def', 'ghi'], want = movePattern(movePattern(probe, b), a).join();
    return Object.keys(MOVES).find(m => movePattern(probe, m).join() === want); }
  const MoveGroup = system('正方形的对称变换', Object.keys(MOVES), composeMove);
  const symmetries = rows => Object.keys(MOVES).filter(m => !changedCell(rows, m));
  /** 从一些格子出发，反复施加所选变换能到达的全部格子，写成 "行,列"。 */
  function orbit(cells, gens, n) { const out = cells.slice();
    for (let i = 0; i < out.length; i++) for (const g of gens) { const [r, c] = out[i].split(',').map(Number), k = MOVES[g].at(r, c, n).join(); if (!out.includes(k)) out.push(k); }
    return out; }

  /* ---- 合并规则：在小范围内找反例 ---- */
  function lawFails(values, merge, same) {
    const eq = same || ((x, y) => x === y), r = { comm: null, assoc: null, idem: null };
    for (const a of values) { if (!r.idem && !eq(merge(a, a), a)) r.idem = [a, merge(a, a)];
      for (const b of values) { if (!r.comm && !eq(merge(a, b), merge(b, a))) r.comm = [a, b, merge(a, b), merge(b, a)];
        for (const c of values) { const x = merge(merge(a, b), c), y = merge(a, merge(b, c)); if (!r.assoc && !eq(x, y)) r.assoc = [a, b, c, x, y]; } } }
    return r;
  }

  /* ---- 置换-代换小密码：8 位，两个 4 位代换盒，一次位置换 ---- */
  const BOX = [12, 5, 6, 11, 9, 0, 10, 13, 3, 14, 15, 8, 4, 7, 1, 2], SHUFFLE = [0, 4, 1, 5, 2, 6, 3, 7];
  const nibble = bits => parseInt(bits, 2), bits4 = v => v.toString(2).padStart(4, '0');
  const substitute = b => bits4(BOX[nibble(b.slice(0, 4))]) + bits4(BOX[nibble(b.slice(4))]);
  const shuffle = b => { const out = []; [...b].forEach((x, i) => { out[SHUFFLE[i]] = x; }); return out.join(''); };
  const xor = (a, b) => [...a].map((x, i) => x ^ b[i]).join('');
  function encryptRounds(text, key, rounds, useBox) { const out = [text]; let x = text;
    for (let i = 0; i < rounds; i++) { x = xor(x, key.slice(i) + key.slice(0, i)); if (useBox) x = substitute(x); x = shuffle(x); out.push(x); } return out; }
  const differ = (a, b) => [...a].filter((x, i) => x !== b[i]).length;

  const api = { range, mod, gcd, pow, sub, system, closureFail, assocFail, commFail, identity, inverse, axioms, order, addMod, mulMod, mulNonzero, units, subMod, maxOn,
    composePerm, cycles, permGroup, S3, D4, K4, subsetTest, generated, allSubgroups, leftCoset, rightCoset, cosets, normalFail, ringMap, remainders, powers, discreteLog,
    MOVES, movePattern, changedCell, composeMove, MoveGroup, symmetries, orbit, lawFails, encryptRounds, substitute, shuffle, xor, differ, SHUFFLE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.AlgebraMath = api;
})(typeof window === 'object' ? window : globalThis);
