/**
 * 格论可视化系统
 * Lattice Theory Visualization System
 */

// DOM Elements
const typeButtons = document.querySelectorAll('.type-btn');
const exampleSelect = document.getElementById('exampleSelect');
const orderValue = document.getElementById('orderValue');
const propertyValue = document.getElementById('propertyValue');
const featuresValue = document.getElementById('featuresValue');
const elementSelector = document.getElementById('elementSelector');
const resultDisplay = document.getElementById('resultDisplay');
const conceptTitle = document.getElementById('conceptTitle');
const conceptContent = document.getElementById('conceptContent');
const mainTitle = document.getElementById('mainTitle');
const mainSubtitle = document.getElementById('mainSubtitle');
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const ideologyTitle = document.getElementById('ideologyTitle');
const ideologyText = document.getElementById('ideologyText');
const analogyText = document.getElementById('analogyText');
const latticeSvg = document.getElementById('latticeSvg');
const nodesGroup = document.getElementById('nodesGroup');
const edgesGroup = document.getElementById('edgesGroup');
const demonstrateBtn = document.getElementById('demonstrateBtn');
const resetBtn = document.getElementById('resetBtn');
const joinResult = document.getElementById('joinResult');
const meetResult = document.getElementById('meetResult');

// Type Data
const TYPES = {
    lattice: {
        name: '格结构',
        nameEn: 'Lattice Structure',
        title: '层次结构',
        quote: '"上下同欲者胜。"',
        author: '— 《孙子兵法·谋攻》',
        ideology: '格论体现了层次结构与统筹协调的管理智慧。每个元素在偏序关系中都有明确的位置，而上确界和下确界运算则实现了不同层次的协调统一。',
        analogy: '如同组织的层级结构，上级统筹下级，下级服从上级，通过上下协调实现整体和谐。',
        conceptInfo: `
            <p><strong>数学定义:</strong> 偏序集，任意两元素有上确界和下确界。</p>
            <p><strong>核心思想:</strong> 层次关系与统一框架。</p>
            <p><strong>社会意义:</strong> 组织管理的层级制度。</p>
        `
    },
    sublattice: {
        name: '子格',
        nameEn: 'Sublattice',
        title: '继承与包含',
        quote: '"得其大者可以兼其小。"',
        author: '— 欧阳修《易或问》',
        ideology: '子格体现了继承与包含的关系。子格保持了母格的运算封闭性，如同组织中的部门继承总体文化，又保持自身特色。',
        analogy: '如同大组织中的小团队，既服从整体规则，又有相对独立的运作方式。',
        conceptInfo: `
            <p><strong>数学定义:</strong> 非空子集，对母格的 ∨、∧ 都封闭。</p>
            <p><strong>核心思想:</strong> 继承母格性质的子结构。</p>
            <p><strong>社会意义:</strong> 部分与整体的协调统一。</p>
        `
    },
    homomorphism: {
        name: '格同态',
        nameEn: 'Lattice Homomorphism',
        title: '结构保持',
        quote: '"形神兼备，结构相通。"',
        author: '— 中国书法艺术',
        ideology: '格同态体现了结构保持的映射关系。不同格之间虽有差异，但通过同态映射保持了本质的运算结构，如同不同地区的组织虽有地域差异，但保持统一的管理模式。',
        analogy: '如同总部与分公司的关系，分公司虽独立运作，但保持与总部一致的管理结构和运作模式。',
        conceptInfo: `
            <p><strong>数学定义:</strong> 对任意 a、b，映射 f 同时满足 f(a∨b)=f(a)∨f(b) 和 f(a∧b)=f(a)∧f(b)。双射的格同态叫格同构。</p>
            <p><strong>核心思想:</strong> 保持结构的对应关系。</p>
            <p><strong>社会意义:</strong> 统一模式的推广复制。</p>
        `
    }
};

// 四个格、子格和映射都在 lattice_maps.js 中，运算在 ../11.4格定义及性质/lattice_math.js 中
const EXAMPLES = LatticeMaps.EXAMPLES;
const mapGroup = document.getElementById('mapGroup');
const mapSelect = document.getElementById('mapSelect');

// 画面由 state 决定：picks 是已选的元素（最多两个），run 用来停掉正在播放的演示
const state = { type: 'lattice', example: 'b2', map: 1, picks: [], run: 0 };
const COLOR = { base: 'var(--lattice-blue)', member: 'var(--sublattice-green)', other: '#6b7280', target: '#475569', pick: '#b8321a', join: '#8a5d0b', meet: 'var(--homomorphism-purple)' };
const current = () => EXAMPLES[state.example];
const currentMap = () => current().maps[state.map].f;

function svgEl(tag, attrs, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    if (text !== undefined) el.textContent = text;
    return el;
}

// ===== 画图 =====
// side 为 L（可选的格）或 M（同态的目标格）；place 给出元素的位置
function drawLattice(side, place, r) {
    const e = current(), dim = state.type === 'sublattice';
    LatticeMath.covers(e.lattice).forEach(([lo, hi]) => {
        const [x1, y1] = place(lo), [x2, y2] = place(hi), inside = e.members.includes(lo) && e.members.includes(hi);
        edgesGroup.appendChild(svgEl('line', { x1, y1, x2, y2, class: 'lattice-edge covering', opacity: dim && !inside ? 0.25 : 1 }));
    });
    e.lattice.ids.forEach(i => {
        const [x, y] = place(i), g = svgEl('g', { class: 'lattice-node', transform: `translate(${x}, ${y})`, 'data-key': side + i, 'data-r': r });
        g.append(svgEl('circle', { r, 'stroke-width': 2, filter: 'url(#glow)' }), svgEl('text', { class: 'node-label', y: 1 }, e.labels[i]));
        if (side === 'L') {
            g.setAttribute('role', 'button');
            g.setAttribute('tabindex', '0');
            g.setAttribute('aria-label', '选择元素 ' + e.labels[i]);
            g.addEventListener('click', () => choose(i));
            g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose(i); } });
        } else {
            g.style.cursor = 'default';
        }
        nodesGroup.appendChild(g);
    });
}

const caption = (x, y, text, fill) => nodesGroup.appendChild(svgEl('text', { x, y, 'text-anchor': 'middle', fill, 'font-size': 15, 'font-weight': 'bold' }, text));

function draw() {
    const e = current();
    nodesGroup.innerHTML = '';
    edgesGroup.innerHTML = '';
    if (state.type === 'homomorphism') {
        const at = cx => i => [cx + (e.at[i][0] - 250) * 0.75, e.at[i][1]], from = at(125), to = at(375), R = 20;
        drawLattice('L', from, R);
        drawLattice('M', to, R);
        e.lattice.ids.forEach(i => {
            const [x1, y1] = from(i), [x2, y2] = to(currentMap()[i]), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
            edgesGroup.appendChild(svgEl('line', { x1: x1 + ux * R, y1: y1 + uy * R, x2: x2 - ux * (R + 2), y2: y2 - uy * (R + 2), stroke: 'var(--homomorphism-purple)', 'stroke-width': 2, 'stroke-dasharray': '5,5', 'marker-end': 'url(#arrowRed)' }));
        });
        caption(125, 45, '源格 L', 'var(--lattice-blue)');
        caption(375, 45, '目标格 L', '#475569');
        caption(250, 388, '虚线箭头：x 指向 f(x)', 'var(--homomorphism-purple)');
    } else {
        drawLattice('L', i => e.at[i], 25);
        if (state.type === 'sublattice') caption(250, 388, `子格 {${e.subset.join(', ')}}`, 'var(--sublattice-green)');
    }
    paint();
}

// ===== 着色与结果 =====
function results(side) {
    const f = currentMap(), [a, b] = side === 'M' ? state.picks.map(i => f[i]) : state.picks, L = current().lattice;
    return { picks: [a, b], join: b === undefined ? null : LatticeMath.join(L, a, b), meet: b === undefined ? null : LatticeMath.meet(L, a, b) };
}

function paint() {
    const e = current(), marks = { L: results('L'), M: results('M') };
    document.querySelectorAll('.lattice-node').forEach(node => {
        const side = node.dataset.key[0], i = Number(node.dataset.key.slice(1)), m = marks[side], r = Number(node.dataset.r), circle = node.querySelector('circle');
        const base = side === 'M' ? COLOR.target : state.type !== 'sublattice' ? COLOR.base : e.members.includes(i) ? COLOR.member : COLOR.other;
        const result = m.join === i ? COLOR.join : m.meet === i ? COLOR.meet : null, picked = m.picks.includes(i);
        circle.setAttribute('fill', picked ? COLOR.pick : result || base);
        circle.setAttribute('stroke', picked && result ? result : '#fff');
        circle.setAttribute('stroke-width', picked && result ? 6 : 2);
        circle.setAttribute('r', picked || result ? r + 4 : r);
    });
    document.querySelectorAll('.element-item').forEach(item => {
        const on = state.picks.includes(Number(item.dataset.value));
        item.classList.toggle('selected', on);
        item.setAttribute('aria-pressed', on);
    });
    report();
}

function report() {
    const e = current(), n = i => e.labels[i], [a, b] = state.picks, done = b !== undefined, html = [];
    if (state.type === 'homomorphism') {
        const v = LatticeMaps.verdict(e, currentMap());
        html.push(`<p>这个映射${v.kind === '不是格同态' ? '' : '是'}<strong>${v.kind}</strong>。</p><p>${v.join}</p><p>${v.meet}</p>`);
        if (e.labels.length === LatticeMath.covers(e.lattice).length + 1) html.push('<p>链上的保序映射都同时保 ∨ 和 ∧，所以这里没有只保 ∨ 的例子；可换到 B₂ 或 M₃。</p>');
    }
    if (state.type === 'sublattice') {
        const bad = LatticeMath.sublatticeFailure(e.lattice, e.members);
        html.push(`<p>{${e.subset.join(', ')}} 非空，对 ∨、∧ ${bad ? '不封闭，不是子格' : '都封闭，是子格'}。</p>`);
    }
    let up = '选择两个元素', down = '选择两个元素';
    if (done) {
        const { join, meet } = results('L');
        up = `${n(a)} ∨ ${n(b)} = ${n(join)}`;
        down = `${n(a)} ∧ ${n(b)} = ${n(meet)}`;
        if (state.type === 'homomorphism') {
            up = LatticeMaps.compare(e, currentMap(), '∨', a, b).text;
            down = LatticeMaps.compare(e, currentMap(), '∧', a, b).text;
        }
        const inside = state.type === 'sublattice' && e.members.includes(a) && e.members.includes(b);
        html.push(`<p><strong>${n(a)}</strong> 和 <strong>${n(b)}</strong>：上确界 <strong>${n(join)}</strong>，下确界 <strong>${n(meet)}</strong>${inside ? '，都在子格中' : ''}。</p>`);
    } else if (a !== undefined) {
        html.push(`<p>已选择 <strong>${n(a)}</strong>，再选一个元素。</p>`);
    } else if (state.type === 'lattice') {
        html.push('<p>💡 选择两个元素查看上确界和下确界</p>');
    }
    joinResult.textContent = up;
    meetResult.textContent = down;
    resultDisplay.innerHTML = html.join('');
}

// ===== 操作 =====
function choose(i) {
    stopDemo();
    state.picks = state.picks.length === 2 ? [i] : [...state.picks, i];
    paint();
}

function renderElementSelector() {
    elementSelector.innerHTML = '';
    current().labels.forEach((label, i) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'element-item';
        item.textContent = label;
        item.dataset.value = i;
        item.addEventListener('click', () => choose(i));
        elementSelector.appendChild(item);
    });
}

function setType(type) {
    stopDemo();
    Object.assign(state, { type, picks: [] });
    const data = TYPES[type];
    typeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === type);
        btn.setAttribute('aria-pressed', btn.dataset.type === type);
    });
    mapGroup.hidden = type !== 'homomorphism';
    conceptTitle.textContent = data.title;
    conceptContent.innerHTML = data.conceptInfo;
    mainTitle.textContent = `${data.name} - ${data.title}`;
    mainSubtitle.textContent = data.nameEn;
    quoteText.textContent = data.quote;
    quoteAuthor.textContent = data.author;
    ideologyTitle.textContent = data.title;
    ideologyText.textContent = data.ideology;
    analogyText.textContent = data.analogy;
    draw();
}

// 换示例时保留当前的概念，所以子格、格同态的画面也随之更新
function setExample(example) {
    stopDemo();
    Object.assign(state, { example, map: 1, picks: [] });
    const e = current();
    exampleSelect.value = example;
    orderValue.textContent = e.labels.length;
    propertyValue.textContent = e.type;
    featuresValue.textContent = e.features;
    mapSelect.innerHTML = e.maps.map((m, i) => `<option value="${i}">${m.name}</option>`).join('');
    mapSelect.value = state.map;
    renderElementSelector();
    draw();
}

// ===== 演示：依次取三对元素，先取能看出问题的 =====
function demoPairs() {
    const e = current(), L = e.lattice, pool = state.type === 'sublattice' ? e.members : L.ids, f = currentMap();
    const weight = ([a, b]) => state.type === 'homomorphism' && ['∨', '∧'].some(op => !LatticeMaps.compare(e, f, op, a, b).equal) ? 0 : !L.le[a][b] && !L.le[b][a] ? 1 : 2;
    return pool.flatMap((a, i) => pool.slice(i + 1).map(b => [a, b])).sort((p, q) => weight(p) - weight(q)).slice(0, 3);
}

function stopDemo() {
    state.run += 1;
    demonstrateBtn.disabled = false;
    demonstrateBtn.textContent = '▶ 演示运算';
}

async function demonstrate() {
    stopDemo();
    const run = state.run;
    demonstrateBtn.disabled = true;
    demonstrateBtn.textContent = '演示中...';
    for (const pair of demoPairs()) {
        state.picks = pair;
        paint();
        await new Promise(resolve => setTimeout(resolve, 2000));
        if (run !== state.run) return;   // 已换了概念、示例或元素
    }
    stopDemo();
    resultDisplay.insertAdjacentHTML('beforeend', '<p>✓ 演示完成。可以点图中的元素继续。</p>');
}

typeButtons.forEach(btn => btn.addEventListener('click', () => setType(btn.dataset.type)));
exampleSelect.addEventListener('change', () => setExample(exampleSelect.value));
mapSelect.addEventListener('change', () => { stopDemo(); Object.assign(state, { map: Number(mapSelect.value), picks: [] }); draw(); });
demonstrateBtn.addEventListener('click', demonstrate);
resetBtn.addEventListener('click', () => { setExample('b2'); setType('lattice'); });

setExample('b2');
setType('lattice');
