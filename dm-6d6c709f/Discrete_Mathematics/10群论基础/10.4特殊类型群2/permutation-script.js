/**
 * 置换群可视化系统 (修复版本 - 显示映射数字)
 * Permutation Groups Visualization (Fixed - Show mapping numbers)
 */

// DOM Elements
const typeButtons = document.querySelectorAll('.type-btn');
const dragArea = document.getElementById('dragArea');
const applyPermBtn = document.getElementById('applyPermBtn');
const exampleBtns = document.querySelectorAll('.example-btn');
const decompDisplay = document.getElementById('decompDisplay');
const conceptTitle = document.getElementById('conceptTitle');
const conceptContent = document.getElementById('conceptContent');
const mainTitle = document.getElementById('mainTitle');
const mainSubtitle = document.getElementById('mainSubtitle');
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const ideologyTitle = document.getElementById('ideologyTitle');
const ideologyText = document.getElementById('ideologyText');
const analogyText = document.getElementById('analogyText');
const beforeSeq = document.getElementById('beforeSeq');
const afterSeq = document.getElementById('afterSeq');
const mappingSvg = document.getElementById('mappingSvg');
const arrowsGroup = document.getElementById('arrowsGroup');
const cycleDisplay = document.getElementById('cycleDisplay');
const cycleItems = document.getElementById('cycleItems');
const transpDisplay = document.getElementById('transpDisplay');
const transpSteps = document.getElementById('transpSteps');
const decomposeBtn = document.getElementById('decomposeBtn');
const resetBtn = document.getElementById('resetBtn');

// State
let currentType = 'general';
let currentPerm = [1, 2, 3, 4];

// Type Data
const TYPES = {
    general: {
        name: '置换',
        title: '资源调度',
        quote: '"夫运筹策帷帐之中，决胜于千里之外，吾不如子房。"',
        author: '— 《史记·高祖本纪》',
        ideology: '置换体现了统筹调度的管理智慧。通过合理安排和优化配置，实现资源利用最大化和工作效率最优化。',
        analogy: '如同生产线的工位调整、人员岗位轮换、物资调度优化，都是置换思想在实际中的应用。',
        conceptInfo: `
            <p><strong>定义:</strong> 集合元素的重新排列。</p>
            <p><strong>核心思想:</strong> 灵活调配资源。</p>
            <p><strong>社会意义:</strong> 优化配置、提高效率。</p>
        `
    },
    odd: {
        name: '奇置换',
        title: '非对称调整',
        quote: '"祸兮福之所倚，福兮祸之所伏。"',
        author: '— 《道德经》第五十八章',
        ideology: '奇置换可以写成奇数个对换的乘积。两个奇置换接连做变成偶置换，所以奇置换自己不构成群。',
        analogy: '如同调一次班打乱了原来的次序，再调一次又能回到平衡。',
        conceptInfo: `
            <p><strong>定义:</strong> 由奇数个对换组成的置换。</p>
            <p><strong>符号:</strong> sgn(σ) = -1</p>
            <p><strong>特点:</strong> 不属于交错群。</p>
        `
    },
    even: {
        name: '偶置换',
        title: '平衡调度',
        quote: '"不偏之谓中，不易之谓庸。"',
        author: '— 朱熹《中庸章句》引程子语',
        ideology: '偶置换可以写成偶数个对换的乘积。两个偶置换接连做仍是偶置换，所以它们构成群。',
        analogy: '如同两次对调以后，人员都动了，岗位仍然一个不少、一个不重。',
        conceptInfo: `
            <p><strong>定义:</strong> 由偶数个对换组成的置换。</p>
            <p><strong>符号:</strong> sgn(σ) = +1</p>
            <p><strong>特点:</strong> 构成交错群 Aₙ。</p>
        `
    },
    cycle: {
        name: '轮换',
        title: '循环轮转',
        quote: '"周行而不殆，可以为天下母。"',
        author: '— 《道德经》第二十五章',
        ideology: '轮换体现了循环轮转的思想。如同四季更替、岗位轮换，在周而复始中实现发展和提高。',
        analogy: '如同值班轮换、干部轮岗、土地轮作，通过有规律的循环实现可持续发展。',
        conceptInfo: `
            <p><strong>定义:</strong> 循环移动若干元素。</p>
            <p><strong>表示:</strong> (a₁ a₂ ... aₖ)</p>
            <p><strong>特点:</strong> 任何置换都可分解为轮换的乘积。</p>
        `
    },
    transposition: {
        name: '对换',
        title: '双向交换',
        quote: '"三人行，必有我师焉。"',
        author: '— 《论语·述而》',
        ideology: '对换是最基本的置换，仅交换两个元素。体现了对等交流、互相学习的精神。',
        analogy: '如同干部交流互派、技术人员对调学习、物资对等交换，实现双方共同提高。',
        conceptInfo: `
            <p><strong>定义:</strong> 交换两个元素的置换。</p>
            <p><strong>表示:</strong> (i j)</p>
            <p><strong>基础地位:</strong> 所有置换都可表示为对换的乘积。</p>
        `
    }
};

// Initialize
window.addEventListener('load', () => {
    initDragDrop();
    updateType('general');
    renderPermutation([1, 2, 3, 4]);
    attachEventListeners();
});

// Drag and Drop
function initDragDrop() {
    const items = document.querySelectorAll('.drag-item');

    items.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('drop', handleDrop);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('click', pickToSwap);
    });
}

let draggedElement = null;
let pickedElement = null;

/** 不用鼠标拖动时：先点一个数，再点另一个，两个数对调。 */
function pickToSwap() {
    if (!pickedElement || pickedElement === this) {
        const on = pickedElement !== this;
        this.classList.toggle('dragging', on);
        this.setAttribute('aria-pressed', String(on));
        pickedElement = on ? this : null;
        return;
    }
    swapValues(pickedElement, this);
    pickedElement.classList.remove('dragging');
    pickedElement.setAttribute('aria-pressed', 'false');
    pickedElement = null;
}

function swapValues(a, b) {
    [a.dataset.value, b.dataset.value] = [b.dataset.value, a.dataset.value];
    a.textContent = a.dataset.value;
    b.textContent = b.dataset.value;
}

function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    this.classList.add('drag-over');
}

function handleDrop(e) {
    e.stopPropagation();

    if (draggedElement !== this) {
        swapValues(this, draggedElement);
    }

    this.classList.remove('drag-over');
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    document.querySelectorAll('.drag-item').forEach(item => {
        item.classList.remove('drag-over');
    });
}

function getCurrentPermutation() {
    const items = document.querySelectorAll('.drag-item');
    return Array.from(items).map(item => parseInt(item.dataset.value));
}

// Update Type
function updateType(type) {
    currentType = type;
    const data = TYPES[type];

    typeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === type);
    });

    conceptTitle.textContent = data.title;
    conceptContent.innerHTML = data.conceptInfo;
    mainTitle.textContent = `${data.name} - ${data.title}`;
    mainSubtitle.textContent = data.name;
    quoteText.textContent = data.quote;
    quoteAuthor.textContent = data.author;
    ideologyTitle.textContent = data.name + ' · ' + data.title;
    ideologyText.innerHTML = `<p>${data.ideology}</p>`;
    analogyText.textContent = data.analogy;
}

// Render Permutation
function renderPermutation(perm) {
    currentPerm = perm;

    beforeSeq.innerHTML = '';
    for (let i = 1; i <= perm.length; i++) {
        const div = document.createElement('div');
        div.className = 'seq-item';
        div.textContent = i;
        beforeSeq.appendChild(div);
    }

    afterSeq.innerHTML = '';
    perm.forEach((val) => {
        const div = document.createElement('div');
        div.className = 'seq-item';
        div.textContent = val;
        afterSeq.appendChild(div);
    });

    drawMappingArrows(perm);

    const cycles = decomposeToCycles(perm);
    displayCycles(cycles);
    analyzePermutation(perm, cycles);
}

// 修复后的SVG映射绘制函数
function drawMappingArrows(perm) {
    arrowsGroup.innerHTML = '';

    const WIDTH = mappingSvg.clientWidth || 600;
    const HEIGHT = 250;
    const n = perm.length;
    const spacing = WIDTH / (n + 1);
    const y1 = 50;
    const y2 = 200;

    // Add arrowhead marker
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
    marker.setAttribute('id', 'arrowhead');
    marker.setAttribute('markerWidth', '10');
    marker.setAttribute('markerHeight', '10');
    marker.setAttribute('refX', '8');
    marker.setAttribute('refY', '3');
    marker.setAttribute('orient', 'auto');

    const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    polygon.setAttribute('points', '0 0, 10 3, 0 6');
    polygon.setAttribute('fill', 'var(--accent-red)');

    marker.appendChild(polygon);
    defs.appendChild(marker);
    mappingSvg.querySelectorAll('defs').forEach(old => old.remove());
    mappingSvg.insertBefore(defs, arrowsGroup);

    // Draw arrows first
    perm.forEach((target, idx) => {
        const source = idx + 1;
        const x1 = source * spacing;
        const x2 = target * spacing;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const controlY = (y1 + y2) / 2;
        const d = `M ${x1} ${y1 + 22} Q ${(x1 + x2) / 2} ${controlY} ${x2} ${y2 - 22}`;

        path.setAttribute('d', d);
        path.setAttribute('stroke', source === target ? '#ccc' : 'var(--accent-red)');
        path.setAttribute('stroke-width', source === target ? 1 : 2);
        path.setAttribute('opacity', source === target ? 0.3 : 0.7);
        path.setAttribute('fill', 'none');
        path.setAttribute('marker-end', source === target ? '' : 'url(#arrowhead)');

        arrowsGroup.appendChild(path);
    });

    // Draw source numbers (top)
    for (let i = 1; i <= n; i++) {
        const x = i * spacing;

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', x);
        circle.setAttribute('cy', y1);
        circle.setAttribute('r', 20);
        circle.setAttribute('fill', 'rgba(214, 59, 29, 0.1)');
        circle.setAttribute('stroke', 'var(--accent-red)');
        circle.setAttribute('stroke-width', 2);
        arrowsGroup.appendChild(circle);

        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', x);
        text.setAttribute('y', y1 + 6);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('font-size', '16');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('fill', 'var(--text-primary)');
        text.textContent = i;
        arrowsGroup.appendChild(text);
    }

    // Draw target numbers (bottom)
    perm.forEach((target) => {
        const x = target * spacing;

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', x);
        circle.setAttribute('cy', y2);
        circle.setAttribute('r', 20);
        circle.setAttribute('fill', 'rgba(255, 180, 0, 0.1)');
        circle.setAttribute('stroke', 'var(--accent-gold)');
        circle.setAttribute('stroke-width', 2);
        arrowsGroup.appendChild(circle);

        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', x);
        text.setAttribute('y', y2 + 6);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('font-size', '16');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('fill', 'var(--text-primary)');
        text.textContent = target;
        arrowsGroup.appendChild(text);
    });
}

function decomposeToCycles(perm) {
    const n = perm.length;
    const visited = new Array(n).fill(false);
    const cycles = [];

    for (let i = 0; i < n; i++) {
        if (!visited[i]) {
            const cycle = [];
            let current = i;

            while (!visited[current]) {
                visited[current] = true;
                cycle.push(current + 1);
                current = perm[current] - 1;
            }

            if (cycle.length > 1) {
                cycles.push(cycle);
            }
        }
    }

    return cycles;
}

function displayCycles(cycles) {
    cycleItems.innerHTML = '';

    if (cycles.length === 0) {
        cycleItems.innerHTML = '<span style="color: var(--text-secondary);">恒等置换 (无非平凡轮换)</span>';
    } else {
        cycles.forEach(cycle => {
            const div = document.createElement('div');
            div.className = 'cycle-item';
            div.textContent = `(${cycle.join(' ')})`;
            cycleItems.appendChild(div);
        });
    }
}

function greatestCommonDivisor(a, b) { return b ? greatestCommonDivisor(b, a % b) : a; }

function analyzePermutation(perm, cycles) {
    const isIdentity = perm.every((val, idx) => val === idx + 1);

    if (isIdentity) {
        decompDisplay.querySelector('.cycle-notation').textContent = '恒等置换 e';
        decompDisplay.querySelector('.properties-text').innerHTML = `
            <p>类型: 偶置换</p>
            <p>轮换分解: 无非平凡轮换</p>
            <p><strong>阶:</strong> 1</p>
        `;
        return;
    }

    const transpositions = countTranspositions(cycles);
    const isEven = transpositions % 2 === 0;
    const cycleNotation = cycles.map(c => `(${c.join(' ')})`).join('');

    decompDisplay.querySelector('.cycle-notation').textContent = cycleNotation || '恒等';
    decompDisplay.querySelector('.properties-text').innerHTML = `
        <p><strong>类型:</strong> <span style="color: ${isEven ? 'var(--color-even)' : 'var(--color-odd)'};">${isEven ? '偶置换' : '奇置换'}</span></p>
        <p><strong>最少对换数:</strong> ${transpositions}个</p>
        <p><strong>轮换数:</strong> ${cycles.length}个</p>
        <p><strong>阶:</strong> ${cycles.map(c => c.length).reduce((a, b) => a * b / greatestCommonDivisor(a, b), 1)}（各轮换长度的最小公倍数）</p>
    `;
}

/** 长为 k 的轮换可以写成 k−1 个对换的乘积，这是最少的个数。 */
function countTranspositions(cycles) {
    return cycles.reduce((total, cycle) => total + cycle.length - 1, 0);
}

/** (a₁ a₂ … aₖ) = (a₁ aₖ)…(a₁ a₃)(a₁ a₂)，从右到左作用。 */
function transpositionsOf(cycles) {
    return cycles.flatMap(cycle => cycle.slice(1).reverse().map(x => [cycle[0], x]));
}

/** 按从右到左的次序把对换作用一遍，返回每个位置换到哪里。 */
function applyProduct(transpositions, n) {
    return Array.from({ length: n }, (_, i) => [...transpositions].reverse().reduce((x, [a, b]) => x === a ? b : x === b ? a : x, i + 1));
}

function decomposeToTranspositions() {
    transpDisplay.style.display = 'block';
    const factors = transpositionsOf(decomposeToCycles(currentPerm));
    if (!factors.length) {
        transpSteps.innerHTML = '<p style="color: var(--text-secondary);">恒等置换不需要对换，也可以写成 (1 2)(1 2)。</p>';
        return;
    }
    const write = pair => `(${pair.join(' ')})`, order = [...factors].reverse(), result = applyProduct(factors, currentPerm.length), same = result.every((x, i) => x === currentPerm[i]);
    transpSteps.innerHTML = `
        <div class="transp-step"><strong>${factors.map(write).join('')}</strong>，从右到左作用</div>
        ${order.map((pair, i) => `<div class="transp-step"><strong>第 ${i + 1} 步：</strong>作用 ${write(pair)}</div>`).join('')}
        <div class="transp-step"><strong>${same ? '核对' : '出错'}：</strong>做完以后 ${result.map((x, i) => `${i + 1}→${x}`).join('，')}，${same ? '正是原来的置换' : '与原来的置换不同'}。共 ${factors.length} 个对换，是${factors.length % 2 ? '奇' : '偶'}置换。</div>`;
}

// 选类型时，图中换成这一类的例子，文字和图说的是同一件事
const TYPE_EXAMPLES = { general: [3, 1, 4, 2], odd: [2, 1, 3, 4], even: [2, 3, 1, 4], cycle: [2, 3, 4, 1], transposition: [1, 4, 3, 2] };

function showPermutation(perm) {
    document.querySelectorAll('.drag-item').forEach((item, idx) => {
        item.dataset.value = perm[idx];
        item.textContent = perm[idx];
        item.classList.remove('dragging');
    });
    pickedElement = null;
    renderPermutation(perm);
    transpDisplay.style.display = 'none';
}

// Event Listeners
function attachEventListeners() {
    typeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            updateType(btn.dataset.type);
            showPermutation(TYPE_EXAMPLES[btn.dataset.type]);
        });
    });

    applyPermBtn.addEventListener('click', () => {
        const perm = getCurrentPermutation();
        renderPermutation(perm);
        transpDisplay.style.display = 'none';
    });

    exampleBtns.forEach(btn => {
        btn.addEventListener('click', function () {
            const permStr = this.dataset.perm;
            const perm = permStr.split(',').map(Number);

            showPermutation(perm);
        });
    });

    decomposeBtn.addEventListener('click', decomposeToTranspositions);

    resetBtn.addEventListener('click', () => {
        location.reload();
    });
}
