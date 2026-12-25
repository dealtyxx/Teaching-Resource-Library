/**
 * 连心桥 - 环同态与同构可视化
 */

/* ---- 映射的计算：只有纯函数，可在 Node 中检查。映射 φ:R₁→R₂，四种环、四种规则。 ---- */
const RingHom = (function () {
    const mod = (a, n) => ((a % n) + n) % n;
    const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    /** n 为 0 表示无限环；shown 是图中画出的元素，tests 是寻找反例时用的元素。 */
    const RINGS = {
        Z: { name: '整数环 ℤ', sign: 'ℤ', n: 0, shown: span(-6, 6), tests: span(-12, 12) },
        Z6: { name: '模6环 ℤ/6ℤ', sign: 'ℤ/6ℤ', n: 6, shown: span(0, 5), tests: span(0, 5) },
        Z12: { name: '模12环 ℤ/12ℤ', sign: 'ℤ/12ℤ', n: 12, shown: span(0, 11), tests: span(0, 11) },
        R: { name: '实数环 ℝ', sign: 'ℝ', n: 0, real: true, shown: [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3], tests: span(-12, 12).map(x => x / 4) }
    };
    const RULES = {
        identity: { name: '恒等映射', f: x => x, why: 'φ(a+b)=a+b，φ(a·b)=a·b，两边写出来就相同' },
        double: { name: '倍映射', f: x => 2 * x, why: '2(a+b)=2a+2b' },
        mod: { name: '模映射', f: x => x, why: '先加（乘）再取余数，与先取余数再加（乘）结果相同' },
        zero: { name: '零映射', f: () => 0, why: '0+0=0，0·0=0' }
    };
    /** φ(x)；算出的值不在目标环中时返回 null。 */
    function image(src, tgt, rule, x) {
        const y = RULES[rule].f(x), T = RINGS[tgt];
        if (T.real) return y;
        if (!Number.isInteger(y)) return null;
        return T.n ? mod(y, T.n) : y;
    }
    const plus = (r, a, b) => RINGS[r].n ? mod(a + b, RINGS[r].n) : a + b;
    const times = (r, a, b) => RINGS[r].n ? mod(a * b, RINGS[r].n) : a * b;
    const multiples = d => `${d}ℤ = {…, −${d}, 0, ${d}, …}`;
    const list = xs => '{' + xs.map(x => String(x).replace('-', '−')).join(', ') + '}';

    function analyse(src, tgt, rule) {
        const S = RINGS[src], T = RINGS[tgt], f = x => image(src, tgt, rule, x);
        const out = { src, tgt, rule, pairs: S.n * S.n, stray: S.tests.find(x => f(x) === null) };
        if (out.stray !== undefined) return Object.assign(out, { defined: false, hom: false, iso: false });
        const order = [...S.tests].sort((a, b) => Number.isInteger(b) - Number.isInteger(a) || Math.abs(a) - Math.abs(b) || b - a), fail = (op) => {
            for (const a of order) for (const b of order) { const whole = f(op(src, a, b)), parts = op(tgt, f(a), f(b)); if (whole !== parts) return [a, b, op(src, a, b), whole, parts]; }
            return null;
        };
        out.defined = true; out.add = fail(plus); out.mul = fail(times); out.one = f(1) === 1;
        out.hom = !out.add && !out.mul && out.one;
        // 有限环逐个计算；从 ℤ 出发、目标有限时，一个周期内的值就是全部的值
        const finite = S.n ? S.tests : (T.n && !S.real ? span(0, T.n - 1) : null), image0 = rule === 'zero' ? [0] : finite ? [...new Set(finite.map(f))].sort((a, b) => a - b) : null;
        out.image = image0 ? list(image0) : rule === 'double' ? (S.real ? 'ℝ' : multiples(2)) : S.sign;
        out.imageSet = image0;
        const zeros = S.n ? S.tests.filter(x => f(x) === 0) : null;
        out.kernel = zeros ? list(zeros) : rule === 'zero' ? S.sign : T.n ? multiples(rule === 'double' ? T.n / 2 : T.n) : '{0}';
        out.inKernel = x => f(x) === 0;
        out.injective = S.n ? new Set(S.tests.map(f)).size === S.n : rule !== 'zero' && !T.n;
        out.surjective = T.n ? image0.length === T.n : !image0 && (T.real ? !!S.real : rule !== 'double');
        out.iso = out.hom && out.injective && out.surjective;
        // 同态时：陪集 x+Ker 与像中的元素一一对应
        if (out.hom) {
            if (S.n) out.fibres = image0.map(y => [list(S.tests.filter(x => f(x) === y)), y]);
            else if (T.n) out.fibres = image0.map(y => [`${y}+${T.n}ℤ`, y]);
            else out.fibres = null;
            if (S.n) { const K = zeros; out.ideal = S.tests.every(r => K.every(k => f(times(src, r, k)) === 0 && K.every(j => f(plus(src, k, mod(-j, S.n))) === 0))); } else out.ideal = true;
        }
        return out;
    }
    return { RINGS, RULES, image, plus, times, analyse, list };
})();
if (typeof module === 'object' && module.exports) module.exports = RingHom;

/* ---- 页面 ---- */
if (typeof document === 'object') (function () {
    const $ = id => document.getElementById(id);
    const mappingType = $('mappingType'), sourceRing = $('sourceRing'), targetRing = $('targetRing'), mappingRule = $('mappingRule');
    const area = $('visualizationArea'), infoContent = $('infoContent'), checks = [$('checkAdd'), $('checkMul'), $('checkOne'), $('checkBijective')];
    const welcome = area.innerHTML, show = v => String(v).replace('-', '−');
    let built = false, seen = new Set();

    const MESSAGES = {
        homomorphism: ['⟷', '环同态 - 连通共建', '同态像一座桥：两边的加法和乘法都对得上，过了桥规则不走样。'],
        isomorphism: ['≅', '环同构 - 等价共融', '同构要求一一对应，并且加法、乘法都保持。名称不同，结构相同。'],
        kernel: ['⊚', '核 - 归到零的元素', '核是映到 0 的全部元素。核里的差别在桥的另一边看不见，所以核越大，合并得越多。'],
        image: ['⊃', '像 - 到达的范围', '像是目标环中真正被映到的元素。像不一定是整个目标环。']
    };

    const analyse = () => RingHom.analyse(sourceRing.value, targetRing.value, mappingRule.value);
    const p = html => `<p class="info-text">${html}</p>`;
    function formula() {
        const n = RingHom.RINGS[targetRing.value].n;
        return { identity: 'φ(x) = x', double: 'φ(x) = 2x', mod: `φ(x) = x mod ${n}`, zero: 'φ(x) = 0' }[mappingRule.value] + (n && mappingRule.value !== 'zero' && mappingRule.value !== 'mod' ? `（结果再对 ${n} 取余数）` : '');
    }

    function updateIdeology() {
        const [icon, title, message] = MESSAGES[mappingType.value], card = $('ideologyCard');
        card.querySelector('.card-icon').textContent = icon; card.querySelector('.card-title').textContent = title; card.querySelector('.card-content').textContent = message;
    }
    /** 目标环没有模数时，“x mod n”没有意义，不提供。 */
    function updateRuleChoices() {
        const mod = mappingRule.querySelector('option[value="mod"]'); mod.disabled = !RingHom.RINGS[targetRing.value].n;
        if (mod.disabled && mappingRule.value === 'mod') mappingRule.value = 'identity';
    }
    function clearChecks() {
        checks.forEach(item => { item.classList.remove('valid', 'invalid'); item.querySelector('.check-icon').textContent = '?'; });
        $('score').textContent = '–';
    }

    function ringSet(ring, type, a) {
        const R = RingHom.RINGS[ring], set = document.createElement('div'); set.className = 'ring-set';
        const title = document.createElement('div'); title.className = 'ring-title'; title.textContent = R.name;
        const box = document.createElement('div'); box.className = `ring-elements ${type}`; box.id = `${type}-elements`;
        const dots = () => { const d = document.createElement('div'); d.className = 'ring-more'; d.textContent = '…'; d.title = '还有无穷多个元素'; return d; };
        if (!R.n) box.append(dots());
        const hit = new Set(RingHom.RINGS[a.src].tests.map(x => RingHom.image(a.src, a.tgt, a.rule, x)));
        R.shown.forEach(x => {
            const item = document.createElement('div'); item.className = `element-item ${type}`; item.textContent = show(x); item.dataset.value = x;
            if (type === 'source') {
                if (mappingType.value === 'kernel' && a.defined && a.inKernel(x)) item.classList.add('kernel');
                item.addEventListener('click', () => select(x, item));
            } else if (mappingType.value === 'image' && hit.has(x)) item.classList.add('image');
            box.append(item);
        });
        if (!R.n) box.append(dots());
        set.append(title, box); return set;
    }

    function draw() {
        const a = analyse(); built = true; seen = new Set(); $('mappedCount').textContent = '0';
        $('vizTitle').textContent = `${RingHom.RINGS[a.src].name} → ${RingHom.RINGS[a.tgt].name}`;
        $('vizSubtitle').textContent = `${RingHom.RULES[a.rule].name}：${formula()}`;
        const box = document.createElement('div'); box.className = 'mapping-container';
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'arrow-svg');
        svg.innerHTML = '<defs><marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><polygon points="0 0, 10 3, 0 6" fill="#d63b1d" opacity="0.6"/></marker></defs>';
        box.append(svg, ringSet(a.src, 'source', a), ringSet(a.tgt, 'target', a)); area.replaceChildren(box);
        arrows(svg, a); describe(a);
    }

    function arrows(svg, a) {
        svg.querySelectorAll('.mapping-arrow').forEach(n => n.remove());
        const at = svg.getBoundingClientRect(), targets = new Map([...area.querySelectorAll('.element-item.target')].map(n => [+n.dataset.value, n]));
        area.querySelectorAll('.element-item.source').forEach(n => {
            const t = targets.get(RingHom.image(a.src, a.tgt, a.rule, +n.dataset.value)); if (!t) return;
            const s = n.getBoundingClientRect(), g = t.getBoundingClientRect(), x1 = s.right - at.left, y1 = s.top + s.height / 2 - at.top, x2 = g.left - at.left, y2 = g.top + g.height / 2 - at.top;
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('class', 'mapping-arrow');
            line.setAttribute('d', `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${(y1 + y2) / 2 - 30} ${x2} ${y2}`); line.setAttribute('stroke-dasharray', '5,5'); svg.append(line);
        });
    }

    function select(x, item) {
        const y = RingHom.image(sourceRing.value, targetRing.value, mappingRule.value, x);
        area.querySelectorAll('.element-item.selected').forEach(n => n.classList.remove('selected')); item.classList.add('selected');
        const t = [...area.querySelectorAll('.element-item.target')].find(n => +n.dataset.value === y); if (t) t.classList.add('selected');
        seen.add(x); $('mappedCount').textContent = seen.size;
        infoContent.innerHTML = y === null ? `<div class="info-formula">${show(RingHom.RULES[mappingRule.value].f(x))} 不在目标环中</div>${p(`${show(x)} 在目标环中没有像，所以这条规则不是映射。`)}`
            : `<div class="info-formula">φ(${show(x)}) = ${show(y)}</div>${p(t ? `元素 ${show(x)} 映到 ${show(y)}。` : `元素 ${show(x)} 映到 ${show(y)}，它在图外。`)}`;
    }

    /** 不是映射时的说明。 */
    const stray = a => p(`φ(${show(a.stray)}) 算出来是 ${show(RingHom.RULES[a.rule].f(a.stray))}，不在${RingHom.RINGS[a.tgt].name}里。这条规则不是从 ${RingHom.RINGS[a.src].sign} 到 ${RingHom.RINGS[a.tgt].sign} 的映射，谈不上同态。`);

    /** 核是理想、陪集与像一一对应。 */
    function theorem(a) {
        const S = RingHom.RINGS[a.src];
        if (!a.hom) return p(`φ 不是环同态（点“验证性质”看哪一条不成立），所以这里不谈核是理想和基本定理。`);
        const ideal = S.n ? `逐一检查：r 取遍 ${S.sign}，k 取遍 Ker(φ)，r·k 仍映到 0；核中两数的差也映到 0。` : `φ(k)=0 时 φ(r·k)=φ(r)·φ(k)=0，φ(k−j)=0。`;
        const rows = a.fibres ? p('每个陪集里的元素映到同一个值，不同的陪集映到不同的值：') + `<ul class="fibre-list">${a.fibres.map(([c, y]) => `<li>${c} ↔ ${y}</li>`).join('')}</ul>` : p('核只有 0，每个陪集 x+{0} 只有一个元素，正好对应 φ(x)。');
        return p(`<strong>核是理想：</strong>${ideal}`) + rows + p(`<strong>环同态基本定理：</strong>${S.sign}/Ker(φ) ≅ Im(φ)${a.fibres ? `，两边都有 ${a.fibres.length} 个元素` : ''}。`);
    }

    function describe(a) {
        let html = p(`<strong>映射：</strong>${RingHom.RINGS[a.src].name} → ${RingHom.RINGS[a.tgt].name}`) + `<div class="info-formula">${formula()}</div>`;
        if (!a.defined) html += stray(a);
        else if (mappingType.value === 'kernel') html += p(`<strong>${a.hom ? '核 Ker(φ)' : '映到 0 的元素'}：</strong>${a.kernel}`) + theorem(a);
        else if (mappingType.value === 'image') html += p(`<strong>像 Im(φ)：</strong>${a.image}${a.surjective ? '，就是整个目标环' : '，不是整个目标环'}。`) + theorem(a);
        else html += p(mappingType.value === 'isomorphism' ? '同构 = 环同态 + 双射。点“验证性质”逐条检查。' : '点“验证性质”，检查加法、乘法和 1 是否都保持。点源环中的元素，看它映到哪里。');
        if (!RingHom.RINGS[a.src].n || !RingHom.RINGS[a.tgt].n) html += p('无限环只画出一部分元素，“…”表示还有无穷多个。');
        infoContent.innerHTML = html;
    }

    function verify() {
        if (!built) draw();
        const a = analyse(); describe(a);
        if (!a.defined) { clearChecks(); return; }
        const finite = RingHom.RINGS[a.src].n, why = RingHom.RULES[a.rule].why, why1 = finite ? `检查了全部 ${a.pairs} 对 a、b` : why;
        const say = (w, s) => `a=${show(w[0])}，b=${show(w[1])} 时，φ(a${s}b)=φ(${show(w[2])})=${show(w[3])}，而 φ(a)${s}φ(b)=${show(w[4])}`;
        const bijective = a.injective && a.surjective, rows = [
            [!a.add, '加法保持', a.add ? say(a.add, '+') : why1],
            [!a.mul, '乘法保持', a.mul ? say(a.mul, '·') : why1],
            [a.one, 'φ(1)=1', a.one ? '1 映到 1' : `φ(1)=${show(RingHom.image(a.src, a.tgt, a.rule, 1))}`],
            [bijective, '双射', bijective ? '不同元素的像不同，目标环每个元素都被映到' : [a.injective ? '' : '有不同的元素映到同一个值，不是单射', a.surjective ? '' : `像是 ${a.image}，不是满射`].filter(Boolean).join('；')]];
        rows.forEach(([ok], i) => { checks[i].classList.toggle('valid', ok); checks[i].classList.toggle('invalid', !ok); checks[i].querySelector('.check-icon').textContent = ok ? '✓' : '✗'; });
        $('score').textContent = rows.filter(r => r[0]).length + '/4';
        infoContent.insertAdjacentHTML('beforeend', p('<strong>验证结果：</strong>') + rows.map(([ok, name, reason]) => p(`${ok ? '✓' : '✗'} ${name}：${reason}。`)).join('')
            + `<div class="info-formula">${a.iso ? '★ 是环同构' : a.hom ? '✓ 是环同态，不是同构' : !a.add && !a.mul ? '✗ 保持加法和乘法，但 φ(1)≠1，按定义 11.1.12 不是环同态' : '✗ 不是环同态'}</div>`);
    }

    function changed() { updateRuleChoices(); updateIdeology(); clearChecks(); if (built) draw(); }
    function reset() {
        [mappingType, sourceRing, targetRing, mappingRule].forEach(s => { s.selectedIndex = Math.max(0, [...s.options].findIndex(o => o.defaultSelected)); });
        built = false; seen = new Set(); area.innerHTML = welcome; updateRuleChoices(); updateIdeology(); clearChecks(); $('mappedCount').textContent = '0';
        $('vizTitle').textContent = '环同态映射可视化'; $('vizSubtitle').textContent = '点击"构建桥梁"开始探索'; infoContent.innerHTML = p('选择映射类型和环结构开始');
    }
    [mappingType, sourceRing, targetRing, mappingRule].forEach(s => s.addEventListener('change', changed));
    $('buildBridgeBtn').addEventListener('click', draw); $('verifyBtn').addEventListener('click', verify); $('resetBtn').addEventListener('click', reset);
    window.addEventListener('resize', () => { const svg = area.querySelector('.arrow-svg'); if (svg) arrows(svg, analyse()); });
    changed();
})();
