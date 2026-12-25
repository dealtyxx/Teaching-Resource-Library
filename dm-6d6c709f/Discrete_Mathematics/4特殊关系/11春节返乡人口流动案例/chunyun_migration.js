/**
 * Spring Festival Population Migration Visualization
 * 春运：函数复合与逆运算
 */

const canvas = document.getElementById('migrationCanvas');
const ctx = canvas.getContext('2d');

// State
let currentMode = 'outbound'; // outbound, inbound, composition

// f：第 x 天 → 当天由城市返回农村的人数（万人）。逆函数把人数对应回天数。
const f = x => 2 * x + 3;
const fInverse = y => (y - 3) / 2;

const DAY = { range: [0, 14], step: 7, name: '天数', show: v => `第 ${trim(v)} 天`, axis: '时间 (天)' };
const PEOPLE = { range: [3, 31], step: 7, name: '人数', show: v => `${trim(v)} 万人`, axis: '人数 (万人)' };
const MODES = {
    outbound: { run: f, input: DAY, output: PEOPLE, color: '#0984e3', direction: '天数 → 人数', slider: '输入 x：第几天',
        title: '返乡函数 f', formula: '$f(x) = 2x + 3$', note: '由第几天得到返乡人数' },
    inbound: { run: fInverse, input: PEOPLE, output: DAY, color: '#fd79a8', direction: '人数 → 天数', slider: '输入 y：返乡人数（万人）',
        title: '逆函数 f⁻¹', formula: '$f^{-1}(y) = \\frac{y-3}{2}$', note: '由返乡人数反推是第几天' },
    composition: { run: x => fInverse(f(x)), input: DAY, output: DAY, color: '#6c5ce7', direction: '天数 → 人数 → 天数', slider: '输入 x：第几天',
        title: '先用 f，再用 f⁻¹', formula: '$(f^{-1} \\circ f)(x) = \\frac{(2x+3)-3}{2} = x$', note: '回到原来的天数，是恒等函数' }
};
let current = 0;   // 滑块的值，含义由当前模式的 input 决定
const trim = v => String(Math.round(v * 100) / 100);

// Initialize
function init() {
    setupCanvas();
    setupControls();
    updateVisualization();
}

function setupCanvas() {
    function resize() {
        const container = canvas.parentElement;
        const styles = getComputedStyle(container);
        const padX = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
        const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
        const width = Math.max(260, container.clientWidth - padX);
        const height = Math.max(220, container.clientHeight - padY);

        // Set display size
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';

        // Set actual size in memory (scaled for retina displays)
        const scale = window.devicePixelRatio || 1;
        canvas.width = Math.floor(width * scale);
        canvas.height = Math.floor(height * scale);

        // Normalize coordinate system
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(scale, scale);

        drawGraph();
    }
    resize();
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) {
        new ResizeObserver(() => requestAnimationFrame(resize)).observe(canvas.parentElement);
    }
    setTimeout(resize, 300);
    setTimeout(resize, 1200);
}

function setupControls() {
    const slider = document.getElementById('timeSlider');
    slider.addEventListener('input', e => {
        current = parseFloat(e.target.value);
        updateVisualization();
    });

    document.getElementById('outboundBtn').addEventListener('click', () => setMode('outbound'));
    document.getElementById('inboundBtn').addEventListener('click', () => setMode('inbound'));
    document.getElementById('compositionBtn').addEventListener('click', () => setMode('composition'));
}

function setMode(mode) {
    const before = MODES[currentMode];
    currentMode = mode;
    const { input, slider: name } = MODES[mode], slider = document.getElementById('timeSlider');

    // 换了输入的含义时，接着用刚才的输出，便于对照 f 与 f⁻¹
    if (before.input !== input) current = input === PEOPLE ? f(current) : fInverse(current);
    slider.min = input.range[0];
    slider.max = input.range[1];
    slider.value = current;
    document.getElementById('sliderName').textContent = name;
    document.getElementById('markLow').textContent = input.range[0];
    document.getElementById('markMiddle').textContent = (input.range[0] + input.range[1]) / 2;
    document.getElementById('markHigh').textContent = input.range[1];

    document.querySelectorAll('.mode-btn').forEach(btn => {
        const on = btn.dataset.mode === mode;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', String(on));
    });

    updateVisualization();
}

function updateVisualization() {
    const { run, input, output, direction, title, formula, note } = MODES[currentMode], result = run(current);

    for (const id of ['inputValue', 'statInput']) document.getElementById(id).textContent = input.show(current);
    for (const id of ['outputValue', 'statOutput']) document.getElementById(id).textContent = output.show(result);
    document.getElementById('timeDisplay').textContent = trim(current);
    document.getElementById('direction').textContent = direction;
    document.getElementById('functionDisplay').innerHTML = `
        <div class="function-card ${currentMode === 'inbound' ? 'inbound' : 'outbound'}">
            <h4>${title}</h4>
            <div class="formula">${formula}</div>
            <p>${note}</p>
        </div>
    `;

    // Redraw graph
    drawGraph();

    // Trigger MathJax
    if (window.MathJax) {
        window.MathJax&&window.MathJax.typesetPromise&&MathJax.typesetPromise();
    }
}

function drawGraph() {
    const { run, input, output, color } = MODES[currentMode], [low, high] = input.range;
    // Use style dimensions for drawing
    const w = parseFloat(canvas.style.width) || 600;
    const h = parseFloat(canvas.style.height) || 400;

    ctx.clearRect(0, 0, w, h);

    // Draw grid
    ctx.save();
    ctx.strokeStyle = '#f0f0f0';
    ctx.lineWidth = 0.5;

    const gridSize = 40;
    for (let x = 0; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }
    ctx.restore();

    // Draw axes
    const originX = 60;
    const originY = h - 60;
    const scaleX = (w - 100) / high;
    const scaleY = (h - 100) / output.range[1];

    ctx.save();
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 2;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(w - 20, originY);
    ctx.stroke();

    // Arrow
    ctx.beginPath();
    ctx.moveTo(w - 20, originY);
    ctx.lineTo(w - 30, originY - 5);
    ctx.lineTo(w - 30, originY + 5);
    ctx.closePath();
    ctx.fill();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(originX, 20);
    ctx.stroke();

    // Arrow
    ctx.beginPath();
    ctx.moveTo(originX, 20);
    ctx.lineTo(originX - 5, 30);
    ctx.lineTo(originX + 5, 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Labels
    ctx.fillStyle = '#6b4a38';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(input.axis, w - 50, originY + 34);
    ctx.save();
    ctx.translate(25, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(output.axis, 0, 0);
    ctx.restore();

    // Draw function curve
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();

    // 三个函数的图像都是线段，连接两个端点即可
    ctx.moveTo(originX + low * scaleX, originY - run(low) * scaleY);
    ctx.lineTo(originX + high * scaleX, originY - run(high) * scaleY);
    ctx.stroke();
    ctx.restore();

    // Draw current point
    const pointX = originX + current * scaleX;
    const pointY = originY - run(current) * scaleY;

    // Draw dashed lines to axes
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(214, 48, 49, 0.5)';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(pointX, pointY);
    ctx.lineTo(pointX, originY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pointX, pointY);
    ctx.lineTo(originX, pointY);
    ctx.stroke();
    ctx.restore();

    // Highlight point
    ctx.save();
    ctx.fillStyle = '#d63031';
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pointX, pointY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Tick marks
    ctx.save();
    ctx.fillStyle = '#6b4a38';
    ctx.font = '11px Arial';
    ctx.strokeStyle = '#2c1810';
    ctx.lineWidth = 1;

    // X-axis ticks
    ctx.textAlign = 'center';
    for (let x = 0; x <= high; x += input.step) {
        const px = originX + x * scaleX;
        ctx.fillText(x, px, originY + 18);
        ctx.beginPath();
        ctx.moveTo(px, originY - 4);
        ctx.lineTo(px, originY + 4);
        ctx.stroke();
    }

    // Y-axis ticks
    ctx.textAlign = 'right';
    for (let y = 0; y <= output.range[1]; y += output.step) {
        const py = originY - y * scaleY;
        if (py >= 20 && py <= originY) {
            ctx.fillText(y, originX - 8, py + 4);
            ctx.beginPath();
            ctx.moveTo(originX - 4, py);
            ctx.lineTo(originX + 4, py);
            ctx.stroke();
        }
    }
    ctx.restore();
}

// Start
init();
