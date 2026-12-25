(function () {
  "use strict";

  const LEVELS = {
    basic: {
      label: "基础层", title: "传统艺术品数字化入门", subtitle: "艺术品数字编码台", lab: "heritage-basic",
      intro: "只记一件作品用了哪几种纹样，写成三位编码。两件作品合到一起时，编码怎样算？",
      mission: "写出两件作品合并后的编码，再比较“先合并再编码”和“先编码再合并”。",
      badge: "纹样集合 ↔ 三位编码",
      map: ["辨认纹样", "写成编码", "检验合并"]
    },
    advanced: {
      label: "进阶层",
      title: "变换群刻画纹样结构",
      subtitle: "对称群与同构映射实验台",
      intro: "在基础编码之上加入旋转、翻折与组合运算，观察群结构如何保持纹样风格。",
      mission: "选择变换、组合运算并映射到向量空间；每次调整都会同步高亮公式项和图形结构。",
      badge: "变换群 · 同构映射",
      map: ["纹样对象", "变换群", "组合运算", "同构映射"],
      controls: [
        { id: "artifact", type: "select", label: "纹样对象", hint: "A", value: "porcelain", options: [["bronze", "青铜回纹"], ["porcelain", "瓷器缠枝纹"], ["paper", "剪纸团花"], ["textile", "织锦连续纹"]] },
        { id: "group", type: "select", label: "变换集合", hint: "G", value: "D4", options: [["C4", "C4 旋转群"], ["D4", "D4 方形对称群"]] },
        { id: "opA", type: "select", label: "第一变换 a", hint: "外层", value: "r", options: opOptions() },
        { id: "opB", type: "select", label: "第二变换 b", hint: "内层", value: "s", options: opOptions() }
      ],
      steps: [
        {
          title: "确定对象",
          desc: "把纹样看作待变换的结构对象。",
          formula: () => terms(["A", " = {", "x", " | x 为纹样单元 }"], ["A", "x"]),
          focus: "A"
        },
        {
          title: "定义变换群",
          desc: "列出可保持风格的旋转与翻折。",
          formula: state => {
            return state.controls.group === "C4" ? terms(["G", " = ⟨", "r", "⟩，r 转 4 次回到原位"], ["G", "r"]) : terms(["G", " = ⟨", "r", ", ", "s", "⟩，r 转 4 次、s 翻 2 次回到原位"], ["G", "r", "s"]);
          },
          focus: "G"
        },
        {
          title: "组合变换",
          desc: "先做 b，再做 a，观察合成结果。",
          formula: () => terms(["(", "a", " ∘ ", "b", ")(", "x", ") = ", "a", "(", "b", "(", "x", "))"], ["a", "b", "x", "compose", "a", "b", "x"]),
          focus: "compose"
        },
        {
          title: "同构映射",
          desc: "把每个变换对应到四个角的置换。",
          formula: () => terms(["φ", "(", "a", " ∘ ", "b", ") = ", "φa", " ∘ ", "φb"], ["phi", "a", "b", "phiA", "phiB"]),
          focus: "phi"
        }
      ]
    },
    extend: {
      label: "拓展层", title: "文物知识图谱合并", subtitle: "多馆图谱互传工作台", lab: "heritage-extend",
      intro: "各馆把自己的知识图谱发给别馆，收到后合并。怎样的合并规则经得起先后颠倒和重复收到？",
      mission: "选出能让各馆最后一致的合并规则，并看看别的规则在哪里出错。",
      badge: "交换 · 结合 · 幂等",
      map: ["收到图谱", "合并关系", "检验运算律"]
    }
  };

  const ART = {
    bronze: { label: "青铜纹饰", color: "#8a6f40", accent: "#2f5f9f", era: 0.78 },
    porcelain: { label: "瓷器纹饰", color: "#2f5f9f", accent: "#d63b1d", era: 0.86 },
    paper: { label: "民间剪纸", color: "#d63b1d", accent: "#c58a1f", era: 0.69 },
    textile: { label: "织锦纹样", color: "#2f7d57", accent: "#c58a1f", era: 0.82 }
  };

  const state = {
    level: "",
    step: 0,
    term: "",
    controls: {}
  };

  const TIER_QUIET_KEY = "dm-6d6c709f:heritage_layer_nav_quiet_until";
  const TIER_RESTORE_ONBOARD_KEY = "dm-6d6c709f:heritage_restore_dm_onboard_seen";
  const DM_ONBOARD_KEY = "dm-6d6c709f:dm_onboard_seen";

  installTierNavigationQuieting();

  const app = document.getElementById("heritageApp");
  const levelName = (window.HERITAGE_LEVEL || (app && app.dataset.level) || "advanced").trim();
  const config = LEVELS[levelName] || LEVELS.advanced;
  state.level = levelName in LEVELS ? levelName : "advanced";

  let refs = {};

  function opOptions() {
    return [["e", "e 恒等"], ["r", "r 旋转90°"], ["r2", "r² 旋转180°"], ["r3", "r³ 旋转270°"], ["s", "s 镜像"], ["sr", "sr 镜像后旋转"], ["sr2", "sr² 镜像后旋转"], ["sr3", "sr³ 镜像后旋转"]];
  }

  function terms(parts, ids) {
    let cursor = 0;
    return parts.map(part => {
      if (ids[cursor] && !/^[\s,=():|<>+\-.·×≥]+$/.test(part) && !part.includes("| r^")) {
        const item = { id: ids[cursor], text: part };
        cursor += 1;
        return item;
      }
      return part;
    });
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;"
    }[ch]));
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function init() {
    (config.controls || []).forEach(control => {
      state.controls[control.id] = control.value;
    });

    app.className = "app-container app-shell";
    app.setAttribute("data-dm-side-shell", "1");
    if (config.lab) { initLab(); return; }
    app.innerHTML = [
      '<aside class="side-panel sidebar">',
      '  <div class="sidebar-header">',
      '    <div class="window-controls"><span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span></div>',
      '    <h1>传统艺术品 <span class="highlight">' + esc(config.label) + '</span></h1>',
      '    <p class="subtitle">' + esc(config.subtitle) + '</p>',
      '  </div>',
      '  <p class="intro">' + esc(config.intro) + '</p>',
      '  <div class="level-map" id="levelMap"></div>',
      '  <div class="step-list" id="stepList"></div>',
      '  <div class="control-stack" id="controls"></div>',
      '</aside>',
      '<main class="stage-panel visualizer-stage">',
      '  <div class="stage-top">',
      '    <section class="mission-card">',
      '      <span><b>互动任务：</b>' + esc(config.mission) + '</span>',
      '      <div class="visual-badge">' + esc(config.badge) + '</div>',
      '    </section>',
      '    <button class="stage-action" id="nextStep" type="button">下一步</button>',
      '  </div>',
      '  <section class="logic-board" id="vizArea">',
      '    <canvas id="graphCanvas" class="graph-canvas" aria-label="艺术品数字化互动图"></canvas>',
      '    <div class="viz-text">',
      '      <div class="formula-card"><strong>当前公式</strong><div class="formula-line" id="formulaLine"></div></div>',
      '      <div class="feedback-card"><strong id="feedbackTitle">反馈</strong><div class="feedback-text" id="feedbackText"></div><div class="chip-row" id="chipRow"></div></div>',
      '    </div>',
      '  </section>',
      '</main>'
    ].join("");

    refs = {
      levelMap: document.getElementById("levelMap"),
      stepList: document.getElementById("stepList"),
      controls: document.getElementById("controls"),
      nextStep: document.getElementById("nextStep"),
      canvas: document.getElementById("graphCanvas"),
      formulaLine: document.getElementById("formulaLine"),
      feedbackTitle: document.getElementById("feedbackTitle"),
      feedbackText: document.getElementById("feedbackText"),
      chipRow: document.getElementById("chipRow"),
      vizArea: document.getElementById("vizArea")
    };

    renderLevelMap();
    renderSteps();
    renderControls();
    bindEvents();
    setStep(0);
    scheduleFrameSync();
  }

  /** 基础层与拓展层：同样的外壳，题目由 lab_kit.js 放进来。 */
  function initLab() {
    app.innerHTML = [
      '<aside class="side-panel sidebar">',
      '  <div class="sidebar-header">',
      '    <div class="window-controls"><span class="dot red"></span><span class="dot yellow"></span><span class="dot green"></span></div>',
      '    <h1>传统艺术品 <span class="highlight">' + esc(config.label) + '</span></h1>',
      '    <p class="subtitle">' + esc(config.subtitle) + '</p>',
      '  </div>',
      '  <p class="intro">' + esc(config.intro) + '</p>',
      '  <div class="level-map"><strong>三个步骤</strong>' + config.map.map(item => '<span>' + esc(item) + '</span>').join("") + '</div>',
      '  <div class="control-stack" id="controls"></div>',
      '</aside>',
      '<main class="stage-panel visualizer-stage">',
      '  <section class="mission-card"><span><b>互动任务：</b>' + esc(config.mission) + '</span><div class="visual-badge">' + esc(config.badge) + '</div></section>',
      '  <section class="logic-board" id="vizArea"></section>',
      '  <section class="result-card"><div id="formulaText"></div><div id="resultValue"></div><div id="resultExtra"></div></section>',
      '</main>'
    ].join("");
    window.AlgebraLab.mount(window.ALGEBRA_LABS[config.lab]);
    scheduleFrameSync();
  }

  function isQuietNavigation() {
    try {
      return Number(sessionStorage.getItem(TIER_QUIET_KEY) || 0) > Date.now();
    } catch (err) {
      return false;
    }
  }

  function suppressOnboardOnce() {
    try {
      if (!localStorage.getItem(DM_ONBOARD_KEY)) {
        sessionStorage.setItem(TIER_RESTORE_ONBOARD_KEY, "1");
        localStorage.setItem(DM_ONBOARD_KEY, "1");
      }
    } catch (err) {}
  }

  function restoreOnboardFlag() {
    try {
      if (sessionStorage.getItem(TIER_RESTORE_ONBOARD_KEY) === "1") {
        sessionStorage.removeItem(TIER_RESTORE_ONBOARD_KEY);
        localStorage.removeItem(DM_ONBOARD_KEY);
      }
    } catch (err) {}
  }

  function injectTierQuietStyle() {
    let style = document.getElementById("heritage-tier-quiet-style");
    if (!style) {
      style = document.createElement("style");
      style.id = "heritage-tier-quiet-style";
      style.textContent = [
        "@view-transition { navigation: none; }",
        "#dm-assist-root { view-transition-name: none; }",
        "html.heritage-layer-nav-quiet #dm-onboard { display: none !important; }",
        "html.heritage-layer-nav-quiet #dm-assist-root,",
        "html.heritage-layer-nav-quiet #dm-assist-root * {",
        "  animation: none !important;",
        "  transition: none !important;",
        "}"
      ].join("\n");
    }
    document.head.appendChild(style);
  }

  function armTierQuietMode(duration) {
    try {
      sessionStorage.setItem(TIER_QUIET_KEY, String(Date.now() + duration));
    } catch (err) {}
    document.documentElement.classList.add("heritage-layer-nav-quiet");
    suppressOnboardOnce();
    injectTierQuietStyle();
  }

  function installTierNavigationQuieting() {
    injectTierQuietStyle();
    [0, 80, 420, 900].forEach(delay => window.setTimeout(injectTierQuietStyle, delay));

    if (isQuietNavigation()) {
      document.documentElement.classList.add("heritage-layer-nav-quiet");
      suppressOnboardOnce();
      window.setTimeout(function () {
        document.documentElement.classList.remove("heritage-layer-nav-quiet");
        restoreOnboardFlag();
      }, 1800);
    }

    document.addEventListener("click", function (event) {
      const link = event.target && event.target.closest ? event.target.closest("#dm-page-layers a.dm-tier-btn[href]") : null;
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("#") || link.target) return;
      armTierQuietMode(5000);
    }, true);
  }

  function setImportant(node, prop, value) {
    if (node) node.style.setProperty(prop, value, "important");
  }

  function syncFrameLayout() {
    const mobile = window.matchMedia("(max-width: 1000px)").matches;
    const side = app && app.querySelector(":scope > .sidebar, :scope > .side-panel");
    const stage = app && app.querySelector(":scope > .visualizer-stage");

    setImportant(app, "grid-template-columns", mobile ? "1fr" : "390px minmax(0, 1fr)");
    setImportant(app, "grid-template-areas", mobile ? "\"side\" \"main\"" : "\"side main\"");
    setImportant(app, "grid-template-rows", mobile ? "auto minmax(0, 1fr)" : "minmax(0, 1fr)");
    setImportant(app, "width", mobile ? "min(94vw, 760px)" : "min(94vw, 1760px)");
    setImportant(app, "min-width", "0");

    setImportant(side, "grid-area", "side");
    setImportant(side, "min-width", "0");
    setImportant(stage, "grid-area", "main");
    setImportant(stage, "min-width", "0");
    setImportant(stage, "width", "100%");
  }

  function scheduleFrameSync() {
    syncFrameLayout();
    window.addEventListener("resize", syncFrameLayout);
    window.addEventListener("load", syncFrameLayout);
    setTimeout(syncFrameLayout, 80);
    setTimeout(syncFrameLayout, 360);
  }

  function renderLevelMap() {
    refs.levelMap.innerHTML = '<strong>三阶梯度</strong>' + config.map.map((item, index) => '<span data-map-index="' + index + '">' + esc(item) + '</span>').join("");
  }

  function renderSteps() {
    refs.stepList.innerHTML = config.steps.map((step, index) => [
      '<button class="step-button" type="button" data-step="' + index + '">',
      '  <span class="step-index">' + (index + 1) + '</span>',
      '  <span><span class="step-title">' + esc(step.title) + '</span><span class="step-desc">' + esc(step.desc) + '</span></span>',
      '</button>'
    ].join("")).join("");
  }

  function renderControls() {
    // C4 只有旋转：选 C4 时不给出镜像，已选的镜像换成“右转 90°”。
    const rotationsOnly = state.controls.group === "C4";
    if (rotationsOnly) ["opA", "opB"].forEach(id => { if (parseOp(state.controls[id]).ref) state.controls[id] = "r"; });
    refs.controls.innerHTML = config.controls.map(control => {
      const value = state.controls[control.id];
      const options = rotationsOnly && control.id.startsWith("op") ? control.options.filter(option => !parseOp(option[0]).ref) : control.options;
      const hint = control.type === "range" ? '<small id="' + control.id + 'Out">' + esc(value) + '</small>' : '<small>' + esc(control.hint || "") + '</small>';
      const label = '<label for="' + control.id + '"><span>' + esc(control.label) + '</span>' + hint + '</label>';
      let body = "";
      if (control.type === "select") {
        body = '<select id="' + control.id + '" data-control="' + control.id + '">' + options.map(option => '<option value="' + esc(option[0]) + '"' + (option[0] === value ? " selected" : "") + '>' + esc(option[1]) + '</option>').join("") + '</select>';
      } else {
        body = '<input id="' + control.id + '" data-control="' + control.id + '" type="range" min="' + control.min + '" max="' + control.max + '" step="' + control.step + '" value="' + esc(value) + '">';
      }
      return '<div class="control-group">' + label + body + '</div>';
    }).join("");
  }

  function bindEvents() {
    refs.stepList.addEventListener("click", event => {
      const button = event.target.closest("[data-step]");
      if (!button) return;
      setStep(Number(button.dataset.step));
    });

    refs.controls.addEventListener("input", event => {
      const id = event.target.dataset.control;
      if (!id) return;
      state.controls[id] = event.target.type === "range" ? Number(event.target.value) : event.target.value;
      updateRangeOutputs();
      update(false);
    });

    refs.controls.addEventListener("change", event => {
      const id = event.target.dataset.control;
      if (!id) return;
      state.controls[id] = event.target.type === "range" ? Number(event.target.value) : event.target.value;
      if (id === "group") { renderControls(); document.getElementById("group").focus(); }
      update(false);
    });

    refs.formulaLine.addEventListener("click", event => {
      const term = event.target.closest("[data-term]");
      if (!term) return;
      state.term = term.dataset.term;
      update(true);
    });

    refs.nextStep.addEventListener("click", () => {
      setStep((state.step + 1) % config.steps.length);
    });

    window.addEventListener("resize", () => drawCurrent());
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(() => drawCurrent());
      observer.observe(refs.canvas);
    }
  }

  function updateRangeOutputs() {
    config.controls.forEach(control => {
      if (control.type !== "range") return;
      const out = document.getElementById(control.id + "Out");
      if (out) out.textContent = state.controls[control.id];
    });
  }

  function setStep(index) {
    state.step = clamp(index, 0, config.steps.length - 1);
    const step = config.steps[state.step];
    state.term = step.focus || firstTerm(step.formula(state));
    update(true);
  }

  function firstTerm(items) {
    const item = items.find(part => typeof part === "object");
    return item ? item.id : "";
  }

  function update(animate) {
    updateActiveChrome();
    const step = config.steps[state.step];
    const formulaItems = step.formula(state);
    if (!state.term) state.term = firstTerm(formulaItems);
    refs.formulaLine.innerHTML = renderFormula(formulaItems);
    const feedback = getFeedback();
    refs.feedbackTitle.textContent = step.title + "反馈";
    refs.feedbackText.textContent = feedback.text;
    refs.chipRow.innerHTML = feedback.chips.map((chip, index) => '<span class="chip' + (index === 0 ? " hot" : "") + '">' + esc(chip) + '</span>').join("");
    refs.nextStep.textContent = state.step === config.steps.length - 1 ? "回到第一步" : "下一步";
    if (animate) {
      refs.vizArea.classList.remove("pulse");
      void refs.vizArea.offsetWidth;
      refs.vizArea.classList.add("pulse");
    }
    drawCurrent();
  }

  function updateActiveChrome() {
    refs.stepList.querySelectorAll("[data-step]").forEach(button => {
      button.classList.toggle("active", Number(button.dataset.step) === state.step);
    });
    refs.levelMap.querySelectorAll("[data-map-index]").forEach(item => {
      item.classList.toggle("active", Number(item.dataset.mapIndex) === state.step);
    });
  }

  function renderFormula(items) {
    return items.map(item => {
      if (typeof item === "object") {
        return '<button class="formula-term' + (item.id === state.term ? " active" : "") + '" type="button" data-term="' + esc(item.id) + '">' + esc(item.text) + '</button>';
      }
      return '<span class="formula-symbol">' + esc(item) + '</span>';
    }).join("");
  }

  function optionLabel(id, value) {
    const control = config.controls.find(item => item.id === id);
    if (!control || !control.options) return value;
    const item = control.options.find(option => option[0] === value);
    return item ? item[1] : value;
  }

  function getFeedback() {
    return advancedFeedback();
  }

  function advancedFeedback() {
    const c = state.controls;
    const composed = composeOps(c.opA, c.opB);
    const pa = cornerPermutation(c.opA), pb = cornerPermutation(c.opB), pc = cornerPermutation(composed.id);
    const texts = [
      "先固定一个纹样对象，后续所有旋转、翻折都围绕这个对象发生。",
      c.group === "C4" ? "C4 只有四个旋转，任意两个接连做仍是旋转，所以封闭。镜像不在 C4 里，要用镜像就选 D4。" : "D4 有四个旋转和四个镜像，任意两个接连做，结果仍在这八个里，所以封闭。",
      "先做 " + opName(c.opB) + "，再做 " + opName(c.opA) + "，相当于 " + opName(composed.id) + "。",
      "看四个角去了哪里：先做 b 再做 a，角 1 到 4 依次到 " + composeCorners(pa, pb) + "；直接做 a∘b 也是 " + pc + "。每个变换对应一个置换，不同的变换对应不同的置换，接连做也对应，所以 φ 是 " + c.group + " 到它的像的同构。"
    ];
    return {
      text: texts[state.step],
      chips: [config.map[state.step], "a=" + opName(c.opA), "b=" + opName(c.opB), "a∘b=" + opName(composed.id)]
    };
  }

  function drawCurrent() {
    if (!refs.canvas) return;
    const info = prepareCanvas();
    drawAdvanced(info);
  }

  function prepareCanvas() {
    const canvas = refs.canvas;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(620, Math.floor((rect.width || 820) * dpr));
    const height = Math.max(320, Math.floor((rect.height || 360) * dpr));
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = width / dpr;
    const h = height / dpr;
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawAdvanced(info) {
    const step = state.step;
    if (step === 0) drawAdvancedObject(info);
    else if (step === 1) drawAdvancedGroup(info);
    else if (step === 2) drawAdvancedCompose(info);
    else drawAdvancedMap(info);
  }

  function drawAdvancedObject({ ctx, w, h }) {
    const c = state.controls;
    drawCanvasTitle(ctx, "结构对象 A", optionLabel("artifact", c.artifact));
    drawMotif(ctx, w * 0.5, h * 0.52, Math.min(w, h) * 0.42, c.artifact, "e", state.term === "A" || state.term === "x");
    drawOrbitMarks(ctx, w * 0.5, h * 0.52, Math.min(w, h) * 0.27, ["x", "r(x)", "s(x)", "r²(x)"], state.term);
  }

  function drawAdvancedGroup({ ctx, w, h }) {
    const c = state.controls;
    const ops = c.group === "C4" ? ["e", "r", "r2", "r3"] : ["e", "r", "r2", "r3", "s", "sr", "sr2", "sr3"];
    drawCanvasTitle(ctx, "变换集合 " + c.group, "红色节点为公式当前项相关变换");
    const cx = w * 0.5;
    const cy = h * 0.54;
    const radius = Math.min(w, h) * 0.28;
    ops.forEach((op, index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / ops.length;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const hot = (state.term === "r" && op.startsWith("r")) || (state.term === "s" && op.startsWith("s")) || state.term === "G";
      drawLine(ctx, cx, cy, x, y, hot, hot ? "#d63b1d" : "rgba(47,95,159,.25)", hot ? 3 : 1.6);
      drawNode(ctx, x, y, opName(op), hot ? "#d63b1d" : "#2f5f9f", hot);
    });
    drawNode(ctx, cx, cy, "G", "#2f7d57", state.term === "G");
  }

  function drawAdvancedCompose({ ctx, w, h }) {
    const c = state.controls;
    const composed = composeOps(c.opA, c.opB);
    drawCanvasTitle(ctx, "组合变换 a∘b", "先执行 b，再执行 a，结果：" + opName(composed.id));
    const y = h * 0.54;
    const xs = [w * 0.2, w * 0.5, w * 0.8];
    drawMotif(ctx, xs[0], y, 120, c.artifact, c.opB, state.term === "b" || state.term === "x");
    drawMotif(ctx, xs[1], y, 120, c.artifact, c.opA, state.term === "a");
    drawMotif(ctx, xs[2], y, 120, c.artifact, composed.id, state.term === "compose");
    drawArrow(ctx, xs[0] + 75, y, xs[1] - 75, y, state.term === "a" || state.term === "b");
    drawArrow(ctx, xs[1] + 75, y, xs[2] - 75, y, state.term === "compose");
    drawCaption(ctx, xs[0], y + 92, "b(x)=" + opName(c.opB), state.term === "b");
    drawCaption(ctx, xs[1], y + 92, "a(x)=" + opName(c.opA), state.term === "a");
    drawCaption(ctx, xs[2], y + 92, "a∘b=" + opName(composed.id), state.term === "compose");
  }

  function drawAdvancedMap({ ctx, w, h }) {
    const c = state.controls;
    const composed = composeOps(c.opA, c.opB);
    const items = [[c.opB, "φ(b)", "phiB"], [c.opA, "φ(a)", "phiA"], [composed.id, "φ(a∘b)", "phi"]];
    drawCanvasTitle(ctx, "同构映射 φ", "每个变换对应四个角的一个置换");
    items.forEach(([op, name, term], index) => {
      const x = w * (0.2 + index * 0.3);
      drawMotif(ctx, x, h * 0.46, 112, c.artifact, op, state.term === term);
      drawCaption(ctx, x, h * 0.46 + 84, opName(op), false);
      drawCaption(ctx, x, h * 0.46 + 112, name + "：1234 → " + cornerPermutation(op).split("").join(""), state.term === term);
    });
  }

  function opName(id) {
    return {
      e: "e",
      r: "r",
      r2: "r²",
      r3: "r³",
      s: "s",
      sr: "sr",
      sr2: "sr²",
      sr3: "sr³"
    }[id] || id;
  }

  function parseOp(id) {
    if (id === "e") return { k: 0, ref: false };
    if (id === "r") return { k: 1, ref: false };
    if (id === "r2") return { k: 2, ref: false };
    if (id === "r3") return { k: 3, ref: false };
    if (id === "s") return { k: 0, ref: true };
    if (id === "sr") return { k: 1, ref: true };
    if (id === "sr2") return { k: 2, ref: true };
    if (id === "sr3") return { k: 3, ref: true };
    return { k: 0, ref: false };
  }

  function opId(op) {
    const k = ((op.k % 4) + 4) % 4;
    if (!op.ref) return ["e", "r", "r2", "r3"][k];
    return ["s", "sr", "sr2", "sr3"][k];
  }

  /** 先做 b 再做 a。旋转与镜像合成的规则：镜像会把后面的旋转反向。C4 里没有镜像，控件也不会给出。 */
  function composeOps(a, b) {
    const A = parseOp(a);
    const B = parseOp(b);
    const op = { k: A.k + (A.ref ? -B.k : B.k), ref: A.ref !== B.ref };
    return { ...op, id: opId(op) };
  }

  /** 变换 → 四个角的置换。角按左上、右上、右下、左下编号 1 到 4；s 是左右镜像，sr^k 先镜像再转 k 次。 */
  function cornerPermutation(id) {
    const op = parseOp(id);
    return [0, 1, 2, 3].map(i => (((op.ref ? 1 - i : i) + op.k) % 4 + 4) % 4 + 1).join("");
  }
  function composeCorners(p, q) { return q.split("").map(i => p[i - 1]).join(""); }

  function transformForOp(op) {
    const parsed = parseOp(op);
    return {
      rotate: parsed.k * Math.PI / 2,
      mirror: parsed.ref
    };
  }

  function drawCanvasTitle(ctx, title, subtitle) {
    ctx.fillStyle = "#2c1810";
    ctx.font = "900 20px Noto Serif SC, serif";
    ctx.textAlign = "left";
    ctx.fillText(title, 24, 34);
    ctx.fillStyle = "#6b4a38";
    ctx.font = "700 13px Noto Serif SC, serif";
    ctx.fillText(subtitle, 24, 58);
  }

  function drawMotif(ctx, cx, cy, size, artifact, op, hot) {
    const art = ART[artifact] || ART.bronze;
    const half = size / 2;
    const transform = transformForOp(op || "e");
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(transform.rotate);
    ctx.scale(transform.mirror ? -1 : 1, 1);
    roundRect(ctx, -half, -half, size, size, 8, hot ? "rgba(214, 59, 29,.13)" : "rgba(255,250,242,.92)", hot ? "#d63b1d" : "rgba(116,55,31,.2)");
    ctx.strokeStyle = art.color;
    ctx.lineWidth = Math.max(2, size / 46);
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.rotate(i * Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -half * 0.62);
      ctx.quadraticCurveTo(half * 0.48, -half * 0.35, half * 0.2, 0);
      ctx.quadraticCurveTo(half * 0.06, half * 0.16, 0, half * 0.54);
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = art.accent;
    ctx.lineWidth = Math.max(2, size / 60);
    ctx.beginPath();
    ctx.arc(0, 0, half * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const angle = i * Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * half * 0.16, Math.sin(angle) * half * 0.16);
      ctx.lineTo(Math.cos(angle) * half * 0.38, Math.sin(angle) * half * 0.38);
      ctx.stroke();
    }
    if (hot) {
      ctx.strokeStyle = "#d63b1d";
      ctx.lineWidth = 4;
      ctx.strokeRect(-half + 7, -half + 7, size - 14, size - 14);
    }
    ctx.restore();
  }

  function drawLine(ctx, x1, y1, x2, y2, hot, color, width) {
    ctx.strokeStyle = color || (hot ? "#d63b1d" : "rgba(47,95,159,.35)");
    ctx.lineWidth = width || (hot ? 4 : 2);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawArrow(ctx, x1, y1, x2, y2, hot) {
    drawLine(ctx, x1, y1, x2, y2, hot, hot ? "#d63b1d" : "#c58a1f", hot ? 4 : 2.4);
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.fillStyle = hot ? "#d63b1d" : "#c58a1f";
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 12 * Math.cos(angle - Math.PI / 6), y2 - 12 * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - 12 * Math.cos(angle + Math.PI / 6), y2 - 12 * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }

  function drawNode(ctx, x, y, label, color, hot) {
    ctx.beginPath();
    ctx.arc(x, y, hot ? 27 : 23, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = hot ? "#d63b1d" : "rgba(255,255,255,.92)";
    ctx.lineWidth = hot ? 5 : 3;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "800 13px Noto Serif SC, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
  }

  function drawCaption(ctx, x, y, text, hot) {
    ctx.fillStyle = hot ? "#d63b1d" : "#5e4338";
    ctx.font = "800 14px JetBrains Mono, Consolas";
    ctx.textAlign = "center";
    ctx.fillText(text, x, y);
    ctx.textAlign = "left";
  }

  function drawOrbitMarks(ctx, cx, cy, r, labels, term) {
    labels.forEach((label, index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / labels.length;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      const hot = term && label.toLowerCase().includes(term.replace("2", "²"));
      drawNode(ctx, x, y, label, hot ? "#d63b1d" : "#2f5f9f", hot);
    });
  }

  function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    if (fill && fill !== "transparent") {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke && stroke !== "transparent") {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  init();
})();
