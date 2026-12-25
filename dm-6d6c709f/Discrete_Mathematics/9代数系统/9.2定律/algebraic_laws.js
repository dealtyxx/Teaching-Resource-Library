// ============================================
// 全局状态管理
// ============================================
let currentLaw = 'associative';
let currentCaseIndex = 0;
let animationSpeed = 1000;
let isAnimating = false;
let animationRun = 0;   // 换案例、重置时加 1，正在进行的演示随即停下

function stopAnimation() {
    animationRun += 1;
    isAnimating = false;
    ['verifyBtn', 'nextStepBtn'].forEach(id => { const button = document.getElementById(id); if (button) button.disabled = false; });
}
let currentManualStep = -1;
let currentSequence = [];

// ============================================
// 定律定义数据
// ============================================
const LAW_DEFINITIONS = {
    'associative': {
        title: '结合律 (Associative Law)',
        content: '结合律描述了运算的分组方式不影响结果。无论先计算哪两个，最终结果相同。',
        formula: '(a ∘ b) ∘ c = a ∘ (b ∘ c)',
        meaning: '体现了"整体观念"——部分如何组合不改变整体效果',
        example: '(1+2)+3 = 1+(2+3) = 6'
    },
    'commutative': {
        title: '交换律 (Commutative Law)',
        content: '交换律描述了运算对象的顺序不影响结果。先后顺序可以互换。',
        formula: 'a ∘ b = b ∘ a',
        meaning: '体现了"平等性"——双方地位对等，不分先后',
        example: '2 + 3 = 3 + 2 = 5'
    },
    'distributive': {
        title: '分配律 (Distributive Law)',
        content: '分配律描述了一个运算对另一个运算的分配性质，体现运算间的相互作用。',
        formula: 'a ∘ (b * c) = (a ∘ b) * (a ∘ c)',
        meaning: '体现了"系统性"——整体作用可分解为对各部分的作用',
        example: '2 × (3 + 4) = 2×3 + 2×4 = 14'
    },
    'absorption': {
        title: '吸收律 (Absorption Law)',
        content: '吸收律描述了某些运算中，一个元素可以"吸收"另一个元素的性质。',
        formula: 'a ∘ (a * b) = a',
        meaning: '体现了"主导性"——核心要素吸收次要因素',
        example: 'a ∨ (a ∧ b) = a (逻辑或吸收与)'
    },
    'idempotent': {
        title: '幂等律 (Idempotent Law)',
        content: '幂等律描述了元素与自身运算的结果仍为自身，体现稳定性。',
        formula: 'a ∘ a = a',
        meaning: '体现了"稳定性"——重复操作不改变状态',
        example: 'a ∨ a = a（同一项勾选两次，结果不变）'
    },
    'cancellation': {
        title: '消去律 (Cancellation Law)',
        content: '消去律描述了在等式两边同时作用某个元素时，可以消去该元素。',
        formula: '若 a ∘ b = a ∘ c, 则 b = c',
        meaning: '同一个因子、结果相同，另一个元素就相同',
        example: '若 2+x = 2+3，则 x = 3。模 6 乘法不满足：2×1 与 2×4 同余，而 1≠4'
    }
};

// ============================================
// 案例数据
// ============================================
const CASES = [
    {
        law: 'associative',
        name: '三级联动决策 - 结合律',
        elements: { a: '中央政策', b: '省级细则', c: '市级实施' },
        operation: (x, y) => `${x}+${y}`,
        description: '政策传导的层级组合',
        philosophy: '先把中央政策和省级细则合起来，再加上市级实施；或者先把省级细则和市级实施合起来，再对照中央政策。次序不变，得到的整套安排就相同。这好比结合律：换的是括号，不是先后。各级怎样衔接要靠制度，算式只说明“分段整理，结果一致”。',
        verification: {
            left: '(中央政策+省级细则)+市级实施',
            right: '中央政策+(省级细则+市级实施)',
            leftSteps: [
                { expr: '中央政策+省级细则', desc: '形成省级工作方案' },
                { expr: '(中央政策+省级细则)+市级实施', desc: '形成完整执行体系' }
            ],
            rightSteps: [
                { expr: '省级细则+市级实施', desc: '形成地方执行方案' },
                { expr: '中央政策+(省级细则+市级实施)', desc: '形成完整执行体系' }
            ]
        }
    },
    {
        law: 'associative',
        name: '产业链整合 - 结合律',
        elements: { a: '上游供应', b: '中游制造', c: '下游销售' },
        operation: (x, y) => `${x}→${y}`,
        description: '产业链环节的整合顺序',
        philosophy: '上游、中游、下游依次衔接，先连哪两段，都得到同一条链。次序不能换：把下游放到上游前面就不成链了。所以它像结合律，不像交换律。',
        verification: {
            left: '(上游供应→中游制造)→下游销售',
            right: '上游供应→(中游制造→下游销售)',
            leftSteps: [
                { expr: '上游供应→中游制造', desc: '形成生产体系' },
                { expr: '(上游供应→中游制造)→下游销售', desc: '形成完整产业链' }
            ],
            rightSteps: [
                { expr: '中游制造→下游销售', desc: '形成销售体系' },
                { expr: '上游供应→(中游制造→下游销售)', desc: '形成完整产业链' }
            ]
        }
    },
    {
        law: 'commutative',
        name: '平等协商 - 交换律',
        elements: { a: '甲方提案', b: '乙方提案' },
        operation: (x, y) => `综合(${x},${y})`,
        description: '双方意见的平等对待',
        philosophy: '把双方的提案放在一起讨论，先念谁的都不影响最后放进方案的内容，好比 a∘b=b∘a。平等协商要靠程序来保证：先发言的一方不应占便宜。',
        verification: {
            left: '综合(甲方提案,乙方提案)',
            right: '综合(乙方提案,甲方提案)',
            leftSteps: [
                { expr: '甲方提案', desc: '甲方先发言' },
                { expr: '综合(甲方提案,乙方提案)', desc: '形成综合方案' }
            ],
            rightSteps: [
                { expr: '乙方提案', desc: '乙方先发言' },
                { expr: '综合(乙方提案,甲方提案)', desc: '形成综合方案' }
            ]
        }
    },
    {
        law: 'commutative',
        name: '东西部协作 - 交换律',
        elements: { a: '东部资金', b: '西部资源' },
        operation: (x, y) => `交换(${x},${y})`,
        description: '区域协作的互惠性',
        philosophy: '把两方各出的东西合成一个项目，先写哪一方都一样。东部出资金，西部出资源，两方是平等的合作者。这里只看“合在一起”的结果，不是说买和卖可以颠倒。',
        verification: {
            left: '交换(东部资金,西部资源)',
            right: '交换(西部资源,东部资金)',
            leftSteps: [
                { expr: '东部资金', desc: '东部提供资金' },
                { expr: '交换(东部资金,西部资源)', desc: '完成协作交换' }
            ],
            rightSteps: [
                { expr: '西部资源', desc: '西部提供资源' },
                { expr: '交换(西部资源,东部资金)', desc: '完成协作交换' }
            ]
        }
    },
    {
        law: 'distributive',
        name: '政策惠及群体 - 分配律',
        elements: { a: '优惠政策', b: '农民', c: '工人' },
        operation1: '×',
        operation2: '+',
        description: '政策对不同群体的作用',
        philosophy: '一项政策同时用于农民和工人，等于分别用于两个群体再合起来，好比 a×(b+c)=a×b+a×c。所以总的安排可以拆到各个群体去落实和核对。每个群体需要多少，仍要分别调查，算式不能代替。',
        verification: {
            left: '优惠政策×(农民+工人)',
            right: '(优惠政策×农民)+(优惠政策×工人)',
            leftSteps: [
                { expr: '农民+工人', desc: '确定惠及群体' },
                { expr: '优惠政策×(农民+工人)', desc: '政策整体作用' }
            ],
            rightSteps: [
                { expr: '优惠政策×农民', desc: '政策惠及农民' },
                { expr: '优惠政策×工人', desc: '政策惠及工人' },
                { expr: '(优惠政策×农民)+(优惠政策×工人)', desc: '效果汇总' }
            ]
        }
    },
    {
        law: 'distributive',
        name: '补助总账 - 分配律',
        elements: { a: '每人补助额', b: '城市人数', c: '农村人数' },
        operation1: '×',
        operation2: '+',
        description: '合起来算与分开算，总数相同',
        philosophy: '每人补助 a 元，城市 b 人、农村 c 人。合起来算是 a×(b+c)，分开算是 a×b+a×c，总数相同。分配律说的是两种算法结果一样，所以总账可以分到各处去核对。它并不说明怎样分才公平：给谁多少是价值判断，要另外定标准，例如按需要、按人数，或者向薄弱地区倾斜。先把账算对，再按标准把资源用到最需要的地方。',
        verification: {
            left: '每人补助额×(城市人数+农村人数)',
            right: '(每人补助额×城市人数)+(每人补助额×农村人数)',
            leftSteps: [
                { expr: '城市人数+农村人数', desc: '先算总人数' },
                { expr: '每人补助额×(城市人数+农村人数)', desc: '再算补助总额' }
            ],
            rightSteps: [
                { expr: '每人补助额×城市人数', desc: '城市的补助' },
                { expr: '每人补助额×农村人数', desc: '农村的补助' },
                { expr: '(每人补助额×城市人数)+(每人补助额×农村人数)', desc: '两笔相加，总额相同' }
            ]
        }
    },
    {
        law: 'absorption',
        name: '核心价值观主导 - 吸收律',
        elements: { a: '社会主义核心价值观', b: '其他文化' },
        operation1: '∪',
        operation2: '∩',
        description: '核心价值的主导作用',
        philosophy: '设 A 是社会主义核心价值观的内容，B 是另一种文化的内容。A∩B 是两者共有的部分，本来就在 A 里，再并回 A，结果还是 A，这就是吸收律。它说的是集合的关系：共有的部分不会使 A 变大。学习原来没有的东西，得到的是 A∪B，那不是吸收律。',
        verification: {
            left: '社会主义核心价值观∪(社会主义核心价值观∩其他文化)',
            right: '社会主义核心价值观',
            leftSteps: [
                { expr: '社会主义核心价值观∩其他文化', desc: '寻找文化共同点' },
                { expr: '社会主义核心价值观∪(社会主义核心价值观∩其他文化)', desc: '包容共同文化' }
            ],
            rightSteps: [
                { expr: '社会主义核心价值观', desc: '核心价值主导地位不变' }
            ]
        }
    },
    {
        law: 'absorption',
        name: '已采纳的意见 - 吸收律',
        elements: { a: '方案内容', b: '群众意见' },
        operation1: '∪',
        operation2: '∩',
        description: '已写进方案的意见再并入，方案不变',
        philosophy: '设 A 是已经写进方案的内容，B 是收集到的群众意见。A∩B 是已经写进方案的意见，把它再并入 A，方案不变，这就是吸收律。要让方案变好，应当看 B 中还没有写进去的部分 B−A。走群众路线，就是不断去找这一部分。',
        verification: {
            left: '方案内容∪(方案内容∩群众意见)',
            right: '方案内容',
            leftSteps: [
                { expr: '方案内容∩群众意见', desc: '找出已经采纳的意见' },
                { expr: '方案内容∪(方案内容∩群众意见)', desc: '再并入方案' }
            ],
            rightSteps: [
                { expr: '方案内容', desc: '方案没有改变' }
            ]
        }
    },
    {
        law: 'idempotent',
        name: '制度自信 - 幂等律',
        elements: { a: '中国特色社会主义制度' },
        operation: '∪',
        description: '制度的稳定性与自信',
        philosophy: '同一个集合与自己求并，结果不变：A∪A=A，这就是幂等律。重复写一遍，不会多出新内容。制度自信来自实践的检验，不是来自重复；算式只说明“重复合并不改变结果”。',
        verification: {
            left: '中国特色社会主义制度∪中国特色社会主义制度',
            right: '中国特色社会主义制度',
            leftSteps: [
                { expr: '中国特色社会主义制度', desc: '制度第一次实践' },
                { expr: '中国特色社会主义制度∪中国特色社会主义制度', desc: '制度重复实践' }
            ],
            rightSteps: [
                { expr: '中国特色社会主义制度', desc: '制度本质不变' }
            ]
        }
    },
    {
        law: 'idempotent',
        name: '真理的反复实践 - 幂等律',
        elements: { a: '实事求是' },
        operation: '∩',
        description: '真理经得起反复检验',
        philosophy: '同一组要求与自己求交，结果不变：A∩A=A。反复提出同一条要求，要求本身没有变。“实践是检验真理的唯一标准”，检验靠的是一次次新的事实，这一点不在算式里。',
        verification: {
            left: '实事求是∩实事求是',
            right: '实事求是',
            leftSteps: [
                { expr: '实事求是', desc: '坚持实事求是' },
                { expr: '实事求是∩实事求是', desc: '反复坚持实事求是' }
            ],
            rightSteps: [
                { expr: '实事求是', desc: '真理本质不变' }
            ]
        }
    },
    {
        law: 'cancellation',
        name: '公平竞争 - 消去律',
        elements: { a: '起跑线', b: '选手A', c: '选手B' },
        operation: '+',
        description: '消除外部条件后的公平比较',
        philosophy: '两个人起点相同，总成绩也相同，去掉相同的起点，两人自己的成绩就相同，好比由 a+b=a+c 得 b=c。比较之前先看清哪些条件是相同的，比较才公平。',
        verification: {
            left: '起跑线+选手A',
            right: '起跑线+选手B',
            assumption: '假设两式相等',
            conclusion: '选手A = 选手B (实力相当)',
            leftSteps: [
                { expr: '起跑线+选手A', desc: '选手A的总成绩' }
            ],
            rightSteps: [
                { expr: '起跑线+选手B', desc: '选手B的总成绩' }
            ],
            cancelSteps: [
                { expr: '起跑线+选手A = 起跑线+选手B', desc: '成绩相等' },
                { expr: '消去"起跑线"', desc: '消除外部条件' },
                { expr: '选手A = 选手B', desc: '内在实力相同' }
            ]
        }
    },
    {
        law: 'cancellation',
        name: '账目核对 - 消去律',
        elements: { a: '共同支出 1200 元', b: '甲账其余', c: '乙账其余' },
        operation: '+',
        description: '合计相同，去掉相同的一笔，其余也相同',
        philosophy: '两本账都有同一笔共同支出。合计相同，去掉这一笔，其余部分也一定相同。反过来，其余部分不同，合计就不可能相同，必有一处要查清楚。廉洁要靠制度，也要靠这样一笔一笔对得上的账。',
        verification: {
            left: '1200+甲账其余',
            right: '1200+乙账其余',
            assumption: '两本账的合计都是 1550 元',
            conclusion: '甲账其余 = 乙账其余 = 350 元',
            leftSteps: [
                { expr: '1200+甲账其余 = 1550', desc: '甲账的合计' }
            ],
            rightSteps: [
                { expr: '1200+乙账其余 = 1550', desc: '乙账的合计' }
            ],
            cancelSteps: [
                { expr: '1200+甲账其余 = 1200+乙账其余', desc: '两个合计相等' },
                { expr: '两边同时消去 1200', desc: '去掉共同支出' },
                { expr: '甲账其余 = 乙账其余 = 350', desc: '其余部分也相等' }
            ]
        }
    }
];

// ============================================
// 计算检验：类比不能证明定律，真正的检验是在一个有限系统中逐组计算
// ============================================
const Z6 = [0, 1, 2, 3, 4, 5];
const LAW_CHECKS = {
    associative: { where: '⟨Z₆, +₆⟩', arity: 3, holds: (a, b, c) => ((a + b) % 6 + c) % 6 === (a + (b + c) % 6) % 6, beyond: '减法不满足：(8−3)−2=3，而 8−(3−2)=7。' },
    commutative: { where: '⟨Z₆, +₆⟩', arity: 2, holds: (a, b) => (a + b) % 6 === (b + a) % 6, beyond: '减法不满足：2−3≠3−2。' },
    distributive: { where: 'Z₆ 的乘法对加法', arity: 3, holds: (a, b, c) => a * ((b + c) % 6) % 6 === (a * b % 6 + a * c % 6) % 6, beyond: '反过来，加法对乘法不满足：1+(2×3)=7，而 (1+2)×(1+3)=12。' },
    absorption: { where: '{0,1,…,5} 上取较大与取较小', arity: 2, holds: (a, b) => Math.max(a, Math.min(a, b)) === a && Math.min(a, Math.max(a, b)) === a, beyond: '加法和乘法不满足：1+(1×2)=3≠1。' },
    idempotent: { where: '{0,1,…,5} 上取较大的数', arity: 1, holds: a => Math.max(a, a) === a, beyond: '加法不满足：1+1=2≠1。' },
    cancellation: { where: '⟨Z₆, +₆⟩', arity: 3, holds: (a, b, c) => (a + b) % 6 !== (a + c) % 6 || b === c, beyond: '⟨Z₆, ×₆⟩ 不满足：2×1 与 2×4 都得 2，而 1≠4。' }
};
/** 逐组计算，返回一句说明。 */
function checkLaw(law) {
    const { where, arity, holds, beyond } = LAW_CHECKS[law];
    let groups = [[]];
    for (let i = 0; i < arity; i++) groups = groups.flatMap(g => Z6.map(x => [...g, x]));
    const failed = groups.filter(g => !holds(...g));
    return failed.length ? `在${where}中，${failed[0].join('、')} 使两边不同，定律不成立。` : `上面是类比，不能证明定律。真正的检验要计算：${where}中全部 ${groups.length} 组元素都使等式成立。${beyond}`;
}

// ============================================
// 验证动画
// ============================================
function buildVerificationSequence(caseData) {
    const verification = caseData.verification;
    const sequence = [];
    verification.leftSteps.forEach(step => {
        sequence.push({ side: 'left', expr: step.expr, desc: `左侧: ${step.desc}` });
    });
    verification.rightSteps.forEach(step => {
        sequence.push({ side: 'right', expr: step.expr, desc: `右侧: ${step.desc}` });
    });
    (verification.cancelSteps || []).forEach(step => {
        sequence.push({ side: 'cancel', expr: step.expr, desc: step.desc });
    });
    sequence.push({
        side: 'done',
        expr: '计算检验',
        desc: (verification.conclusion ? verification.conclusion + '。' : '') + checkLaw(caseData.law)
    });
    return sequence;
}

function prepareVerification(caseData) {
    const stepsList = document.getElementById('stepsList');
    const comparisonDisplay = document.getElementById('comparisonDisplay');
    const equalsSign = document.getElementById('equalsSign');
    const verification = caseData.verification;

    currentSequence = buildVerificationSequence(caseData);
    currentManualStep = -1;

    stepsList.innerHTML = currentSequence.map((step, index) => `
        <div class="step-item" data-step="${index}" style="cursor:pointer;">
            <div class="step-expression">${step.expr}</div>
            <div class="step-description">${step.desc}</div>
        </div>
    `).join('');
    comparisonDisplay.style.display = 'grid';
    equalsSign.textContent = '=';
    equalsSign.classList.remove('not-equal');

    document.getElementById('leftValue').textContent = '-';
    document.getElementById('rightValue').textContent = '-';
    document.getElementById('lawFormulaDisplay').className = 'law-formula-display';
    document.getElementById('lawFormulaDisplay').innerHTML = `
        <h3>${caseData.name}</h3>
        <div class="formula-box">
            <div class="formula" data-side="left">${verification.left}</div>
            <div class="formula" style="color: #7a4a00; margin: 0.5rem 0;">=</div>
            <div class="formula" data-side="right">${verification.right}</div>
        </div>
    `;
}

function renderVerificationStep(index) {
    if (!currentSequence.length) return;
    currentManualStep = Math.max(0, Math.min(index, currentSequence.length - 1));
    const step = currentSequence[currentManualStep];
    const leftValue = document.getElementById('leftValue');
    const rightValue = document.getElementById('rightValue');
    const equalsSign = document.getElementById('equalsSign');
    const formulaBox = document.getElementById('lawFormulaDisplay');
    const verification = CASES[currentCaseIndex].verification;

    document.querySelectorAll('#stepsList .step-item').forEach((item, idx) => {
        item.classList.toggle('active', idx === currentManualStep);
        item.classList.toggle('success', idx < currentManualStep || (idx === currentManualStep && step.side === 'done'));
    });

    formulaBox.classList.remove('left-hot', 'right-hot', 'compare-hot');
    if (step.side === 'left') {
        formulaBox.classList.add('left-hot');
        leftValue.textContent = step.expr.substring(0, 20) + (step.expr.length > 20 ? '...' : '');
    } else if (step.side === 'right') {
        formulaBox.classList.add('right-hot');
        rightValue.textContent = step.expr.substring(0, 20) + (step.expr.length > 20 ? '...' : '');
    } else {
        formulaBox.classList.add('compare-hot');
    }

    if (step.side === 'done') {
        leftValue.textContent = verification.left.substring(0, 20) + (verification.left.length > 20 ? '...' : '');
        rightValue.textContent = verification.right.substring(0, 20) + (verification.right.length > 20 ? '...' : '');
    }

    if (verification.conclusion && verification.conclusion.includes('≠')) {
        equalsSign.textContent = '≠';
        equalsSign.classList.add('not-equal');
    } else {
        equalsSign.textContent = '=';
        equalsSign.classList.remove('not-equal');
    }
}

function advanceManualStep() {
    if (isAnimating) return;
    const caseData = CASES[currentCaseIndex];
    if (!currentSequence.length) {
        prepareVerification(caseData);
    }
    renderVerificationStep(Math.min(currentManualStep + 1, currentSequence.length - 1));
}

function resetVerificationView() {
    currentManualStep = -1;
    currentSequence = [];
    document.getElementById('lawFormulaDisplay').className = 'law-formula-display';
    document.getElementById('lawFormulaDisplay').innerHTML = '<h3>点击"下一步"或"验证定律"开始</h3>';
    document.getElementById('comparisonDisplay').style.display = 'none';
    document.getElementById('stepsList').innerHTML = '<p style="color: var(--text-secondary); font-size: 0.85rem;">点击"下一步"单步观察，或点击"验证定律"自动演示。</p>';
}

async function verifyLaw(caseData) {
    const run = animationRun;
    prepareVerification(caseData);

    for (let i = 0; i < currentSequence.length; i++) {
        renderVerificationStep(i);
        await sleep(animationSpeed);
        if (run !== animationRun) return;
    }
}

// ============================================
// 辅助函数
// ============================================
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function updateDefinitionPanel(law) {
    const def = LAW_DEFINITIONS[law];
    const panel = document.getElementById('definitionPanel');

    panel.innerHTML = `
        <h3>${def.title}</h3>
        <p>${def.content}</p>
        <div class="law-formula">${def.formula}</div>
        <p style="font-size: 0.85rem; line-height: 1.5;">
            <strong style="color: #7a4a00;">意义:</strong> ${def.meaning}
        </p>
        <p style="font-size: 0.8rem; color: var(--text-secondary);">
            <strong>例子:</strong> ${def.example}
        </p>
    `;
}

function updateExamplesList(law) {
    const examples = CASES.filter(c => c.law === law);
    const list = document.getElementById('examplesList');

    list.innerHTML = examples.map((ex, index) => {
        const globalIndex = CASES.indexOf(ex);
        return `
            <div class="example-item" onclick="loadCase(${globalIndex})" style="cursor: pointer;">
                <div class="example-title">${ex.name}</div>
                <div class="example-desc">${ex.description}</div>
            </div>
        `;
    }).join('');
}

function loadCase(index) {
    stopAnimation();
    currentCaseIndex = index;
    const caseData = CASES[index];
    currentLaw = caseData.law;

    // 更新定律按钮
    document.querySelectorAll('.law-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.law === currentLaw);
    });

    // 更新案例选择器
    const selector = document.getElementById('caseSelector');
    selector.innerHTML = CASES.map((c, i) =>
        `<option value="${i}" ${i === index ? 'selected' : ''}>${c.name}</option>`
    ).join('');

    // 更新定义面板
    updateDefinitionPanel(currentLaw);

    // 更新案例列表
    updateExamplesList(currentLaw);

    // 更新价值内涵
    document.getElementById('philosophyPanel').innerHTML =
        `<p style="font-size: 0.85rem; line-height: 1.6;">${caseData.philosophy}</p>`;

    // 重置显示
    resetVerificationView();
}

// ============================================
// 初始化
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // 定律切换
    document.querySelectorAll('.law-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const law = btn.dataset.law;
            currentLaw = law;

            updateDefinitionPanel(law);
            updateExamplesList(law);

            const firstCase = CASES.findIndex(c => c.law === law);
            if (firstCase !== -1) {
                loadCase(firstCase);
            }
        });
    });

    // 案例选择
    document.getElementById('caseSelector').addEventListener('change', (e) => {
        loadCase(parseInt(e.target.value));
    });

    // 速度控制
    document.getElementById('speed').addEventListener('input', (e) => {
        animationSpeed = 2000 - (e.target.value * 18);
    });

    // 验证按钮
    document.getElementById('verifyBtn').addEventListener('click', async () => {
        if (isAnimating) return;

        stopAnimation();
        const run = animationRun;
        isAnimating = true;
        document.getElementById('verifyBtn').disabled = true;
        const nextBtn = document.getElementById('nextStepBtn');
        if (nextBtn) nextBtn.disabled = true;

        await verifyLaw(CASES[currentCaseIndex]);
        if (run === animationRun) stopAnimation();
    });

    const nextStepBtn = document.getElementById('nextStepBtn');
    if (nextStepBtn) {
        nextStepBtn.addEventListener('click', advanceManualStep);
    }

    document.getElementById('stepsList').addEventListener('click', (event) => {
        if (isAnimating) return;
        const step = event.target.closest('[data-step]');
        if (!step) return;
        renderVerificationStep(Number(step.dataset.step));
    });

    // 重置按钮
    document.getElementById('resetBtn').addEventListener('click', () => {
        stopAnimation();
        resetVerificationView();
    });

    // 初始加载
    loadCase(0);
});
