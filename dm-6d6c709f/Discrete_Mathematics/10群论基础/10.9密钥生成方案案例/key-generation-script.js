/**
 * 循环群密钥生成可视化系统
 * Cyclic Group Key Generation Visualization System
 */

// DOM Elements
const primeSelect = document.getElementById('primeSelect');
const groupOrderDisplay = document.getElementById('groupOrderDisplay');
const keySpaceDisplay = document.getElementById('keySpaceDisplay');
const generatorValue = document.getElementById('generatorValue');
const findGeneratorBtn = document.getElementById('findGeneratorBtn');
const generateKeyBtn = document.getElementById('generateKeyBtn');
const batchGenerateBtn = document.getElementById('batchGenerateBtn');
const manualExponent = document.getElementById('manualExponent');
const manualGenerateBtn = document.getElementById('manualGenerateBtn');
const totalKeys = document.getElementById('totalKeys');
const coverageRate = document.getElementById('coverageRate');
const uniqueStatus = document.getElementById('uniqueStatus');
const keyListContainer = document.getElementById('keyListContainer');
const cycleSvg = document.getElementById('cycleSvg');
const cycleGroup = document.getElementById('cycleGroup');
const computationBox = document.getElementById('computationBox');
const formulaText = document.getElementById('formulaText');
const computationSteps = document.getElementById('computationSteps');
const keySpaceMetric = document.getElementById('keySpaceMetric');
const collisionProb = document.getElementById('collisionProb');
const securityLevel = document.getElementById('securityLevel');
const quoteText = document.getElementById('quoteText');
const quoteAuthor = document.getElementById('quoteAuthor');
const ideologyTitle = document.getElementById('ideologyTitle');
const ideologyText = document.getElementById('ideologyText');
const analogyText = document.getElementById('analogyText');
const resetBtn = document.getElementById('resetBtn');

// State
let currentPrime = 97;
let currentGenerator = null;
let generatedKeys = new Set();
let keyHistory = [];
let searchRun = 0;   // 每次查找生成元加 1
let batchRun = 0;    // 换素数、重置时加 1，正在进行的批量生成随即停下

// Ideological Content
const IDEOLOGY_CONTENT = {
    prime: {
        title: '基石选择 · 根基牢固',
        quote: '"千里之行，始于足下。"',
        author: '— 《道德经》第六十四章',
        ideology: '素数 p 决定群有多少个元素，也就决定有多少个指数可选。p 越大，逐个试就越慢。本页最大的素数只有 199，几下就能试完；真正使用的素数有几百位数字。',
        analogy: '如同盖楼先打地基：参数选得太小，后面算得再对也不牢靠。'
    },
    generator: {
        title: '源头活水 · 创新驱动',
        quote: '"问渠那得清如许？为有源头活水来。"',
        author: '— 朱熹《观书有感》',
        ideology: '生成元象征着创新的源泉。一个好的生成元能够通过其不同的幂次生成群中所有元素，体现了"以一生万"的智慧。创新是发展的核心动力。',
        analogy: '如同科技创新是国家发展的核心动力，生成元是密钥生成的创新源泉。找到正确的源头，才能源源不断地创造价值。'
    },
    key: {
        title: '密钥安全 · 守护机密',
        quote: '"守口如瓶，防意如城。"',
        author: '— 朱熹《敬斋箴》',
        ideology: '指数随机选取，旁人才不容易猜中。随机选取也可能两次选到同一个密钥，所以要记录已经用过的，避免重复。',
        analogy: '如同保管钥匙：不重样、不外传、不让人猜到。信息安全关乎国家安全，人人有责。'
    },
    security: {
        title: '国家安全 · 人民至上',
        quote: '"安而不忘危，存而不忘亡，治而不忘乱。"',
        author: '— 《周易·系辞下》',
        ideology: '本页只演示密钥怎样算出来。参数这样小，把指数逐个试一遍就能反推，不能用来保密。知道哪里不安全，才谈得上守住安全。',
        analogy: '如同检查门锁：先承认它能被打开，再换上更牢的。保护人民的信息和财产，要从看清风险开始。'
    }
};

// Initialization
window.addEventListener('load', () => {
    updatePrimeInfo();
    findGenerator();
    renderCycleVisualization();
    updateIdeology('prime');
    attachEventListeners();
});

// Modular Exponentiation: (base^exp) mod mod
function modPow(base, exp, mod) {
    let result = 1;
    base = base % mod;
    while (exp > 0) {
        if (exp % 2 === 1) {
            result = (result * base) % mod;
        }
        exp = Math.floor(exp / 2);
        base = (base * base) % mod;
    }
    return result;
}

// Check if g is a generator of Z_p*
function isGenerator(g, p) {
    const order = p - 1;
    const generated = new Set();

    for (let k = 1; k <= order; k++) {
        const value = modPow(g, k, p);
        generated.add(value);
    }

    return generated.size === order;
}

// Find a generator for Z_p*
function findGenerator() {
    const run = ++searchRun;
    currentGenerator = null;   // 找到以前不能用旧素数的生成元
    findGeneratorBtn.disabled = true;
    generatorValue.textContent = '计算中...';

    setTimeout(() => {
        if (run !== searchRun) return;
        for (let g = 2; g < currentPrime; g++) {
            if (isGenerator(g, currentPrime)) {
                currentGenerator = g;
                generatorValue.textContent = g;
                findGeneratorBtn.disabled = false;
                updateIdeology('generator');
                renderCycleVisualization();
                manualExponent.max = currentPrime - 1;
                return;
            }
        }
        generatorValue.textContent = '未找到';
        findGeneratorBtn.disabled = false;
    }, 100);
}

// Update Prime Info
function updatePrimeInfo() {
    currentPrime = parseInt(primeSelect.value);
    const order = currentPrime - 1;

    groupOrderDisplay.textContent = order;
    keySpaceDisplay.textContent = order;

    // Update security metrics
    keySpaceMetric.textContent = `${order} 个`;

    securityLevel.textContent = `⚡ 只供教学，最多试 ${order} 次就能找到指数`;
    securityLevel.className = 'metric-value security-low';
    collisionProb.textContent = `${(100 / order).toFixed(2)}%`;
}

// Generate Key
function generateKey(exponent = null) {
    if (!currentGenerator) {
        alert('正在查找生成元，请稍候');
        return null;
    }

    let k = exponent;
    if (k === null) {
        // Random exponent
        k = Math.floor(Math.random() * (currentPrime - 1)) + 1;   // 1 到 p−1
    }

    const key = modPow(currentGenerator, k, currentPrime);

    return { key, exponent: k, generator: currentGenerator, prime: currentPrime };
}

// Display Key Generation Process
function displayComputation(keyData) {
    const { key, exponent, generator, prime } = keyData;

    computationBox.style.display = 'block';
    formulaText.textContent = `key = ${generator}^${exponent} mod ${prime}`;

    // Show computation steps
    let steps = `<strong>计算过程：</strong><br>`;
    steps += `生成元 g = ${generator}<br>`;
    steps += `随机指数 k = ${exponent}<br>`;
    steps += `素数 p = ${prime}<br>`;
    steps += `<br><strong>计算：</strong> ${generator}^${exponent} mod ${prime} = <strong style="color: #7a4a00;">${key}</strong>`;

    computationSteps.innerHTML = steps;
}

// Add Key to List
function addKeyToList(keyData) {
    const { key, exponent } = keyData;

    generatedKeys.add(key);
    keyHistory.push(keyData);

    // Remove empty hint
    if (keyListContainer.querySelector('.empty-hint')) {
        keyListContainer.innerHTML = '';
    }

    // Add to list
    const keyItem = document.createElement('div');
    keyItem.className = 'key-item new';
    keyItem.innerHTML = `
        <strong>Key #${keyHistory.length}:</strong> ${key}<br>
        <small>指数: k = ${exponent}</small>
    `;

    keyListContainer.insertBefore(keyItem, keyListContainer.firstChild);

    // Remove 'new' class after animation
    setTimeout(() => {
        keyItem.classList.remove('new');
    }, 600);

    // Update stats
    updateStats();

    // Update visualization
    updateCycleVisualization(key);
}

// Update Statistics
function updateStats() {
    totalKeys.textContent = keyHistory.length;

    const coverage = (generatedKeys.size / (currentPrime - 1) * 100).toFixed(1);
    coverageRate.textContent = `${coverage}%`;

    const repeated = keyHistory.length - generatedKeys.size;
    uniqueStatus.textContent = `${generatedKeys.size} / ${keyHistory.length}` + (repeated ? `（重复 ${repeated} 次）` : '');
    uniqueStatus.className = repeated ? 'stat-value' : 'stat-value success';
}

// Render Cycle Visualization：每个结点是 g 的一个幂，按 g¹、g²、… 的次序排列，全部画出
function renderCycleVisualization() {
    cycleGroup.innerHTML = '';
    const order = currentPrime - 1, g = currentGenerator, values = [];
    for (let k = 1; k <= order; k++) values.push(g ? modPow(g, k, currentPrime) : k);
    const ring = order <= 46, width = cycleSvg.clientWidth || 600, cols = Math.max(8, Math.floor((width - 16) / 27)), rows = Math.ceil(order / cols);
    cycleSvg.style.minHeight = (ring ? 320 : rows * 27 + 20) + 'px';
    const height = ring ? 320 : rows * 27 + 20, radius = Math.min(width, height) / 2 - 22, dot = ring ? Math.min(11, Math.PI * radius / order - 0.5) : 12;
    const make = (tag, attrs, text) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); if (text !== undefined) n.textContent = text; return n; };
    values.forEach((value, i) => {
        const angle = 2 * Math.PI * i / order - Math.PI / 2, x = ring ? width / 2 + radius * Math.cos(angle) : 8 + 13.5 + (i % cols) * 27, y = ring ? height / 2 + radius * Math.sin(angle) : 10 + 13.5 + Math.floor(i / cols) * 27;
        const node = make('g', { class: 'key-node', transform: `translate(${x}, ${y})` });
        node.dataset.value = value;
        node.append(make('circle', { r: dot, fill: generatedKeys.has(value) ? '#1f6342' : '#6f6259', stroke: '#fff', 'stroke-width': 1 }), make('text', { class: 'key-label', 'font-size': 9 }, value));
        cycleGroup.appendChild(node);
    });
    if (ring) cycleGroup.appendChild(make('text', { x: width / 2, y: height / 2, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#a82c15' }, `ℤ*${currentPrime}`));
    document.getElementById('cycleNote').textContent = g ? `ℤ*${currentPrime} 的全部 ${order} 个元素，按 ${g}¹、${g}²、… 的次序${ring ? '排成一圈，再乘一次又回到开头' : `从左到右、从上到下排列，${g} 的 ${order} 次幂是 1，以后重新开始`}。` : '';
}

// Update Cycle Visualization with New Key：最新的一个用“当前生成”的颜色
function updateCycleVisualization(key) {
    cycleGroup.querySelectorAll('.key-node').forEach(node => {
        const value = parseInt(node.dataset.value);
        node.querySelector('circle').setAttribute('fill', value === key ? '#0f5f66' : generatedKeys.has(value) ? '#1f6342' : '#6f6259');
    });
}

// Update Ideology Content
function updateIdeology(type) {
    const content = IDEOLOGY_CONTENT[type];
    if (!content) return;

    ideologyTitle.textContent = content.title;
    quoteText.textContent = content.quote;
    quoteAuthor.textContent = content.author;
    ideologyText.innerHTML = `<p>${content.ideology}</p>`;
    analogyText.textContent = content.analogy;
}

// Event Handlers
function handleGenerateKey() {
    const keyData = generateKey();
    if (keyData) {
        displayComputation(keyData);
        addKeyToList(keyData);
        updateIdeology('key');
    }
}

function stopBatch() {
    batchRun += 1;
    batchGenerateBtn.disabled = false;
    batchGenerateBtn.textContent = '📦 批量生成 (10个)';
}

async function handleBatchGenerate() {
    const run = ++batchRun;
    batchGenerateBtn.disabled = true;
    batchGenerateBtn.textContent = '生成中...';

    for (let i = 0; i < 10; i++) {
        const keyData = generateKey();
        if (!keyData) { stopBatch(); return; }
        displayComputation(keyData);
        addKeyToList(keyData);
        await sleep(150);
        if (run !== batchRun) return;
    }

    batchGenerateBtn.disabled = false;
    batchGenerateBtn.textContent = '📦 批量生成 (10个)';
    updateIdeology('security');
}

function handleManualGenerate() {
    const exponent = parseInt(manualExponent.value);

    if (!exponent || exponent < 1 || exponent >= currentPrime) {
        alert(`请输入 1 到 ${currentPrime - 1} 之间的整数`);
        return;
    }

    const keyData = generateKey(exponent);
    if (keyData) {
        displayComputation(keyData);
        addKeyToList(keyData);
        manualExponent.value = '';
    }
}

function handlePrimeChange() {
    stopBatch();
    updatePrimeInfo();
    findGenerator();
    resetSystem();
    updateIdeology('prime');
}

function resetSystem() {
    generatedKeys.clear();
    keyHistory = [];
    keyListContainer.innerHTML = '<p class="empty-hint">点击"生成密钥"开始生成...</p>';
    computationBox.style.display = 'none';
    updateStats();
    renderCycleVisualization();
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Event Listeners
function attachEventListeners() {
    primeSelect.addEventListener('change', handlePrimeChange);
    findGeneratorBtn.addEventListener('click', findGenerator);
    generateKeyBtn.addEventListener('click', handleGenerateKey);
    batchGenerateBtn.addEventListener('click', handleBatchGenerate);
    manualGenerateBtn.addEventListener('click', handleManualGenerate);

    manualExponent.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleManualGenerate();
        }
    });

    resetBtn.addEventListener('click', () => {
        if (confirm('确定要重置系统吗？所有已生成的密钥将被清除。')) {
            handlePrimeChange();
        }
    });
}
