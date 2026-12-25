/**
 * 红色征程 - 哈密顿回路/通路可视化
 * Revolutionary Journey - Hamiltonian Circuit/Path Visualizer
 */

// DOM Elements
const svg = document.getElementById('graphSvg');
const edgesGroup = document.getElementById('edgesGroup');
const nodesGroup = document.getElementById('nodesGroup');
const generateBtn = document.getElementById('generateBtn');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const speedInput = document.getElementById('speed');
const statusText = document.getElementById('statusText');
const pathList = document.getElementById('pathList');
const algorithmSelect = document.getElementById('algorithmSelect');
const nodeCountDisplay = document.getElementById('nodeCount');
const visitedCountDisplay = document.getElementById('visitedCount');
const conceptInfo = document.getElementById('conceptInfo');

// State
let nodes = [];
let edges = [];
let adjacencyList = new Map();
let isRunning = false;
let currentGraphType = 'hamiltonian-circuit';
let nodeElements = new Map();
let edgeElements = new Map();
let pathOrder = [];

// Constants
const NODE_RADIUS = 34;
const BOARD = 460;   // 画图坐标的边长，图随画板缩放
const REVOLUTIONARY_SITES = [
    { name: "上海", desc: "建党伟业" },
    { name: "井冈山", desc: "星火燎原" },
    { name: "遵义", desc: "伟大转折" },
    { name: "延安", desc: "革命圣地" },
    { name: "西柏坡", desc: "进京赶考" },
    { name: "北京", desc: "开国大典" },
    { name: "深圳", desc: "改革春雷" },
    { name: "浦东", desc: "开发开放" }
];

// Graph Type Info
const GRAPH_INFO = {
    'hamiltonian-circuit': {
        title: '哈密顿回路',
        description: '访问每个革命地点恰好一次,最终回到起点的完整征程。',
        condition: '图中存在一条回路,经过每个顶点恰好一次。',
        meaning: '象征革命事业的完整性,从人民中来,到人民中去。'
    },
    'hamiltonian-path': {
        title: '哈密顿通路',
        description: '访问每个革命地点恰好一次,但不回到起点。',
        condition: '图中存在一条路径,经过每个顶点恰好一次。',
        meaning: '体现革命征程有起点有终点,从旧社会走向新社会。'
    },
    'hamiltonian-graph': {
        title: '哈密顿图',
        description: '存在哈密顿回路的图。',
        condition: '找得到一条哈密顿回路。n≥3 的简单图若每个顶点度数≥n/2(Dirac定理),就一定找得到;这只是充分条件。',
        meaning: '代表革命根据地紧密联系,形成完整闭环。'
    },
    'non-hamiltonian': {
        title: '非哈密顿图',
        description: '不存在哈密顿回路的图,用于对比学习。',
        condition: '有割点或桥时,一定没有哈密顿回路。度数条件不满足时不能下结论:六边形每个度数只有2,却是哈密顿图。',
        meaning: '对比理解完整革命道路的重要性。'
    }
};

// Helper Functions
function createSVGElement(type, attributes = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', type);
    for (const [key, value] of Object.entries(attributes)) {
        el.setAttribute(key, value);
    }
    return el;
}

// 每次演示有一个编号。重置或换图以后编号改变，旧的演示在当前停顿处结束，不再改动页面
const STOPPED = Symbol('stopped');
let run = 0;
async function pause(ms) {
    const mine = run;
    await new Promise(resolve => setTimeout(resolve, ms));
    if (mine !== run) throw STOPPED;
}

function getDelay() {
    const val = parseInt(speedInput.value);
    return Math.max(80, 1000 - (val * 9));
}

// Update Info Panel
function updateConceptInfo(type) {
    const info = GRAPH_INFO[type];
    conceptInfo.innerHTML = `
        <p><strong>${info.title}:</strong> ${info.description}</p>
        <p><strong>判定条件:</strong> ${info.condition}</p>
        <p><strong>象征意义:</strong> ${info.meaning}</p>
    `;
}

// Graph Generation
// fresh 为真时另出一张同类型的图，否则用固定的示例图
function generateGraphByType(type, fresh = false) {
    const before = edges.map(e => e.id).sort().join();
    nodes = [];
    edges = [];
    adjacencyList.clear();

    svg.setAttribute('viewBox', `0 0 ${BOARD} ${BOARD}`);
    const centerX = BOARD / 2;
    const centerY = BOARD / 2;

    switch (type) {
        case 'hamiltonian-circuit':
        case 'hamiltonian-graph':
            generateHamiltonianCircuit(centerX, centerY);
            break;
        case 'hamiltonian-path':
            generateHamiltonianPath(centerX, centerY);
            break;
        case 'non-hamiltonian':
            generateNonHamiltonian(centerX, centerY);
            break;
    }

    if (fresh) {
        const kind = { 'hamiltonian-path': 'path', 'non-hamiltonian': 'none' }[type] || 'circuit';
        do {
            edges = [];
            HamiltonMath.randomGraph(kind, Math.random).edges.forEach(([u, v]) => addEdge(u, v));
        } while (edges.map(e => e.id).sort().join() === before);
    }

    buildAdjacencyList();
    renderGraph();
    resetState();
    updateStats();
}

// Generate Hamiltonian Circuit Graph
function generateHamiltonianCircuit(cx, cy) {
    const count = 6;
    const radius = Math.min(cx, cy) * 0.75;

    // Create nodes in circle
    for (let i = 0; i < count; i++) {
        const angle = (i * 2 * Math.PI / count) - Math.PI / 2;
        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);

        nodes.push({
            id: i,
            name: REVOLUTIONARY_SITES[i].name,
            desc: REVOLUTIONARY_SITES[i].desc,
            x, y
        });
    }

    // Create a Hamiltonian circuit (ring + some chords)
    for (let i = 0; i < count; i++) {
        addEdge(i, (i + 1) % count); // Ring
    }

    // Add chords for complexity
    addEdge(0, 2);
    addEdge(1, 4);
    addEdge(2, 5);
}

// Generate Hamiltonian Path Graph
function generateHamiltonianPath(cx, cy) {
    const count = 6;
    const radius = Math.min(cx, cy) * 0.75;

    for (let i = 0; i < count; i++) {
        const angle = (i * 2 * Math.PI / count) - Math.PI / 2;
        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);

        nodes.push({
            id: i,
            name: REVOLUTIONARY_SITES[i].name,
            desc: REVOLUTIONARY_SITES[i].desc,
            x, y
        });
    }

    // Create path structure
    for (let i = 0; i < count - 1; i++) {
        addEdge(i, (i + 1) % count);
    }
    addEdge(0, 3);
    addEdge(1, 4);
}

// Generate Non-Hamiltonian Graph (with articulation point)
function generateNonHamiltonian(cx, cy) {
    const count = 7;
    const radius = Math.min(cx, cy) * 0.75;

    for (let i = 0; i < count; i++) {
        const angle = (i * 2 * Math.PI / count) - Math.PI / 2;
        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);

        nodes.push({
            id: i,
            name: REVOLUTIONARY_SITES[i % REVOLUTIONARY_SITES.length].name,
            desc: REVOLUTIONARY_SITES[i % REVOLUTIONARY_SITES.length].desc,
            x, y
        });
    }

    // Create structure with bottleneck (node 3 is articulation point)
    addEdge(0, 1);
    addEdge(1, 2);
    addEdge(2, 0);
    addEdge(2, 3); // Bottleneck
    addEdge(3, 4);
    addEdge(4, 5);
    addEdge(5, 6);
    addEdge(6, 4);
}

function addEdge(u, v) {
    const id = `${Math.min(u, v)}-${Math.max(u, v)}`;
    if (!edges.find(e => e.id === id)) {
        edges.push({ u, v, id });
    }
}

function buildAdjacencyList() {
    adjacencyList.clear();
    nodes.forEach(node => adjacencyList.set(node.id, []));

    edges.forEach(edge => {
        adjacencyList.get(edge.u).push(edge.v);
        adjacencyList.get(edge.v).push(edge.u);
    });
    // 顶点从上海起按顺时针编号，邻点也按这个顺序排列
    adjacencyList.forEach(list => list.sort((a, b) => a - b));
}

// Rendering
function renderGraph() {
    nodesGroup.innerHTML = '';
    edgesGroup.innerHTML = '';
    nodeElements.clear();
    edgeElements.clear();

    // Render Edges
    edges.forEach(edge => {
        const uNode = nodes[edge.u];
        const vNode = nodes[edge.v];

        const line = createSVGElement('line', {
            x1: uNode.x, y1: uNode.y,
            x2: vNode.x, y2: vNode.y,
            class: 'edge-line',
            'data-edge-id': edge.id
        });

        edgesGroup.appendChild(line);
        edgeElements.set(edge.id, line);
        edgeElements.set(`${edge.v}-${edge.u}`, line);
    });

    // Render Nodes
    nodes.forEach(node => {
        const g = createSVGElement('g', {
            class: 'node-group',
            transform: `translate(${node.x}, ${node.y})`,
            'data-id': node.id
        });

        const circle = createSVGElement('circle', {
            r: NODE_RADIUS,
            class: 'node-circle'
        });

        const text = createSVGElement('text', {
            class: 'node-text',
            'text-anchor': 'middle',
            'dy': '.35em'
        });
        text.textContent = node.name;

        g.appendChild(circle);
        g.appendChild(text);
        nodesGroup.appendChild(g);
        nodeElements.set(node.id, g);
    });
}

function updateStats() {
    nodeCountDisplay.textContent = nodes.length;
}

// Path Display
function addToPath(nodeId, order) {
    const item = document.createElement('div');
    item.className = 'path-item';
    item.textContent = `${order}. ${nodes[nodeId].name}`;
    pathList.appendChild(item);
}

function clearPath() {
    pathList.innerHTML = '';
}

// Add order badge to node
function addOrderBadge(nodeId, order) {
    const g = nodeElements.get(nodeId);

    const badgeBg = createSVGElement('circle', {
        cx: NODE_RADIUS - 8,
        cy: -NODE_RADIUS + 8,
        r: 12,
        class: 'order-badge-bg'
    });

    const badgeText = createSVGElement('text', {
        x: NODE_RADIUS - 8,
        y: -NODE_RADIUS + 8,
        class: 'order-badge',
        'text-anchor': 'middle',
        'dy': '.35em'
    });
    badgeText.textContent = order;

    g.appendChild(badgeBg);
    g.appendChild(badgeText);
}

// Reset State
function resetState() {
    pathOrder = [];
    clearPath();

    nodeElements.forEach(el => {
        el.classList.remove('visited', 'current', 'start', 'backtrack');
        // Remove order badges
        const badges = el.querySelectorAll('.order-badge, .order-badge-bg');
        badges.forEach(badge => badge.remove());
    });

    edgeElements.forEach(el => {
        el.classList.remove('visited', 'current');
    });

    statusText.textContent = '准备就绪';
    visitedCountDisplay.textContent = '0';
}

// Backtracking Algorithm for Hamiltonian Path/Circuit
async function backtrackingAlgorithm(requireCircuit = false) {
    statusText.textContent = '回溯算法: 深度优先搜索中...';

    const startNode = 0;
    const path = [startNode];
    const visited = new Set([startNode]);

    // Mark start
    const startEl = nodeElements.get(startNode);
    startEl.classList.add('start', 'current');
    addToPath(startNode, 1);
    addOrderBadge(startNode, 1);
    visitedCountDisplay.textContent = '1';
    await pause(getDelay());

    const found = await backtrack(startNode, path, visited, requireCircuit);

    if (found) {
        statusText.textContent = requireCircuit
            ? '成功! 找到哈密顿回路,革命征程圆满闭环!'
            : '成功! 找到哈密顿通路,革命征程胜利完成!';
    } else if (requireCircuit) {
        const links = edges.map(e => [e.u, e.v]), name = v => nodes[v].name;
        const cut = HamiltonMath.cutVertices(nodes.length, links).map(name);
        const path = HamiltonMath.anyPath(nodes.length, links);
        statusText.textContent = '试完了所有走法,没有哈密顿回路。'
            + (cut.length ? `原因: ${cut.join('、')}是割点,删去后图不连通,而回路经过每个顶点只能一次。` : '')
            + (path ? `图中有哈密顿通路: ${path.map(name).join('→')}。` : '图中也没有哈密顿通路。');
    } else {
        statusText.textContent = `从${nodes[startNode].name}出发试完了所有走法,没有哈密顿通路。`;
    }

    return found;
}

async function backtrack(current, path, visited, requireCircuit) {
    // Check if we've visited all nodes
    if (path.length === nodes.length) {
        if (requireCircuit) {
            // Check if we can return to start
            const neighbors = adjacencyList.get(current);
            if (neighbors.includes(path[0])) {
                // Complete the circuit
                const edgeId = getEdgeId(current, path[0]);
                const edgeEl = edgeElements.get(edgeId);
                if (edgeEl) {
                    edgeEl.classList.add('current');
                    await pause(getDelay() / 2);
                    edgeEl.classList.remove('current');
                    edgeEl.classList.add('visited');
                }
                return true;
            }
            return false;
        } else {
            return true; // Found Hamiltonian path
        }
    }

    const neighbors = adjacencyList.get(current);

    for (const next of neighbors) {
        if (!visited.has(next)) {
            // Try this node
            const edgeId = getEdgeId(current, next);
            const edgeEl = edgeElements.get(edgeId);
            const nextEl = nodeElements.get(next);

            // Visualize edge
            if (edgeEl) {
                edgeEl.classList.add('current');
                await pause(getDelay() / 2);
            }

            // Move to next node
            nodeElements.get(current).classList.remove('current');
            visited.add(next);
            path.push(next);
            nextEl.classList.add('current');
            addToPath(next, path.length);
            addOrderBadge(next, path.length);
            visitedCountDisplay.textContent = path.length;

            if (edgeEl) {
                edgeEl.classList.remove('current');
                edgeEl.classList.add('visited');
            }

            statusText.textContent = `访问: ${nodes[next].name} (${nodes[next].desc})`;
            await pause(getDelay());

            // Recursive call
            const result = await backtrack(next, path, visited, requireCircuit);

            if (result) {
                nodeElements.get(next).classList.remove('current');
                nodeElements.get(next).classList.add('visited');
                return true;
            }

            // Backtrack
            statusText.textContent = `回溯: 从 ${nodes[next].name} 返回`;
            nextEl.classList.add('backtrack');
            await pause(getDelay() / 2);
            nextEl.classList.remove('current', 'backtrack');

            visited.delete(next);
            path.pop();
            nodeElements.get(current).classList.add('current');
            visitedCountDisplay.textContent = path.length;

            if (edgeEl) {
                edgeEl.classList.remove('visited');
            }

            // Remove last path item
            const lastItem = pathList.lastElementChild;
            if (lastItem) lastItem.remove();

            // Remove order badge
            const badges = nextEl.querySelectorAll('.order-badge, .order-badge-bg');
            badges.forEach(badge => badge.remove());

            await pause(getDelay() / 3);
        }
    }

    return false;
}

// Greedy Algorithm：每次取编号最小的未访问邻点，不回溯
async function greedyAlgorithm(requireCircuit) {
    const goal = requireCircuit ? '哈密顿回路' : '哈密顿通路';
    statusText.textContent = '贪心算法: 从上海起按顺时针顺序,取第一个未访问的邻点...';

    const startNode = 0;
    const path = [startNode];
    const visited = new Set([startNode]);
    let current = startNode;

    // Mark start
    const startEl = nodeElements.get(startNode);
    startEl.classList.add('start', 'current');
    addToPath(startNode, 1);
    addOrderBadge(startNode, 1);
    visitedCountDisplay.textContent = '1';
    await pause(getDelay());

    while (visited.size < nodes.length) {
        const neighbors = adjacencyList.get(current).filter(n => !visited.has(n));

        if (neighbors.length === 0) {
            statusText.textContent = `贪心算法停在${nodes[current].name}: 它的邻点都已访问,还有${nodes.length - visited.size}个顶点没有走到。贪心算法不回溯,所以不能由此断定没有${goal}。`;
            return false;
        }

        // Choose first unvisited neighbor (greedy)
        const next = neighbors[0];

        // Visualize edge
        const edgeId = getEdgeId(current, next);
        const edgeEl = edgeElements.get(edgeId);
        const nextEl = nodeElements.get(next);

        if (edgeEl) {
            edgeEl.classList.add('current');
            await pause(getDelay() / 2);
        }

        // Move to next node
        nodeElements.get(current).classList.remove('current');
        nodeElements.get(current).classList.add('visited');
        visited.add(next);
        path.push(next);
        nextEl.classList.add('current');
        addToPath(next, path.length);
        addOrderBadge(next, path.length);
        visitedCountDisplay.textContent = path.length;

        if (edgeEl) {
            edgeEl.classList.remove('current');
            edgeEl.classList.add('visited');
        }

        statusText.textContent = `贪心选择: ${nodes[next].name} (${nodes[next].desc})`;
        await pause(getDelay());

        current = next;
    }

    nodeElements.get(current).classList.remove('current');
    nodeElements.get(current).classList.add('visited');

    if (requireCircuit && !adjacencyList.get(current).includes(startNode)) {
        statusText.textContent = `贪心算法走遍了所有顶点,但${nodes[current].name}与${nodes[startNode].name}不相邻,回不到起点。贪心算法不回溯,所以不能由此断定没有哈密顿回路。`;
        return false;
    }
    if (requireCircuit) edgeElements.get(getEdgeId(current, startNode)).classList.add('visited');
    statusText.textContent = `贪心算法成功! 找到一条${goal}!`;
    return true;
}

function getEdgeId(u, v) {
    return `${Math.min(u, v)}-${Math.max(u, v)}`;
}

// Main Algorithm Runner
async function runHamiltonianAlgorithm() {
    if (isRunning) return;

    const mine = ++run;
    isRunning = true;
    startBtn.disabled = true;
    generateBtn.disabled = true;

    resetState();

    const algorithm = algorithmSelect.value;
    // 非哈密顿图也按回路搜索，才能看到它没有哈密顿回路
    const requireCircuit = currentGraphType !== 'hamiltonian-path';

    try {
        if (algorithm === 'backtracking') await backtrackingAlgorithm(requireCircuit);
        else await greedyAlgorithm(requireCircuit);
    } catch (error) {
        if (error !== STOPPED) throw error;
    } finally {
        if (mine === run) stopRun();
    }
}

function stopRun() {
    run++;
    isRunning = false;
    startBtn.disabled = false;
    generateBtn.disabled = false;
}

// Event Listeners
document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        stopRun();
        document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        currentGraphType = btn.getAttribute('data-type');
        updateConceptInfo(currentGraphType);
        generateGraphByType(currentGraphType);
    });
});

generateBtn.addEventListener('click', () => {
    if (!isRunning) {
        generateGraphByType(currentGraphType, true);
    }
});

startBtn.addEventListener('click', runHamiltonianAlgorithm);

resetBtn.addEventListener('click', () => {
    stopRun();
    resetState();
});

// Init
window.addEventListener('load', () => {
    updateConceptInfo(currentGraphType);
    generateGraphByType(currentGraphType);
});
