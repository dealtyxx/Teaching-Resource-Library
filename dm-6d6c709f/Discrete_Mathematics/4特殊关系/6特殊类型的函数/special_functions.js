/**
 * Red Mathematics - Special Functions Visualization
 */

// DOM Elements
const canvas = document.getElementById('functionCanvas');
const ctx = canvas.getContext('2d');
const controlsBar = document.getElementById('controlsBar');
const overlayText = document.getElementById('overlayText');
const conceptTitle = document.getElementById('conceptTitle');
const conceptDesc = document.getElementById('conceptDesc');
const conceptMath = document.getElementById('conceptMath');
const conceptIcon = document.getElementById('conceptIcon');
const insightText = document.getElementById('insightText');
const conceptCard = document.getElementById('conceptCard');
const valInput = document.getElementById('valInput');
const valOutput = document.getElementById('valOutput');
const navBtns = document.querySelectorAll('.nav-btn');
const resetBtn = document.getElementById('resetBtn');

// State
let currentMode = 'identity';
let width, height;
let originX, originY;
let scale = 40; // pixels per unit
let mouseX = 0;
let animationId = null;
let time = 0;

// Parameters
let params = {
    slope: 1,
    growth: 0.5,
    constant: 2,
    period: 2,
    amplitude: 2,
    left: -2,
    length: 4
};

// Initialization
function init() {
    setupResize();
    setupNav();
    updateMode('identity');
    startAnimation();

    canvas.addEventListener('mousemove', handleMouseMove);

    // 键盘：焦点在图上时，用左右方向键移动输入 x
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'slider');
    canvas.setAttribute('aria-label', '输入 x，用左右方向键移动');
    const speak = () => canvas.setAttribute('aria-valuenow', ((mouseX - originX) / scale).toFixed(2));
    canvas.addEventListener('keydown', event => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return;
        event.preventDefault();
        mouseX = Math.max(0, Math.min(width, mouseX + step * scale / 4));
        speak();
    });
    speak();
}

function setupResize() {
    const resize = () => {
        const container = canvas.parentElement;
        width = container.clientWidth;
        height = container.clientHeight;
        canvas.width = width;
        canvas.height = height;
        originX = width / 2;
        originY = height / 2;
    };
    window.addEventListener('resize', resize);
    resize();
}

function setupNav() {
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            updateMode(btn.dataset.mode);
        });
    });

    resetBtn.addEventListener('click', () => {
        params = { slope: 1, growth: 0.5, constant: 2, period: 2, amplitude: 2, left: -2, length: 4 };
        updateControls();
        updateInsight(); // 公式里有参数，重置后一起更新
    });
}

function updateMode(mode) {
    currentMode = mode;

    // Update UI
    navBtns.forEach(btn => {
        if (btn.dataset.mode === mode) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    updateControls();
    updateInsight();
}

function updateControls() {
    controlsBar.innerHTML = '';

    if (currentMode === 'identity') {
        // No params for pure identity, maybe just visual scale?
        // Or "Deviation" to show what happens if not identity?
        // Let's keep it simple: No controls, just pure truth.
        controlsBar.innerHTML = '<div style="color:#666;font-style:italic">恒等函数无需参数调节，它代表绝对的真理与初心。</div>';
    } else if (currentMode === 'monotonic') {
        createSlider('增长速率 (Growth Rate)', 0.1, 2, params.growth, 0.1, val => params.growth = parseFloat(val));
    } else if (currentMode === 'constant') {
        createSlider('定力值 (Constant Value)', -4, 4, params.constant, 0.5, val => params.constant = parseFloat(val));
    } else if (currentMode === 'periodic') {
        createSlider('角频率 ω', 0.5, 4, params.period, 0.5, val => { params.period = parseFloat(val); updateInsight(); });
        createSlider('发展幅度 (Amplitude)', 0.5, 3, params.amplitude, 0.5, val => params.amplitude = parseFloat(val));
    } else if (currentMode === 'indicator') {
        createSlider('A 的左端点', -5, 3, params.left, 1, val => { params.left = parseFloat(val); updateInsight(); });
        createSlider('A 的长度', 1, 6, params.length, 1, val => { params.length = parseFloat(val); updateInsight(); });
    }
}

function createSlider(label, min, max, val, step, callback) {
    const group = document.createElement('div');
    group.className = 'control-group';

    const labelEl = document.createElement('div');
    labelEl.className = 'control-label';
    labelEl.innerHTML = `<span>${label}</span><span>${val}</span>`;

    const input = document.createElement('input');
    input.type = 'range';
    input.min = min;
    input.max = max;
    input.value = val;
    input.step = step;

    input.addEventListener('input', (e) => {
        callback(e.target.value);
        labelEl.querySelector('span:last-child').textContent = e.target.value;
    });

    group.appendChild(labelEl);
    group.appendChild(input);
    controlsBar.appendChild(group);
}

function updateInsight() {
    if (currentMode === 'identity') {
        conceptTitle.textContent = '恒等函数 (Identity)';
        conceptIcon.textContent = '⚓';
        conceptMath.textContent = 'f(x) = x';
        conceptDesc.textContent = '输入永远等于输出。无论外界如何变化，本质始终如一。';
        conceptCard.style.borderTopColor = '#d63031';
        insightText.textContent = '"不忘初心，方得始终"。恒等函数象征着中国共产党人的初心和使命。无论走得多远，都不能忘记来时的路，行动（输出）必须始终与初心（输入）保持一致。';
    } else if (currentMode === 'monotonic') {
        conceptTitle.textContent = '单调函数 (Monotonic)';
        conceptIcon.textContent = '📈';
        conceptMath.textContent = 'x₁ < x₂ ⇒ f(x₁) ≤ f(x₂)';
        conceptDesc.textContent = '随着输入增加，输出从不下降。代表持续的增长和进步。';
        conceptCard.style.borderTopColor = '#00b894';
        insightText.textContent = '"稳中求进"是工作总基调。单调递增象征着国家综合国力和人民生活水平的持续提升。虽然增速（导数）可能有快有慢，但总体趋势始终向上，没有倒退。';
    } else if (currentMode === 'constant') {
        conceptTitle.textContent = '常数函数 (Constant)';
        conceptIcon.textContent = '🏔️';
        conceptMath.textContent = 'f(x) = C';
        conceptDesc.textContent = '无论输入如何变化，输出保持不变。代表绝对的稳定和定力。';
        conceptCard.style.borderTopColor = '#fdcb6e';
        insightText.textContent = '"战略定力"是治国理政的重要品质。面对国际局势的风云变幻（输入x的波动），我们坚持和平发展的原则立场（输出y）始终不变，任凭风浪起，稳坐钓鱼台。';
    } else if (currentMode === 'periodic') {
        conceptTitle.textContent = '周期函数 (Periodic)';
        conceptIcon.textContent = '🔄';
        conceptMath.textContent = '存在 T ≠ 0，对任意 x 都有 f(x + T) = f(x)';
        conceptDesc.textContent = `每隔一定间隔，规律重复出现。图中是正弦函数，ω = ${params.period}，最小正周期 T = 2π/ω ≈ ${(2 * Math.PI / params.period).toFixed(2)}。T 不能取 0，否则每个函数都成了周期函数。`;
        conceptCard.style.borderTopColor = '#0984e3';
        insightText.textContent = '"五年规划"是周期性的生动体现。从"一五"到"十四五"，我们遵循客观规律，一轮接一轮地规划、建设、总结，在循环中实现螺旋式上升，不断迈向新台阶。';
    } else if (currentMode === 'indicator') {
        conceptTitle.textContent = '特征函数 (Characteristic)';
        conceptIcon.textContent = '🚩';
        conceptMath.textContent = `A = [${params.left}, ${params.left + params.length}]，χ_A(x) = 1 (x ∈ A)，χ_A(x) = 0 (x ∉ A)`;
        conceptDesc.textContent = '属于集合 A 的输入取 1，不属于的取 0。每个子集恰好对应一个特征函数。它只有两个值，所以不是单射。';
        conceptCard.style.borderTopColor = '#e17055';
        insightText.textContent = '特征函数以 0 和 1 明辨“是否归属”，界限清楚，不含糊。';
    }
}

/** 当前函数在 x 处的值。 */
function valueAt(x) {
    if (currentMode === 'identity') return x;
    if (currentMode === 'monotonic') return x * params.growth + (x > 0 ? Math.pow(x, 1.5) * 0.1 : -Math.pow(Math.abs(x), 1.5) * 0.1);
    if (currentMode === 'constant') return params.constant;
    if (currentMode === 'indicator') return characteristic(x, params.left, params.left + params.length);
    return params.amplitude * Math.sin(params.period * x + time);
}

/** 集合 A = [left, right] 的特征函数：属于 A 取 1，不属于取 0。 */
function characteristic(x, left, right) {
    return x >= left && x <= right ? 1 : 0;
}

// Drawing
function startAnimation() {
    const loop = () => {
        draw();
        time += 0.02;
        animationId = requestAnimationFrame(loop);
    };
    loop();
}

function draw() {
    ctx.clearRect(0, 0, width, height);

    // Draw Grid
    drawGrid();

    // Draw Function
    ctx.beginPath();
    ctx.lineWidth = 3;

    // Color based on mode
    if (currentMode === 'identity') ctx.strokeStyle = '#d63031';
    else if (currentMode === 'monotonic') ctx.strokeStyle = '#00b894';
    else if (currentMode === 'constant') ctx.strokeStyle = '#fdcb6e';
    else if (currentMode === 'periodic') ctx.strokeStyle = '#0984e3';
    else if (currentMode === 'indicator') ctx.strokeStyle = '#e17055';

    let before = null;
    for (let px = 0; px < width; px += 2) {
        const y = valueAt((px - originX) / scale), py = originY - y * scale;
        // 特征函数在端点处跳变，断开不连
        if (before === null || (currentMode === 'indicator' && y !== before)) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        before = y;
    }
    ctx.stroke();

    // Draw Mouse Point
    drawMousePoint();
}

function drawGrid() {
    ctx.strokeStyle = '#eee';
    ctx.lineWidth = 1;

    // Vertical
    for (let x = originX % scale; x < width; x += scale) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }

    // Horizontal
    for (let y = originY % scale; y < height; y += scale) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 2;

    // X Axis
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.stroke();

    // Y Axis
    ctx.beginPath();
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();
}

function drawMousePoint() {
    const x = (mouseX - originX) / scale;
    const y = valueAt(x);

    const py = originY - y * scale;

    // Draw Point
    ctx.fillStyle = '#2c1810';
    ctx.beginPath();
    ctx.arc(mouseX, py, 6, 0, Math.PI * 2);
    ctx.fill();

    // Draw Dashed Lines
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 1;

    ctx.beginPath();
    ctx.moveTo(mouseX, originY);
    ctx.lineTo(mouseX, py);
    ctx.lineTo(originX, py);
    ctx.stroke();
    ctx.setLineDash([]);

    // Update Stats
    valInput.textContent = x.toFixed(2);
    valOutput.textContent = y.toFixed(2);

    // Overlay Text Logic
    updateOverlay(x, y);
}

function updateOverlay(x, y) {
    let text = '';
    if (currentMode === 'identity') {
        if (Math.abs(x) < 0.5) text = '初心 (Origin)';
        else text = '行动 = 初心';
    } else if (currentMode === 'monotonic') {
        if (x > 2) text = '持续增长 (Growth)';
        else if (x < -2) text = '积累阶段 (Accumulation)';
    } else if (currentMode === 'constant') {
        text = '战略定力 (Determination)';
    } else if (currentMode === 'periodic') {
        // Identify peaks
        const phase = (params.period * x + time) % (2 * Math.PI);
        if (Math.abs(phase - Math.PI / 2) < 0.5) text = '规划高潮 (Peak)';
        else if (Math.abs(phase - 3 * Math.PI / 2) < 0.5) text = '总结蓄力 (Valley)';
    } else if (currentMode === 'indicator') {
        text = y ? 'x ∈ A' : 'x ∉ A';
    }

    if (text) {
        overlayText.textContent = text;
        overlayText.style.opacity = 1;
        overlayText.style.left = `${mouseX + 15}px`;
        overlayText.style.top = `${originY - y * scale - 40}px`;
    } else {
        overlayText.style.opacity = 0;
    }
}

function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
}

// Start
init();
