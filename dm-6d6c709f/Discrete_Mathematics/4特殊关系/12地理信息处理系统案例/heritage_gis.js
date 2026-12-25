/**
 * Cultural Heritage GIS Visualization
 * 文化遗产地理信息系统
 */

// Heritage sites data (simplified coordinates)
const heritageSites = [
    { name: '故宫', nameEn: 'Forbidden City', x: 116.4, y: 39.9, color: '#c0392b' },
    { name: '长城', nameEn: 'Great Wall', x: 116.5, y: 40.4, color: '#e67e22' },
    { name: '兵马俑', nameEn: 'Terracotta Army', x: 109.3, y: 34.4, color: '#8b6914' },
    { name: '敦煌', nameEn: 'Dunhuang', x: 94.7, y: 40.1, color: '#27ae60' },
    { name: '布达拉宫', nameEn: 'Potala Palace', x: 91.1, y: 29.7, color: '#2980b9' },
    { name: '苏州园林', nameEn: 'Suzhou Gardens', x: 120.6, y: 31.3, color: '#8e44ad' }
];

// Canvas elements
const originalCanvas = document.getElementById('originalCanvas');
const transformedCanvas = document.getElementById('transformedCanvas');
const originalCtx = originalCanvas.getContext('2d');
const transformedCtx = transformedCanvas.getContext('2d');

// State
let rotation = 30; // degrees
let scale = 1.0;
let sites = JSON.parse(JSON.stringify(heritageSites)); // Deep copy
let transformedSites = [];
let applied = null; // 已经施加、还没有撤销的变换：{ theta, s }

// Initialize
function init() {
    setupCanvas();
    setupControls();
    populateHeritageList();
    updateVisualization();
}

function setupCanvas() {
    function resizeCanvas(canvas) {
        const container = canvas.parentElement;
        const styles = getComputedStyle(container);
        const padX = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
        const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
        const info = container.querySelector('.system-info');
        const heading = container.querySelector('h3');
        const reserved = (info ? info.offsetHeight : 0) + (heading ? heading.offsetHeight : 0) + 20;

        // Set canvas actual dimensions for rendering
        const dpr = window.devicePixelRatio || 1;
        const width = Math.max(180, container.clientWidth - padX);
        const height = Math.max(170, Math.min(260, container.clientHeight - padY - reserved));

        canvas.width = width * dpr;
        canvas.height = height * dpr;

        // Set display size
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';

        // Scale context for retina displays
        const ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);
    }

    function resizeAll() {
        resizeCanvas(originalCanvas);
        resizeCanvas(transformedCanvas);
        updateVisualization();
    }

    resizeCanvas(originalCanvas);
    resizeCanvas(transformedCanvas);

    window.addEventListener('resize', resizeAll);
    if (window.ResizeObserver) {
        const observer = new ResizeObserver(resizeAll);
        observer.observe(originalCanvas.parentElement);
        observer.observe(transformedCanvas.parentElement);
    }
    setTimeout(resizeAll, 300);
    setTimeout(resizeAll, 1200);
}

function setupControls() {
    const rotationSlider = document.getElementById('rotationSlider');
    const scaleSlider = document.getElementById('scaleSlider');

    rotationSlider.addEventListener('input', e => {
        rotation = parseFloat(e.target.value);
        document.getElementById('rotationValue').textContent = rotation + '°';
        document.getElementById('currentAngle').textContent = rotation + '°';
    });

    scaleSlider.addEventListener('input', e => {
        scale = parseFloat(e.target.value);
        document.getElementById('scaleValue').textContent = scale.toFixed(1);
        document.getElementById('currentScale').textContent = scale.toFixed(1) + '×';
    });

    document.getElementById('applyBtn').addEventListener('click', applyTransform);
    document.getElementById('inverseBtn').addEventListener('click', applyInverse);
    document.getElementById('resetBtn').addEventListener('click', reset);
}

/** 遗产地名单：编号与图上一致，变换以后把新坐标写在原坐标旁边。 */
function populateHeritageList() {
    const point = p => `(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`;
    document.getElementById('heritageList').innerHTML = sites.map((site, i) => `
        <div class="heritage-item" style="border-left-color:${site.color}">
            <strong>${i + 1} ${site.name}</strong>
            <span>${point(site)}${transformedSites.length ? ' → ' + point(transformedSites[i]) : ''}</span>
        </div>`).join('');
}

// Coordinate transformation functions
function transform(x, y, theta, s) {
    const rad = theta * Math.PI / 180;
    const newX = s * (x * Math.cos(rad) - y * Math.sin(rad));
    const newY = s * (x * Math.sin(rad) + y * Math.cos(rad));
    return { x: newX, y: newY };
}

function inverseTransform(x, y, theta, s) {
    const rad = theta * Math.PI / 180;
    const newX = (1 / s) * (x * Math.cos(rad) + y * Math.sin(rad));
    const newY = (1 / s) * (-x * Math.sin(rad) + y * Math.cos(rad));
    return { x: newX, y: newY };
}

function applyTransform() {
    applied = { theta: rotation, s: scale };
    transformedSites = sites.map(site => ({ ...site, ...transform(site.x, site.y, applied.theta, applied.s) }));
    document.getElementById('transformStatus').textContent = `已变换（θ=${applied.theta}°，s=${applied.s.toFixed(1)}）`;
    updateVisualization();
}

/** 撤销已经施加的那一次变换：用当时的角度和系数，不用滑块现在的值。 */
function applyInverse() {
    if (!applied) return;
    transformedSites = transformedSites.map(site => ({ ...site, ...inverseTransform(site.x, site.y, applied.theta, applied.s) }));
    applied = null;
    const error = Math.max(...transformedSites.map((site, i) => Math.hypot(site.x - sites[i].x, site.y - sites[i].y)));
    document.getElementById('transformStatus').textContent = `已恢复（误差 ${error.toFixed(6)}）`;
    updateVisualization();
}

function reset() {
    rotation = 30;
    scale = 1.0;
    applied = null;
    transformedSites = [];

    document.getElementById('rotationSlider').value = 30;
    document.getElementById('scaleSlider').value = 1.0;
    document.getElementById('rotationValue').textContent = '30°';
    document.getElementById('scaleValue').textContent = '1.0';
    document.getElementById('currentAngle').textContent = '30°';
    document.getElementById('currentScale').textContent = '1.0×';
    document.getElementById('transformStatus').textContent = '原始';

    updateVisualization();
}

function updateVisualization() {
    document.getElementById('inverseBtn').disabled = !applied;
    populateHeritageList();
    drawCoordinateSystem(originalCtx, originalCanvas, sites, '原始坐标');
    drawCoordinateSystem(transformedCtx, transformedCanvas, transformedSites,
        !transformedSites.length ? '等待变换' : applied ? '变换后坐标' : '恢复后的坐标');
}

function drawCoordinateSystem(ctx, canvas, points, title) {
    // Get actual display dimensions
    const w = canvas.offsetWidth || parseInt(canvas.style.width) || 400;
    const h = canvas.offsetHeight || parseInt(canvas.style.height) || 400;

    ctx.clearRect(0, 0, w, h);

    // Background
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, w, h);

    const centerX = w / 2;
    const centerY = h / 2;
    const gridSize = 30;

    // Grid
    ctx.save();
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 1;

    for (let x = centerX % gridSize; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let y = centerY % gridSize; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }
    ctx.restore();

    // Axes
    ctx.save();
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(20, centerY);
    ctx.lineTo(w - 20, centerY);
    ctx.stroke();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(centerX, 20);
    ctx.lineTo(centerX, h - 20);
    ctx.stroke();

    // Arrows
    ctx.fillStyle = '#555';

    // X-axis arrow
    ctx.beginPath();
    ctx.moveTo(w - 20, centerY);
    ctx.lineTo(w - 28, centerY - 4);
    ctx.lineTo(w - 28, centerY + 4);
    ctx.closePath();
    ctx.fill();

    // Y-axis arrow
    ctx.beginPath();
    ctx.moveTo(centerX, 20);
    ctx.lineTo(centerX - 4, 28);
    ctx.lineTo(centerX + 4, 28);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Labels
    ctx.save();
    ctx.fillStyle = '#666';
    ctx.font = '13px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('X', w - 35, centerY - 10);
    ctx.textAlign = 'center';
    ctx.fillText('Y', centerX + 15, 35);
    ctx.restore();

    // Title
    ctx.save();
    ctx.fillStyle = '#8b6914';
    ctx.font = 'bold 16px "Noto Serif SC", Arial';
    ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, h - 12);
    ctx.restore();

    if (!points.length) return;

    // 两幅图用同一个比例，各自以点群的中心对齐，所以缩放和旋转都看得出来
    const centre = list => ({ x: list.reduce((sum, p) => sum + p.x, 0) / list.length, y: list.reduce((sum, p) => sum + p.y, 0) / list.length });
    const from = centre(sites), reach = Math.max(...sites.map(p => Math.hypot(p.x - from.x, p.y - from.y))) * 2; // 缩放系数最大是 2
    const unit = (Math.min(w, h) / 2 - 24) / reach, middle = centre(points);
    const dots = points.map((p, i) => ({ label: String(i + 1), color: p.color, x: centerX + (p.x - middle.x) * unit, y: centerY - (p.y - middle.y) * unit }));

    dots.forEach(dot => {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = dot.color;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
    });

    // 编号放在点的旁边，从八个方向里选离其他点和编号最远的一个
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2c1810';
    const placed = [];
    dots.forEach(dot => {
        const spots = Array.from({ length: 8 }, (_, k) => ({ x: dot.x + 14 * Math.cos(k * Math.PI / 4), y: dot.y - 14 * Math.sin(k * Math.PI / 4) }));
        const room = spot => Math.min(...dots.filter(d => d !== dot).concat(placed).map(d => Math.hypot(d.x - spot.x, d.y - spot.y)));
        const best = spots.reduce((a, b) => room(b) > room(a) + 0.01 ? b : a);
        placed.push(best);
        ctx.fillText(dot.label, best.x, best.y);
    });
    ctx.textBaseline = 'alphabetic';
}

// Start
init();
