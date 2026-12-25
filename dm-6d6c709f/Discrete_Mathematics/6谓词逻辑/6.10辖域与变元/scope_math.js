/* 辖域、约束出现与自由出现、换名、代入（教材定义 6.2.2 至 6.2.5）。纯计算，不接触页面。
   公式写法：∀ ∃ ¬ ∧ ∨ → ↔ ( )，原子如 P(x)、R(x,y)。量词的辖域是紧随其后的原子、否定式、量词式或括号内的整个公式。 */
(function (root) {
  'use strict';
  function tokenize(text) {
    const out = [], re = /\s*([∀∃¬∧∨→↔(),]|[A-Z]|[a-z][0-9]?)/y;
    let at = 0;
    while (at < text.length) {
      re.lastIndex = at;
      const m = re.exec(text);
      if (!m) throw new Error('第 ' + (at + 1) + ' 个字符不能识别');
      out.push(m[1]); at = re.lastIndex;
    }
    return out;
  }

  /** 节点记下起止记号的下标，便于在原式上标出辖域和每一次出现。 */
  function parse(text) {
    const tokens = tokenize(text);
    let i = 0;
    const need = t => { if (tokens[i] !== t) throw new Error('缺少 ' + t); i++; };
    function unary() {
      const start = i, t = tokens[i];
      if (t === '¬') { i++; const body = unary(); return { kind: '¬', body, start, end: i }; }
      if (t === '∀' || t === '∃') {
        const variable = tokens[i + 1];
        if (!/^[a-z]/.test(variable || '')) throw new Error('量词后面要写变元');
        i += 2;
        const body = unary();
        return { kind: 'q', symbol: t, variable, body, start, end: i };
      }
      if (t === '(') { i++; const body = level(0); need(')'); return { kind: '(', body, start, end: i }; }
      if (!/^[A-Z]$/.test(t || '')) throw new Error('这里应当是一个公式');
      i++; need('(');
      const args = [];
      for (;;) {
        if (!/^[a-z]/.test(tokens[i] || '')) throw new Error('谓词的括号里要写变元');
        args.push({ name: tokens[i], at: i }); i++;
        if (tokens[i] === ',') { i++; continue; }
        need(')'); break;
      }
      return { kind: 'atom', name: t, args, start, end: i };
    }
    const OPS = [['↔'], ['→'], ['∨'], ['∧']];
    function level(k) {
      if (k === OPS.length) return unary();
      const start = i;
      let left = level(k + 1);
      while (OPS[k].includes(tokens[i])) {
        const kind = tokens[i]; i++;
        const right = k < 2 ? level(k) : level(k + 1);   // → 与 ↔ 只在加括号时连用，这里不会遇到歧义写法
        left = { kind, left, right, start, end: i };
      }
      return left;
    }
    const tree = level(0);
    if (i !== tokens.length) throw new Error('公式末尾有多余内容');
    return { tokens, tree };
  }

  const join = tokens => tokens.join('');

  /** 逐处判断：boundBy 是约束它的量词（从左到右编号，从 0 起），自由出现为 null。 */
  function analyse(text) {
    const { tokens, tree } = parse(text), quantifiers = [], occurrences = [];
    (function walk(n, scope) {
      if (n.kind === 'atom') {
        for (const a of n.args) {
          const hit = scope.filter(q => q.variable === a.name).pop();
          if (hit) hit.binds++;
          occurrences.push({ variable: a.name, at: a.at, free: !hit, boundBy: hit ? hit.index : null, inside: scope.map(q => q.index) });
        }
      } else if (n.kind === 'q') {
        const q = { index: quantifiers.length, symbol: n.symbol, variable: n.variable, at: n.start, from: n.body.start, to: n.body.end, binds: 0 };
        quantifiers.push(q); walk(n.body, scope.concat(q));
      } else if (n.left) { walk(n.left, scope); walk(n.right, scope); } else walk(n.body, scope);
    })(tree, []);
    const free = [...new Set(occurrences.filter(o => o.free).map(o => o.variable))].sort();
    return { tokens, tree, quantifiers, occurrences, free, closed: free.length === 0 };
  }

  function replaceAt(tokens, places, name) { const copy = tokens.slice(); for (const at of places) copy[at] = name; return join(copy); }

  /** 约束变元换名：新变元不能在该量词的辖域中出现（定义 6.2.4）。naive 是不顾条件硬换的结果。 */
  function rename(text, index, name) {
    const a = analyse(text), q = a.quantifiers[index];
    const places = a.occurrences.filter(o => o.boundBy === index).map(o => o.at);
    const naive = replaceAt(a.tokens, places.concat(q.at + 1), name);
    const clash = a.tokens.slice(q.from, q.to).includes(name) && name !== q.variable;
    return { ok: !clash, formula: clash ? null : naive, naive, changed: places.length };
  }

  /** 自由变元代入 F[t/x]：只换自由出现，t 落入同名量词的辖域就是被捕获（定义 6.2.5）。 */
  function substitute(text, variable, term) {
    const a = analyse(text), spots = a.occurrences.filter(o => o.free && o.variable === variable);
    const captured = spots.filter(o => o.inside.some(k => a.quantifiers[k].variable === term));
    const naive = replaceAt(a.tokens, spots.map(o => o.at), term);
    const by = captured.length ? a.quantifiers[captured[0].inside.filter(k => a.quantifiers[k].variable === term).pop()] : null;
    return { ok: !captured.length, formula: captured.length ? null : naive, naive, changed: spots.length,
      capturedBy: by && by.symbol + by.variable };
  }

  /** 先把会捕获 term 的量词换成新名字，再代入：这才是 F[term/variable]。 */
  function substituteSafely(text, variable, term) {
    let current = text;
    for (let guard = 0; guard < 8; guard++) {
      if (substitute(current, variable, term).ok) return { before: current, formula: substitute(current, variable, term).formula };
      const a = analyse(current), used = new Set(a.tokens.filter(t => /^[a-z]/.test(t)).concat(variable, term));
      const spot = a.occurrences.find(o => o.free && o.variable === variable && o.inside.some(k => a.quantifiers[k].variable === term));
      const index = spot.inside.filter(k => a.quantifiers[k].variable === term).pop();
      current = rename(current, index, ['z', 'w', 'u', 'v', 's', 't'].find(n => !used.has(n))).formula;
    }
    return null;
  }

  function evaluate(tree, domain, relations, env) {
    switch (tree.kind) {
      case 'atom': return !!relations[tree.name][tree.args.map(a => env[a.name]).join(',')];
      case '¬': return !evaluate(tree.body, domain, relations, env);
      case '(': return evaluate(tree.body, domain, relations, env);
      case 'q': { const test = v => evaluate(tree.body, domain, relations, Object.assign({}, env, { [tree.variable]: v }));
        return tree.symbol === '∀' ? domain.every(test) : domain.some(test); }
      case '∧': return evaluate(tree.left, domain, relations, env) && evaluate(tree.right, domain, relations, env);
      case '∨': return evaluate(tree.left, domain, relations, env) || evaluate(tree.right, domain, relations, env);
      case '→': return !evaluate(tree.left, domain, relations, env) || evaluate(tree.right, domain, relations, env);
      default: return evaluate(tree.left, domain, relations, env) === evaluate(tree.right, domain, relations, env);
    }
  }

  function signature(tree, out) {
    out = out || {};
    if (tree.kind === 'atom') out[tree.name] = tree.args.length;
    for (const part of [tree.body, tree.left, tree.right]) if (part) signature(part, out);
    return out;
  }

  /** 在两个个体的论域里找一种解释，使两个公式真假不同；找不到返回 null（只说明这个小论域里没有，不是证明）。 */
  function distinguish(one, two) {
    const a = analyse(one), b = analyse(two), domain = ['甲', '乙'];
    const arity = Object.assign(signature(a.tree), signature(b.tree)), cells = [];
    for (const name of Object.keys(arity).sort()) {
      let rows = [[]];
      for (let k = 0; k < arity[name]; k++) rows = rows.flatMap(r => domain.map(v => r.concat(v)));
      rows.forEach(r => cells.push([name, r.join(',')]));
    }
    const free = [...new Set(a.free.concat(b.free))].sort();
    if (cells.length + free.length > 14) return null;
    for (let code = 0; code < 1 << (cells.length + free.length); code++) {
      const relations = {}, env = {};
      cells.forEach(([name, key], i) => { (relations[name] = relations[name] || {})[key] = code >> i & 1; });
      free.forEach((v, i) => { env[v] = domain[code >> (cells.length + i) & 1]; });
      const x = evaluate(a.tree, domain, relations, env), y = evaluate(b.tree, domain, relations, env);
      if (x !== y) return { relations, env, values: [x, y] };
    }
    return null;
  }

  /** 把公式写成 Python 的 all / any；自由变元成为函数参数。 */
  function toPython(text) {
    const a = analyse(text);
    const show = n => n.kind === 'atom' ? n.name + '(' + n.args.map(x => x.name).join(', ') + ')'
      : n.kind === '¬' ? 'not ' + wrap(n.body) : n.kind === '(' ? show(n.body)
      : n.kind === 'q' ? (n.symbol === '∀' ? 'all' : 'any') + '(' + show(n.body) + ' for ' + n.variable + ' in D)'
      : n.kind === '→' ? '(not ' + wrap(n.left) + ') or ' + wrap(n.right)
      : wrap(n.left) + ({ '∧': ' and ', '∨': ' or ', '↔': ' == ' })[n.kind] + wrap(n.right);
    const simple = n => n.kind === 'atom' || n.kind === 'q' || (n.kind === '(' && simple(n.body));
    const wrap = n => simple(n) ? show(n) : '(' + show(n.kind === '(' ? n.body : n) + ')';
    return 'def F(' + a.free.join(', ') + '):\n    return ' + show(a.tree);
  }

  const api = { parse, analyse, rename, substitute, substituteSafely, evaluate, signature, distinguish, toPython };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ScopeMath = api;
})(typeof window === 'undefined' ? globalThis : window);
