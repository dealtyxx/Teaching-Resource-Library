/**
 * Red Mathematics - Function Properties Visualization
 */

// DOM Elements
const domainNodes = document.getElementById('domainNodes');
const codomainNodes = document.getElementById('codomainNodes');
const connectionsSvg = document.getElementById('connectionsSvg');
const statusBar = document.getElementById('statusBar');
const statusMessage = document.getElementById('statusMessage');
const statusIcon = document.querySelector('.status-icon');
const insightText = document.getElementById('insightText');
let conceptName = document.getElementById('conceptName');
let conceptMath = document.getElementById('conceptMath');
let conceptDesc = document.getElementById('conceptDesc');
const navBtns = document.querySelectorAll('.nav-btn');
const resetBtn = document.getElementById('resetBtn');
const sizeMode = document.getElementById('sizeMode');
const inverseBtn = document.getElementById('inverseBtn');
const inverseText = document.getElementById('inverseText');

// Data
const ALL_TEAMS = [
    { id: 'x1', name: '医疗队', icon: '👨‍⚕️' },
    { id: 'x2', name: '支教团', icon: '👩‍🏫' },
    { id: 'x3', name: '科技组', icon: '👨‍💻' },
    { id: 'x4', name: '社工站', icon: '🧡' },
    { id: 'x5', name: '普法队', icon: '⚖️' }
];

const ALL_NEEDS = [
    { id: 'y1', name: '健康医疗', icon: '🏥' },
    { id: 'y2', name: '基础教育', icon: '📚' },
    { id: 'y3', name: '数字农业', icon: '🌾' },
    { id: 'y4', name: '养老服务', icon: '👵' },
    { id: 'y5', name: '就业服务', icon: '💼' }
];

// State
let currentMode = 'injective'; // injective, surjective, bijective
let mappings = new Map(); // x_id -> y_id
let selectedSource = null;
let TEAMS = ALL_TEAMS.slice(0, 4), NEEDS = ALL_NEEDS.slice(0, 4);
let reversed = false; // 箭头是否已经反过来

// Initialization
function init() {
    mountConceptCard();
    setupNav();
    renderNodes();
    updateMode('injective');

    // Add resize listener to redraw lines
    window.addEventListener('resize', renderConnections);
}

function mountConceptCard() {
    const bottomPanel = document.querySelector('.bottom-panel');
    const oldOverlay = document.querySelector('.app-container > .concept-overlay');
    const card = document.createElement('div');

    card.className = 'concept-overlay';
    card.innerHTML = `
        <h4 id="conceptNameLive"></h4>
        <div class="math-def" id="conceptMathLive"></div>
        <p class="concept-desc" id="conceptDescLive"></p>
    `;

    bottomPanel.appendChild(card);
    if (oldOverlay) oldOverlay.setAttribute('aria-hidden', 'true');

    conceptName = document.getElementById('conceptNameLive');
    conceptMath = document.getElementById('conceptMathLive');
    conceptDesc = document.getElementById('conceptDescLive');
}

function setupNav() {
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            updateMode(btn.dataset.mode);
        });
    });

    resetBtn.addEventListener('click', clearMap);
    sizeMode.addEventListener('change', () => {
        TEAMS = ALL_TEAMS.slice(0, Number(sizeMode.value[0]));
        NEEDS = ALL_NEEDS.slice(0, Number(sizeMode.value[1]));
        renderNodes();
        clearMap();
    });
    inverseBtn.addEventListener('click', () => {
        reversed = !reversed;
        renderConnections();
        showInverse();
    });
}

function clearMap() {
    mappings.clear();
    selectedSource = null;
    document.querySelectorAll('.node-item').forEach(el => el.classList.remove('selected'));
    mapChanged();
}

/** 对应改变以后，箭头回到 f 的方向，结论重新判断。 */
function mapChanged() {
    reversed = false;
    renderConnections();
    showInverse();
    checkStatus();
}

/** 把箭头反过来以后，每项需求恰好对应一个团队时，f⁻¹ 才是函数。 */
function showInverse() {
    inverseBtn.textContent = reversed ? '⇄ 变回 f' : '⇄ 把箭头反过来';
    if (!reversed) { inverseText.textContent = ''; return; }
    if (mappings.size < TEAMS.length) { inverseText.textContent = '先给每个团队连上一项需求，再看反过来是不是函数。'; return; }
    const teamsOf = need => TEAMS.filter(t => mappings.get(t.id) === need.id).map(t => t.name);
    const faults = NEEDS.filter(n => teamsOf(n).length !== 1).map(n => teamsOf(n).length ? `${n.name}对应${teamsOf(n).join('和')}` : `${n.name}没有团队对应`);
    inverseText.textContent = faults.length ? `反过来不是函数：${faults.join('；')}。f 不是双射，没有逆函数。`
        : `f 是双射，逆函数 f⁻¹ 存在：${NEEDS.map(n => `${n.name}→${teamsOf(n)[0]}`).join('，')}。`;
}

function updateMode(mode) {
    currentMode = mode;

    // Update Nav UI
    navBtns.forEach(btn => {
        if (btn.dataset.mode === mode) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    // Update Concept Overlay
    const overlay = document.querySelector('.concept-overlay');
    if (mode === 'injective') {
        conceptName.textContent = '单射 (Injective)';
        conceptName.style.textAlign = 'center';
        conceptMath.textContent = 'f(x₁) = f(x₂) ⇒ x₁ = x₂';
        conceptDesc.textContent = '不同的输入必须对应不同的输出。在服务中，这意味着"专人专责"，避免职能交叉冲突。';
        insightText.textContent = '单射强调"各司其职"。医疗队专注健康，支教团专注教育，分工明确，责任到人，避免资源浪费和推诿扯皮。';
        overlay.style.borderLeftColor = '#e17055';
    } else if (mode === 'surjective') {
        conceptName.textContent = '满射 (Surjective)';
        conceptName.style.textAlign = 'center';
        conceptMath.textContent = 'Range(f) = Y';
        conceptDesc.textContent = '陪域中的每个元素都至少有一个原像。这意味着"全覆盖"，没有遗漏的需求。';
        insightText.textContent = '满射强调"一个都不能少"。无论是健康、教育还是养老，每一项社区需求都有对应的团队负责，实现公共服务的全面覆盖。';
        overlay.style.borderLeftColor = '#74b9ff';
    } else {
        conceptName.textContent = '双射 (Bijective)';
        conceptName.style.textAlign = 'center';
        conceptMath.textContent = 'Injective + Surjective';
        conceptDesc.textContent = '既是单射又是满射。一一对应，完美匹配。';
        insightText.textContent = '双射代表"精准匹配"。资源配置达到最优状态，既没有职能重叠（单射），也没有需求落空（满射），是供给侧改革的理想目标。';
        overlay.style.borderLeftColor = '#6c5ce7';
    }

    checkStatus();
}

function renderNodes() {
    // Domain
    domainNodes.innerHTML = '';
    TEAMS.forEach(t => {
        const el = document.createElement('div');
        el.className = 'node-item';
        el.dataset.id = t.id;
        el.innerHTML = `<span class="node-icon">${t.icon}</span><span class="node-label">${t.name}</span>`;

        el.addEventListener('click', () => handleSourceClick(t.id));
        domainNodes.appendChild(el);
    });

    // Codomain
    codomainNodes.innerHTML = '';
    NEEDS.forEach(n => {
        const el = document.createElement('div');
        el.className = 'node-item';
        el.dataset.id = n.id;
        el.innerHTML = `<span class="node-icon">${n.icon}</span><span class="node-label">${n.name}</span>`;

        el.addEventListener('click', () => handleTargetClick(n.id));
        codomainNodes.appendChild(el);
    });
}

function handleSourceClick(id) {
    if (selectedSource === id) {
        selectedSource = null;
        document.querySelectorAll('.node-item').forEach(el => el.classList.remove('selected'));
    } else {
        selectedSource = id;
        document.querySelectorAll('.node-item').forEach(el => el.classList.remove('selected'));
        domainNodes.querySelector(`[data-id="${id}"]`).classList.add('selected');
    }
}

function handleTargetClick(id) {
    if (selectedSource) {
        // Create/Update Mapping
        mappings.set(selectedSource, id);
        selectedSource = null;
        document.querySelectorAll('.node-item').forEach(el => el.classList.remove('selected'));
        mapChanged();
    }
}

function renderConnections() {
    // Clear lines (keep defs)
    while (connectionsSvg.children.length > 1) {
        connectionsSvg.lastChild.remove();
    }

    const svgRect = connectionsSvg.getBoundingClientRect();
    const width = Math.max(360, Math.round(svgRect.width || connectionsSvg.clientWidth || 720));
    const height = Math.max(280, Math.round(svgRect.height || connectionsSvg.clientHeight || 420));

    connectionsSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    connectionsSvg.setAttribute('preserveAspectRatio', 'none');

    mappings.forEach((targetId, sourceId) => {
        const sourceEl = domainNodes.querySelector(`[data-id="${sourceId}"]`);
        const targetEl = codomainNodes.querySelector(`[data-id="${targetId}"]`);

        if (sourceEl && targetEl) {
            const sRect = sourceEl.getBoundingClientRect();
            const tRect = targetEl.getBoundingClientRect();

            const x1 = clamp(sRect.right - svgRect.left + 8, 12, width - 12);
            const y1 = clamp(sRect.top - svgRect.top + sRect.height / 2, 12, height - 12);
            const x2 = clamp(tRect.left - svgRect.left - 12, 12, width - 12);
            const y2 = clamp(tRect.top - svgRect.top + tRect.height / 2, 12, height - 12);
            const dx = Math.max(80, Math.abs(x2 - x1) * 0.45);

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            line.setAttribute('d', reversed
                ? `M ${x2 + 8} ${y2} C ${x2 - dx} ${y2}, ${x1 + dx} ${y1}, ${x1 + 6} ${y1}`
                : `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`);
            line.setAttribute('class', 'connection-line');
            line.setAttribute('aria-label', '删除这条映射');

            // Allow removing connection by clicking line
            line.addEventListener('click', (e) => {
                e.stopPropagation();
                mappings.delete(sourceId);
                mapChanged();
            });

            connectionsSvg.appendChild(line);
        }
    });
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

/** 两边数量对三类函数的限制。 */
function sizeNote() {
    const x = TEAMS.length, y = NEEDS.length;
    if (x === y) return '两边一样多：有限集上单射和满射一定同时成立（定理 4.2.2），所以三种判定结果相同。';
    return x < y ? `${x} 个团队去对 ${y} 项需求，至少有 ${y - x} 项没有团队，不可能是满射，也不可能是双射。` : `${x} 个团队去对 ${y} 项需求，至少有两个团队对应同一项，不可能是单射，也不可能是双射。`;
}

function checkStatus() {
    // 1. Check Function Validity (Each input maps to at most one output - enforced by Map structure)
    const isTotal = mappings.size === TEAMS.length;

    // 2. Check Injective (One-to-One)
    // No two inputs map to same output
    const values = Array.from(mappings.values());
    const uniqueValues = new Set(values);
    const isInjective = values.length === uniqueValues.size;

    // 3. Check Surjective (Onto)
    // Every element in codomain is mapped to
    const isSurjective = uniqueValues.size === NEEDS.length;

    // Update UI based on mode
    statusBar.className = 'status-bar';
    statusIcon.textContent = '❓';

    if (!isTotal) {
        statusMessage.textContent = '请先为所有服务团队分配任务...';
        return;
    }

    if (currentMode === 'injective') {
        if (isInjective) {
            statusMessage.textContent = '✅ 判定成功：单射！每个团队都有独特的职责，无冲突。';
            statusBar.classList.add('success');
            statusIcon.textContent = '✓';
        } else {
            statusMessage.textContent = '❌ 判定失败：非单射。存在多个团队负责同一个需求，职能重叠。';
            statusBar.classList.add('error');
            statusIcon.textContent = '✗';
        }
    } else if (currentMode === 'surjective') {
        if (isSurjective) {
            statusMessage.textContent = '✅ 判定成功：满射！所有需求都得到了响应，全覆盖。';
            statusBar.classList.add('success');
            statusIcon.textContent = '✓';
        } else {
            statusMessage.textContent = '❌ 判定失败：非满射。仍有需求未被覆盖（遗漏）。';
            statusBar.classList.add('error');
            statusIcon.textContent = '✗';
        }
    } else if (currentMode === 'bijective') {
        if (isInjective && isSurjective) {
            statusMessage.textContent = '✅ 判定成功：双射！精准匹配，资源配置最优。';
            statusBar.classList.add('success');
            statusIcon.textContent = '✓';
        } else {
            let msg = '❌ 判定失败：';
            if (!isInjective) msg += '存在职能重叠。';
            if (!isSurjective) msg += '存在需求遗漏。';
            statusMessage.textContent = msg;
            statusBar.classList.add('error');
            statusIcon.textContent = '✗';
        }
    }
    statusMessage.textContent += sizeNote();
}

// Start
init();
