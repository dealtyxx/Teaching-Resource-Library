/**
 * 群同态与同构可视化系统
 * Group Homomorphism & Isomorphism Visualization
 */

// DOM Elements
if (typeof document === 'undefined') globalThis.document = { querySelectorAll: () => [], getElementById: () => null };   // 在 Node 中只检查计算
const conceptButtons = document.querySelectorAll('.concept-btn');
const mappingSelect = document.getElementById('mappingSelect');
const sourceElements = document.getElementById('sourceElements');
const targetElements = document.getElementById('targetElements');
const sourceTitle = document.getElementById('sourceTitle');
const targetTitle = document.getElementById('targetTitle');
const mappingName = document.getElementById('mappingName');
const propHomomorphism = document.getElementById('propHomomorphism');
const propInjective = document.getElementById('propInjective');
const propSurjective = document.getElementById('propSurjective');
const propIsomorphism = document.getElementById('propIsomorphism');
const kernelValue = document.getElementById('kernelValue');
const kernelDesc = document.getElementById('kernelDesc');
const conceptTitle = document.getElementById('conceptTitle');
const conceptContent = document.getElementById('conceptContent');
const mainTitle = document.getElementById('mainTitle');
const mainSubtitle = document.getElementById('mainSubtitle');
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const ideologyTitle = document.getElementById('ideologyTitle');
const ideologyText = document.getElementById('ideologyText');
const analogyText = document.getElementById('analogyText');
const animateBtn = document.getElementById('animateBtn');
const resetBtn = document.getElementById('resetBtn');

// State
let currentConcept = 'homomorphism';
let currentMapping = 'mod6';   // 打开页面时改用选择框里的值

// Concept Data
const CONCEPTS = {
    homomorphism: {
        name: '群同态',
        nameEn: 'Homomorphism',
        title: '组织协作',
        quote: '"各美其美，美人之美，美美与共，天下大同。"',
        author: '— 费孝通',
        ideology: '群同态体现了组织间的协作精神。不同组织虽有各自特色，但通过保持"运算规则"的一致性，可以实现有效沟通和互相学习。',
        analogy: '如同国际合作中的"互学互鉴"，各国保持自身特色的同时，通过共同遵守的规则（保持运算）实现有效交流。',
        conceptInfo: `
            <p><strong>数学定义:</strong> 映射φ:G→H满足φ(ab)=φ(a)φ(b)。</p>
            <p><strong>核心思想:</strong> 保持运算结构的映射。</p>
            <p><strong>社会意义:</strong> 组织间的有效沟通机制。</p>
        `
    },
    monomorphism: {
        name: '单群同态',
        nameEn: 'Monomorphism',
        title: '忠诚传达',
        quote: '"言必信，行必果。"',
        author: '— 《论语·子路》',
        ideology: '单群同态是单射的同态，象征着信息的忠诚传递。每个源信息都有唯一对应的目标，不会产生混淆或失真。',
        analogy: '如同忠实的翻译，准确传达每一个概念，不会将不同的原意翻译成相同的词汇，保证信息的准确性。',
        conceptInfo: `
            <p><strong>数学定义:</strong> 单射的群同态，Ker(φ)={e}。</p>
            <p><strong>核心特征:</strong> 不同元素映射到不同元素。</p>
            <p><strong>社会意义:</strong> 信息无损、忠实传递。</p>
        `
    },
    epimorphism: {
        name: '满群同态',
        nameEn: 'Epimorphism',
        title: '全覆盖服务',
        quote: '"为人民服务。"',
        author: '— 毛泽东',
        ideology: '满群同态是满射的同态，体现了服务的全覆盖性。目标群的每个元素都能被触及，确保没有遗漏。',
        analogy: '如同精准扶贫政策，确保每一个需要帮助的对象都能得到服务，不遗漏任何一个群体。',
        conceptInfo: `
            <p><strong>数学定义:</strong> 满射的群同态，Im(φ)=H。</p>
            <p><strong>核心特征:</strong> 目标群的每个元素都有原像。</p>
            <p><strong>社会意义:</strong> 服务全覆盖，不遗漏。</p>
        `
    },
    isomorphism: {
        name: '群同构',
        nameEn: 'Isomorphism',
        title: '平等伙伴',
        quote: '"我们的会议应该求同而存异。"',
        author: '— 周恩来，1955 年亚非会议',
        ideology: '群同构是既单又满的同态，代表两个组织本质上相同。虽然表面形式可能不同，但结构完全一致，可以建立平等的伙伴关系。',
        analogy: '如同不同国家间的平等合作，虽然文化背景不同，但在共同价值观和合作机制上达成一致，形成真正的伙伴关系。',
        conceptInfo: `
            <p><strong>数学定义:</strong> 双射的群同态，有逆映射。</p>
            <p><strong>核心特征:</strong> 两个群结构完全相同。</p>
            <p><strong>社会意义:</strong> 平等伙伴关系，互利共赢。</p>
        `
    },
    kernel: {
        name: '同态核',
        nameEn: 'Kernel',
        title: '合并的差异',
        quote: '"海纳百川，有容乃大。"',
        author: '— 林则徐',
        ideology: '同态核是映到单位元的全部元素。它们原来各不相同，映过去以后都成了单位元，彼此的差别被合并了。核越大，合并得越多；核只有单位元时，什么也没有合并。求同存异，先要说清楚哪些差别可以不计。',
        analogy: '如同把许多意见归成几类：归类以后看到的是共同点，类里面的差别暂时放下。只看类别，就还原不出每一条意见。',
        conceptInfo: `
            <p><strong>数学定义:</strong> Ker(φ)={g∈G|φ(g)=e'}。</p>
            <p><strong>核心特征:</strong> 映射到单位元的所有元素。</p>
            <p><strong>社会意义:</strong> 求同存异，说清哪些差别被合并。</p>
        `
    }
};

// ---- 映射实例：每个映射都写出两边的运算，性质由程序计算或说明理由 ----
// S₃ 的元素按“先右后左”命名：r=(123)，s=(23)，rs 表示先做 s 再做 r。
const S3_ELEMENTS = ['e', 'r', 'r²', 's', 'rs', 'r²s'];
function composeS3(x, y) {
    const i = S3_ELEMENTS.indexOf(x), j = S3_ELEMENTS.indexOf(y), flipped = i > 2;
    const turn = (((flipped ? i - j : i + j) % 3) + 3) % 3;
    return S3_ELEMENTS[turn + (flipped !== (j > 2) ? 3 : 0)];
}
const MATRICES = { I: [1, 0, 0, 1], A: [1, 1, 0, 1], B: [2, 0, 0, 1], C: [0, 1, 1, 0], D: [2, 1, 1, 1], E: [2, 0, 0, 3] };
const determinant = ([a, b, c, d]) => a * d - b * c;
const timesMatrix = ([a, b, c, d], [p, q, r, s]) => [a * p + b * r, a * q + b * s, c * p + d * r, c * q + d * s];
const remainder = (a, n) => ((a % n) + n) % n;

const MAPPINGS = {
    mod6: {
        sourceGroup: 'ℤ', targetGroup: 'ℤ₆', shown: [-6, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7], targets: [0, 1, 2, 3, 4, 5], rule: 'φ(n) = n mod 6',
        map: n => remainder(n, 6), source: (a, b) => a + b, target: (a, b) => remainder(a + b, 6), identity: 0, finite: false, reason: '先加再取余数，与先取余数再加，结果相同',
        isInjective: false, isSurjective: true, kernel: '6ℤ = {…, −12, −6, 0, 6, 12, …}', kernelDesc: '所有 6 的倍数', image: 'ℤ₆', normal: 'ℤ 是交换群，它的子群都是正规子群。', cosets: 'r+6ℤ ↔ r（r=0,1,…,5），共 6 个陪集。', theorem: 'ℤ/6ℤ ≅ ℤ₆'
    },
    sign: {
        sourceGroup: 'S₃', targetGroup: '{+1, −1}', shown: S3_ELEMENTS, targets: ['+1', '−1'], rule: '偶置换映到 +1，奇置换映到 −1',
        map: x => S3_ELEMENTS.indexOf(x) < 3 ? '+1' : '−1', source: composeS3, target: (a, b) => a === b ? '+1' : '−1', identity: '+1', finite: true,
        kernelDesc: '所有偶置换，就是交错群 A₃。r=(123)，s=(23)，rs 表示先做 s 再做 r', theorem: 'S₃/A₃ ≅ {+1, −1}'
    },
    det: {
        sourceGroup: 'GL₂(ℝ)', targetGroup: 'ℝ*', shown: Object.keys(MATRICES), targets: [1, 2, -1, 6, '…'], rule: 'φ(M) = det M',
        map: x => determinant(MATRICES[x]), source: null, target: (a, b) => a * b, identity: 1, finite: false, reason: 'det(MN) = det M · det N', pairs: () => { const k = Object.keys(MATRICES); return k.every(x => k.every(y => determinant(timesMatrix(MATRICES[x], MATRICES[y])) === determinant(MATRICES[x]) * determinant(MATRICES[y]))); },
        isInjective: false, isSurjective: true, kernel: 'SL₂(ℝ) = {M | det M = 1}', kernelDesc: '所有行列式为 1 的矩阵。图中 I=[1 0; 0 1]，A=[1 1; 0 1]，B=[2 0; 0 1]，C=[0 1; 1 0]，D=[2 1; 1 1]，E=[2 0; 0 3]', image: 'ℝ*', normal: 'det(PMP⁻¹)=det M，所以共轭不改变行列式，SL₂(ℝ) 是正规子群。', cosets: '行列式相同的矩阵在同一个陪集里，M·SL₂(ℝ) ↔ det M。', theorem: 'GL₂(ℝ)/SL₂(ℝ) ≅ ℝ*'
    },
    inclusion: {
        sourceGroup: 'ℤ', targetGroup: 'ℚ', shown: [-2, -1, 0, 1, 2], targets: ['…', -2, -1, 0, '1/2', 1, '3/2', 2, '…'], rule: 'φ(n) = n',
        map: n => n, source: (a, b) => a + b, target: (a, b) => a + b, identity: 0, finite: false, reason: '两边都是普通的加法',
        isInjective: true, isSurjective: false, kernel: '{0}', kernelDesc: '只有单位元', image: 'ℤ（1/2、3/2 等没有原像）', normal: '{0} 是正规子群。', cosets: '每个陪集 n+{0} 只有一个元素，对应 n。', theorem: 'ℤ/{0} ≅ ℤ，即 ℚ 中的全体整数'
    },
    exp: {
        sourceGroup: 'ℤ₄', targetGroup: 'ℤ₅*', shown: [0, 1, 2, 3], targets: [1, 2, 4, 3], rule: 'φ(x) = 2ˣ mod 5',
        map: x => [1, 2, 4, 3][x], source: (a, b) => (a + b) % 4, target: (a, b) => a * b % 5, identity: 1, finite: true,
        kernelDesc: '只有单位元，没有合并任何元素', theorem: 'ℤ₄/{0} ≅ ℤ₅*，φ 本身就是同构：加法变成了乘法'
    }
};

/** 有限群的性质全部由程序逐个计算；无限群用图中元素核对，并写出理由。 */
function analyseMapping(mapping) {
    const { shown, map, source, target, identity } = mapping, same = (a, b) => String(a) === String(b);
    const keeps = mapping.pairs ? mapping.pairs() : shown.every(a => shown.every(b => same(map(source(a, b)), target(map(a), map(b)))));
    if (!mapping.finite) return { ...mapping, keeps, check: `理由：${mapping.reason}。` };
    const images = shown.map(map), image = mapping.targets.filter(t => images.some(i => same(i, t))), kernel = shown.filter(x => same(map(x), identity));
    const inverse = g => shown.find(h => same(source(g, h), shown[0])), normal = shown.every(g => kernel.every(k => kernel.includes(source(source(g, k), inverse(g)))));
    return {
        ...mapping, keeps, check: `检查了全部 ${shown.length * shown.length} 对元素。`, isInjective: image.length === shown.length, isSurjective: image.length === mapping.targets.length,
        kernel: `{${kernel.join(', ')}}`, image: `{${image.join(', ')}}`, normal: normal ? '逐个检查 g·k·g⁻¹，结果都在核里，所以核是正规子群。' : '核不是正规子群。',
        cosets: image.map(t => `{${shown.filter(x => same(map(x), t)).join(', ')}} ↔ ${t}`).join('；') + '。'
    };
}
if (typeof module === 'object' && module.exports) module.exports = { MAPPINGS, analyseMapping, composeS3, S3_ELEMENTS };

// Initialization
if (typeof window === 'object') window.addEventListener('load', () => {
    updateMapping(mappingSelect.value);
    updateConcept('homomorphism');
    attachEventListeners();
    window.addEventListener('resize', () => drawMapping(analyseMapping(MAPPINGS[currentMapping])));
});

// Update Mapping
function updateMapping(mappingId) {
    stopAnimation();
    currentMapping = mappingId;
    const mapping = analyseMapping(MAPPINGS[mappingId]);
    sourceTitle.textContent = `源群 ${mapping.sourceGroup}`;
    targetTitle.textContent = `目标群 ${mapping.targetGroup}`;
    mappingName.textContent = mapping.rule;
    renderMapping(mapping);
    updateProperties(mapping);
    kernelValue.textContent = mapping.kernel;
    kernelDesc.textContent = mapping.kernelDesc + '。';
    document.getElementById('imageValue').textContent = mapping.image;
    document.getElementById('theoremValue').innerHTML = `<strong>核是正规子群：</strong>${mapping.normal}<br><strong>陪集与像一一对应：</strong>${mapping.cosets}<br><strong>基本定理 G/Ker(φ) ≅ Im(φ)：</strong>${mapping.theorem}。`;
}

/** 角标由映射算出：是否与别的元素同像、有没有原像、是不是核中的元素。 */
function sourceBadge(mapping, x) {
    const y = String(mapping.map(x)), twin = mapping.shown.find(z => z !== x && String(mapping.map(z)) === y);
    if (currentConcept === 'kernel') return y === String(mapping.identity) ? '核元素' : '';
    if (currentConcept === 'monomorphism' || currentConcept === 'isomorphism') return mapping.isInjective ? '像唯一' : twin !== undefined ? `与 ${twin} 同像` : '还有别的元素同像';
    return '';
}
function targetBadge(mapping, y) {
    const reached = mapping.isSurjective || mapping.shown.some(x => String(mapping.map(x)) === String(y));
    if (currentConcept === 'kernel') return String(y) === String(mapping.identity) ? '单位元' : '';
    if (currentConcept === 'epimorphism' || currentConcept === 'isomorphism') return y === '…' ? '' : reached ? '有原像' : '没有原像';
    return '';
}
const HIGHLIGHT = { monomorphism: 'injective-highlight', epimorphism: 'surjective-highlight', isomorphism: 'iso-highlight' };

function renderMapping(mapping) {
    const iso = mapping.isInjective && mapping.isSurjective, item = (value, badge, note, extra) => {
        const div = document.createElement('div');
        div.className = 'element-item' + (extra ? ' ' + extra : '');
        div.dataset.value = value;
        div.innerHTML = `<strong>${value}</strong>${note ? `<br><small>${note}</small>` : ''}${badge ? `<br><small>${badge}</small>` : ''}`;
        return div;
    };
    sourceElements.replaceChildren(...mapping.shown.map(x => {
        const badge = sourceBadge(mapping, x), on = badge === '核元素' ? 'kernel-element' : badge === '像唯一' && (currentConcept !== 'isomorphism' || iso) ? HIGHLIGHT[currentConcept] : '';
        return item(x, badge, `↦ ${mapping.map(x)}`, on);
    }));
    targetElements.replaceChildren(...mapping.targets.map(y => {
        const badge = targetBadge(mapping, y), on = badge === '单位元' ? 'identity-element' : badge === '有原像' && (currentConcept !== 'isomorphism' || iso) ? HIGHLIGHT[currentConcept] : '';
        return item(y, badge, '', on);
    }));
    drawMapping(mapping);
}

/** 上排是源群的元素，下排是目标群的元素，连线表示 φ。 */
function drawMapping(mapping, hot) {
    const svg = document.getElementById('mappingSvg'), arrows = document.getElementById('arrowsGroup'), width = svg.clientWidth || 600, NS = 'http://www.w3.org/2000/svg';
    arrows.innerHTML = '';
    const make = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); if (text !== undefined) n.textContent = text; arrows.append(n); return n; };
    const place = (list, y) => list.map((value, i) => ({ value, x: (i + 0.5) * width / list.length, y })), top = place(mapping.shown, 28), bottom = place(mapping.targets, 172);
    const radius = Math.min(17, width / Math.max(top.length, bottom.length) / 2 - 1);
    top.forEach(s => {
        const t = bottom.find(b => String(b.value) === String(mapping.map(s.value))); if (!t) return;
        const on = hot === s.value, kernel = currentConcept === 'kernel' && String(t.value) === String(mapping.identity);
        make('line', { x1: s.x, y1: s.y + radius, x2: t.x, y2: t.y - radius, stroke: on || kernel ? '#a82c15' : '#0f5f66', 'stroke-width': on ? 4 : kernel ? 3 : 1.6, opacity: hot !== undefined && !on ? 0.25 : 0.8 });
    });
    [...top, ...bottom].forEach((n, i) => {
        const on = hot !== undefined && (i < top.length ? n.value === hot : String(n.value) === String(mapping.map(hot)));
        make('circle', { cx: n.x, cy: n.y, r: radius, fill: on ? '#a82c15' : i < top.length ? '#0f5f66' : '#1f6342' });
        make('text', { x: n.x, y: n.y + 4, 'text-anchor': 'middle', 'font-size': radius > 13 ? 12 : 10, 'font-weight': 700, fill: '#fff' }, n.value);
    });
}

// Update Properties
function updateProperties(mapping) {
    const iso = mapping.keeps && mapping.isInjective && mapping.isSurjective;
    [[propHomomorphism, mapping.keeps], [propInjective, mapping.isInjective], [propSurjective, mapping.isSurjective], [propIsomorphism, iso]].forEach(([item, ok]) => {
        item.classList.toggle('active', ok);
        item.classList.toggle('inactive', !ok);
        item.querySelector('.prop-icon').textContent = ok ? '✓' : '✗';
    });
    document.getElementById('checkNote').textContent = '保持运算：' + mapping.check;
}

// Update Concept
function updateConcept(conceptId) {
    stopAnimation();
    currentConcept = conceptId;
    const data = CONCEPTS[conceptId];
    conceptButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.concept === conceptId));
    conceptTitle.textContent = data.title;
    conceptContent.innerHTML = data.conceptInfo;
    mainTitle.textContent = `${data.name} - ${data.title}`;
    mainSubtitle.textContent = data.nameEn;
    quoteText.textContent = data.quote;
    quoteAuthor.textContent = data.author;
    ideologyTitle.textContent = data.name + ' · ' + data.title;
    ideologyText.innerHTML = `<p>${data.ideology}</p>`;
    analogyText.textContent = data.analogy;
    renderMapping(analyseMapping(MAPPINGS[currentMapping]));
}

// 演示：换了映射或概念就停下，不留下一半的高亮
let animationRun = 0;
function stopAnimation() {
    animationRun += 1;
    animateBtn.disabled = false;
    animateBtn.textContent = '▶ 演示映射';
}
async function animateMapping() {
    const mapping = analyseMapping(MAPPINGS[currentMapping]);
    stopAnimation();
    const run = animationRun;
    animateBtn.disabled = true;
    animateBtn.textContent = '演示中...';
    for (const x of mapping.shown) {
        const mark = on => [[sourceElements, x], [targetElements, mapping.map(x)]].forEach(([box, value]) => box.querySelectorAll('.element-item').forEach(el => { if (el.dataset.value === String(value)) el.classList.toggle('highlighted', on); }));
        mark(true);
        drawMapping(mapping, x);
        await sleep(700);
        if (run !== animationRun) return;
        mark(false);
    }
    drawMapping(mapping);
    stopAnimation();
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Event Listeners
function attachEventListeners() {
    conceptButtons.forEach(btn => btn.addEventListener('click', () => updateConcept(btn.dataset.concept)));
    mappingSelect.addEventListener('change', e => updateMapping(e.target.value));
    animateBtn.addEventListener('click', animateMapping);
    resetBtn.addEventListener('click', () => {
        mappingSelect.selectedIndex = Math.max(0, [...mappingSelect.options].findIndex(o => o.defaultSelected));
        currentMapping = mappingSelect.value;
        updateConcept('homomorphism');
        updateMapping(currentMapping);
    });
}
