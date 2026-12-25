// ============================================
// 全局状态管理
// ============================================
let currentType = 'finite';
let currentCaseIndex = 0;

// ============================================
// 系统类型定义
// ============================================
const TYPE_DEFINITIONS = {
    'finite': {
        title: '有限代数系统 (Finite Algebraic System)',
        content: '载体集合元素个数有限的代数系统。系统规模可控，运算表可完整列举。',
        formula: '<A, ∘>, 其中 |A| = n (n为有限数)',
        characteristics: '可枚举性、完备性、确定性',
        examples: '模运算、有限群、离散决策系统'
    },
    'infinite': {
        title: '无限代数系统 (Infinite Algebraic System)',
        content: '载体集合元素个数无限的代数系统。系统规模无界，需要用规则定义运算。',
        formula: '<A, ∘>, 其中 |A| = ∞',
        characteristics: '无穷性、规则性、抽象性',
        examples: '整数加法、实数乘法、全体字符串的连接'
    },
    'set': {
        title: '集合代数系统 (Set Algebraic System)',
        content: '以集合及其运算为基础的代数系统。研究集合间的并、交、补等运算。',
        formula: '⟨P(U), ∪, ∩, ∼, ∅, U⟩，U 为全集',
        characteristics: '包含关系、布尔性、对偶性',
        examples: '幂集、集合运算、分类管理'
    },
    'boolean': {
        title: '命题代数系统 (Boolean Algebraic System)',
        content: '以命题及其逻辑运算为基础的代数系统。研究命题间的与、或、非等逻辑关系。',
        formula: '⟨{0, 1}, ∧, ∨, ¬, 0, 1⟩',
        characteristics: '二值性、逻辑性、对偶性',
        examples: '逻辑电路、决策规则、真假判断'
    }
};

// ============================================
// 案例数据
// ============================================
const CASES = [
    {
        type: 'finite',
        name: '五级岗位体系 - 有限系统',
        set: ['科员', '副科', '正科', '副处', '正处'],
        operation: '取较高的一级',
        cardinality: 5,
        description: '两个级别取较高的一级',
        philosophy: '五个级别组成有限集合。任取两个级别，取较高的一级，结果仍在这五级里，运算封闭，所以它是有限代数系统，运算表只有二十五格，可以逐格检查。注意“晋升一级”不是这个集合上的运算：最高一级再往上就没有结果了。级别有限、标准明确，选拔才有章可循。',
        structure: {
            elements: ['科员', '副科', '正科', '副处', '正处'],
            operation: '取较高的一级',
            properties: ['封闭性', '可枚举', '可逐格检查']
        }
    },
    {
        type: 'finite',
        name: '十四个五年计划 - 有限系统',
        set: ['一五', '二五', '三五', '四五', '五五', '...', '十四五'],
        operation: '取较后的一个',
        cardinality: 14,
        description: '两个计划取较后的一个',
        philosophy: '从“一五”到“十四五”共十四个元素，是有限集合。任取两个计划，取较后的一个，结果仍在其中，运算封闭，所以它是有限代数系统。基础集合写到哪里，系统就有多大：以后再加一个五年计划，得到的是另一个集合，也是另一个代数系统。一张蓝图绘到底，每个阶段又有自己的目标，正要靠这样清楚的次序。',
        structure: {
            elements: ['一五', '二五', '三五', '...', '十四五'],
            operation: '取较后的一个',
            properties: ['封闭性', '可枚举', '有次序']
        }
    },
    {
        type: 'infinite',
        name: '服务人次的累计 - 无限系统',
        set: ['自然数集 N'],
        operation: '相加',
        cardinality: Infinity,
        description: '计数用的自然数集是无限的',
        philosophy: '十四亿是一个有限数，某一时刻的服务对象再多也是有限集合。无限的是用来计数的自然数集 N：把各处的服务人次相加，结果仍是自然数，运算封闭；无论已经累计到多少，再服务一次就是加一，没有最大的数。所以〈N, +〉是无限代数系统。有限还是无限，看基础集合有多少个元素，不看数目大不大。为人民服务没有终点，正可以用这个没有最大元素的集合来记。',
        structure: {
            elements: ['0', '1', '2', '...', 'n', '...'],
            operation: '相加',
            properties: ['封闭性', '结合律', '没有最大元素']
        }
    },
    {
        type: 'infinite',
        name: '发展阶段的编号 - 无限系统',
        set: ['正整数集'],
        operation: '取较后的阶段',
        cardinality: Infinity,
        description: '阶段依次编号，没有最后一个',
        philosophy: '把发展阶段依次编号为 1、2、3、…，没有最后一个，基础集合是无限的。两个阶段取较后的一个，结果仍在其中，运算封闭，所以它是无限代数系统。无限集合不能逐格列出运算表，只能用规则说明运算，用一般的道理证明性质。发展没有终点，走到哪一步都还有下一步。',
        structure: {
            elements: ['1', '2', '3', '...', 'n', '...'],
            operation: '取较后的阶段',
            properties: ['封闭性', '用规则定义', '没有最后一个']
        }
    },
    {
        type: 'set',
        name: '统一战线 - 集合系统',
        set: 'P(U)',
        universe: ['工人', '农民', '知识分子', '民营企业家'],
        operations: ['∪', '∩', '∼', '∅', 'U'],
        description: '各界人士的全部组合，对并、交、补封闭',
        philosophy: '把要联系的各界看成全集 U，每一种组合是 U 的一个子集。并是把两方面的人合到一起，交是两方面共有的部分，补是还没有联系到的部分。三种运算的结果仍是 U 的子集，所以封闭；∅ 是并的单位元，U 是交的单位元。求同存异，就是在共有的部分上谈合作，同时看到补集里还有谁没有团结进来。'
    },
    {
        type: 'set',
        name: '精准帮扶分类 - 集合系统',
        set: 'P(U)',
        universe: ['户1', '户2', '户3', '户4', '户5'],
        operations: ['∪', '∩', '∼', '∅', 'U'],
        description: '按致困原因写出各户的集合',
        philosophy: '把因病、因学、因灾有困难的农户各写成一个子集。一户可能同时有几种原因，所以这些子集可以相交，不一定是划分。它们的并是需要帮扶的全部农户，补是暂时不需要的。“精准”先要把每个集合查清楚，一户不漏，一户不错。'
    },
    {
        type: 'boolean',
        name: '四项都要做到 - 命题系统',
        set: '{0, 1}',
        operations: ['∧', '∨', '¬', '0', '1'],
        description: 'P₁∧P₂∧P₃∧P₄：有一项为假，结果就是假',
        philosophy: '基础集合只有 0（假）和 1（真）两个元素。“坚持党的领导”“执行决议”“严守纪律”“履行义务”是取真或假的命题变元 P₁ 到 P₄，不是集合的元素。四项都要做到，写成合取 P₁∧P₂∧P₃∧P₄：只要一项为 0，结果就是 0。德摩根律 ¬(P₁∧P₂)=¬P₁∨¬P₂ 说的是：不是两项都做到，就是至少有一项没做到。'
    },
    {
        type: 'boolean',
        name: '依法办事的判断 - 命题系统',
        set: '{0, 1}',
        operations: ['∧', '∨', '¬', '0', '1'],
        description: 'P∧Q：有法律依据，并且程序合规',
        philosophy: '用 P 表示“有法律依据”，Q 表示“程序合规”，它们的值只能是 0 或 1。依法办事要求 P∧Q=1：依据充分而程序不合规，结论仍是 0。运算只有有限种情形，列出四行真值表就能全部核对。把标准写清楚，同样的情形才会得到同样的判断。'
    }
];

// ============================================
// 系统展示
// ============================================
function displaySystem(caseData) {
    const diagram = document.getElementById('systemDiagram');
    const def = TYPE_DEFINITIONS[caseData.type];

    let cardinalityText = '';
    if (caseData.cardinality === Infinity) {
        cardinalityText = '∞ (无限)';
    } else if (typeof caseData.cardinality === 'number') {
        cardinalityText = caseData.cardinality;
    } else if (caseData.type === 'set') {
        cardinalityText = `2^${caseData.universe.length} = ${2 ** caseData.universe.length}`;
    } else {
        cardinalityText = 2;
    }

    diagram.innerHTML = `
        <h3>${caseData.name}</h3>
        <div class="system-box">
            <div class="system-formula">&lt;${typeof caseData.set === 'string' ? caseData.set : caseData.set.slice(0, 3).join(', ') + '...'}, ${caseData.operation || caseData.operations.join(', ')}&gt;</div>
            <div class="system-description">${caseData.description}${caseData.universe ? `。U = {${caseData.universe.join('，')}}` : ''}</div>
            <div class="cardinality-display">
                <div class="label">系统规模 (基数)</div>
                <div class="value">${cardinalityText}</div>
            </div>
        </div>
    `;
}

// ============================================
// 系统对比
// ============================================
function compareSystemTypes() {
    const content = document.getElementById('comparisonContent');

    const comparisonData = [
        { feature: '载体规模', finite: '有限', infinite: '无限', set: '幂集', boolean: '两个元素' },
        { feature: '元素能否列完', finite: '能逐一列完', infinite: '不能逐一列完', set: 'U 有限时能列完', boolean: '能逐一列完' },
        { feature: '运算表', finite: '可以逐格列出', infinite: '用规则说明', set: 'U 有限时可以列出', boolean: '就是真值表' },
        { feature: '应用场景', finite: '离散管理', infinite: '没有最后一个的过程', set: '分类统计', boolean: '逻辑判断' },
        { feature: '典型例子', finite: '五级岗位', infinite: '⟨N, +⟩', set: '⟨P(U), ∪, ∩, ∼⟩', boolean: '⟨{0,1}, ∧, ∨, ¬⟩' }
    ];

    let html = '<table class="comparison-table">';
    html += '<tr><th>特征</th><th>有限系统</th><th>无限系统</th><th>集合系统</th><th>命题系统</th></tr>';

    comparisonData.forEach(row => {
        html += `<tr>
            <td><strong>${row.feature}</strong></td>
            <td${currentType === 'finite' ? ' class="highlight"' : ''}>${row.finite}</td>
            <td${currentType === 'infinite' ? ' class="highlight"' : ''}>${row.infinite}</td>
            <td${currentType === 'set' ? ' class="highlight"' : ''}>${row.set}</td>
            <td${currentType === 'boolean' ? ' class="highlight"' : ''}>${row.boolean}</td>
        </tr>`;
    });

    html += '</table>';
    content.innerHTML = html;
}

// ============================================
// 更新定义面板
// ============================================
function updateDefinitionPanel(type) {
    const def = TYPE_DEFINITIONS[type];
    const panel = document.getElementById('definitionPanel');

    panel.innerHTML = `
        <h3>${def.title}</h3>
        <p>${def.content}</p>
        <div class="formula-box">${def.formula}</div>
        <p style="font-size: 0.85rem; line-height: 1.5;">
            <strong style="color: #7a4a00;">关键特征:</strong> ${def.characteristics}
        </p>
        <p style="font-size: 0.8rem; color: var(--text-secondary);">
            <strong>数学例子:</strong> ${def.examples}
        </p>
    `;
}

// ============================================
// 更新案例列表
// ============================================
function updateExamplesList(type) {
    const examples = CASES.filter(c => c.type === type);
    const list = document.getElementById('examplesList');

    list.innerHTML = examples.map((ex, index) => {
        const globalIndex = CASES.indexOf(ex);
        return `
            <div class="example-card" onclick="loadCase(${globalIndex})">
                <div class="title">${ex.name}</div>
                <div class="desc">${ex.description}</div>
            </div>
        `;
    }).join('');
}

// ============================================
// 加载案例
// ============================================
function loadCase(index) {
    currentCaseIndex = index;
    const caseData = CASES[index];
    currentType = caseData.type;

    // 更新类型按钮
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === currentType);
    });

    // 更新案例选择器
    const selector = document.getElementById('caseSelector');
    selector.innerHTML = CASES.map((c, i) =>
        `<option value="${i}" ${i === index ? 'selected' : ''}>${c.name}</option>`
    ).join('');

    // 更新各个面板
    updateDefinitionPanel(currentType);
    updateExamplesList(currentType);
    displaySystem(caseData);

    // 更新价值内涵
    document.getElementById('philosophyPanel').innerHTML =
        `<p style="font-size: 0.85rem; line-height: 1.6;">${caseData.philosophy}</p>`;

    // 清空对比区
    document.getElementById('comparisonContent').innerHTML =
        '<p style="color: var(--text-secondary); font-size: 0.85rem;">点击"系统对比"查看</p>';
}

// ============================================
// 初始化
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // 类型切换
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            currentType = type;

            updateDefinitionPanel(type);
            updateExamplesList(type);

            const firstCase = CASES.findIndex(c => c.type === type);
            if (firstCase !== -1) {
                loadCase(firstCase);
            }
        });
    });

    // 案例选择
    document.getElementById('caseSelector').addEventListener('change', (e) => {
        loadCase(parseInt(e.target.value));
    });

    // 展示按钮
    document.getElementById('showBtn').addEventListener('click', () => {
        const caseData = CASES[currentCaseIndex];
        displaySystem(caseData);
    });

    // 对比按钮
    document.getElementById('compareBtn').addEventListener('click', () => {
        compareSystemTypes();
    });

    // 初始加载
    loadCase(0);
});
