/* 第 4 章互动页共用的界面：判断题、箭头图、结果栏。计算在 relation_math.js，题目和数据在各页。 */
(function (root) {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /** 一道判断题。judge(id) 返回 { ok, text }：答对或答错都给理由。 */
  function ask(host, { prompt, options, judge, answered }) {
    const box = document.createElement('section'), title = document.createElement('h3');
    const row = document.createElement('div'), reply = document.createElement('p');
    box.className = 'case-ask'; row.className = 'case-options'; reply.className = 'case-reply';
    title.textContent = prompt;
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', prompt);
    reply.setAttribute('role', 'status');
    for (const [id, text] of options) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'case-option'; button.textContent = text; button.dataset.answer = id;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        for (const other of row.children) other.setAttribute('aria-pressed', String(other === button));
        const { ok, text: reason } = judge(id);
        reply.className = 'case-reply ' + (ok ? 'good' : 'bad');
        reply.innerHTML = '<b>' + (ok ? '✓ 正确。' : '✗ 再想想。') + '</b>' + reason;
        if (answered) answered(ok);
      });
      row.append(button);
    }
    box.append(title, row, reply);
    host.append(box);
    return box;
  }

  /** 各列元素之间的箭头。columns: [{title, items}]，maps 是相邻两列之间的映射（一个元素也可以对应一个数组），path 是要加粗的一条路线。 */
  function arrows(columns, maps, names, path = []) {
    const top = 46, gap = 46, rows = Math.max(...columns.map(c => c.items.length)), height = top + rows * gap + 6;
    const at = i => columns.length === 2 ? 90 + i * 240 : 66 + i * 144, boxWidth = columns.length === 2 ? 132 : 104;
    const y = (i, item) => {
      const list = columns[i].items;
      return top + 18 + (rows - list.length) * gap / 2 + list.indexOf(item) * gap;
    };
    const images = (map, x) => map[x] === undefined ? [] : [].concat(map[x]);
    const lines = maps.flatMap((map, i) => columns[i].items.flatMap(x => images(map, x).map(to => {
      const on = path[i] === x && path[i + 1] === to, x1 = at(i) + boxWidth / 2, x2 = at(i + 1) - boxWidth / 2 - 7;
      return `<line class="${on ? 'on' : ''}" x1="${x1}" y1="${y(i, x)}" x2="${x2}" y2="${y(i + 1, to)}" marker-end="url(#${on ? 'case-tip-on' : 'case-tip'})"/>`;
    }))).join('');
    const boxes = columns.map((c, i) => `<text class="head" x="${at(i)}" y="20">${esc(c.title)}</text>` + c.items.map(item =>
      `<g class="${path[i] === item ? 'on' : ''}"><rect x="${at(i) - boxWidth / 2}" y="${y(i, item) - 17}" width="${boxWidth}" height="34" rx="9"/><text x="${at(i)}" y="${y(i, item) + 5}">${esc(item)}</text></g>`).join('')).join('');
    const labels = maps.map((_, i) => `<text class="name" x="${(at(i) + at(i + 1)) / 2}" y="38">${esc(names[i])}</text>`).join('');
    const spoken = maps.map((map, i) => names[i] + '：' + (columns[i].items.map(x => x + (images(map, x).length ? ' 到 ' + images(map, x).join('、') : ' 没有箭头')).join('，'))).join('。');
    const tip = (id, colour) => `<marker id="${id}" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0L9 4.5L0 9z" fill="${colour}"/></marker>`;
    return `<svg class="case-figure" viewBox="0 0 420 ${height}" role="img" aria-label="${esc(spoken)}"><defs>${tip('case-tip', '#6B4A38')}${tip('case-tip-on', '#B8321A')}</defs>${lines}${boxes}${labels}</svg>`;
  }

  const table = (head, rows, caption) => `<div class="case-scroll"><table class="case-table"><caption>${esc(caption)}</caption><thead><tr>` +
    head.map(h => `<th scope="col">${esc(h)}</th>`).join('') + '</tr></thead><tbody>' +
    rows.map(row => '<tr>' + row.map((cell, i) => i ? `<td>${esc(cell)}</td>` : `<th scope="row">${esc(cell)}</th>`).join('') + '</tr>').join('') + '</tbody></table></div>';

  /** 页面公用部分：任务卡、结果栏、图例和层间链接，沿用本章原有样式。 */
  function page(profile, pages) {
    const ideology = window.SECTION_META.ideology;
    return {
      mission: () => `<div class="mission-card case-mission"><div><div class="mission-title">本页挑战</div><div class="mission-text">${esc(profile.mission)}</div><div class="mission-value">价值主线：${esc(ideology.title)}</div></div></div>`,
      links: () => `<div class="layer-links"><a class="layer-link" href="${pages.mid}">进入进阶层互动页</a><a class="layer-link secondary" href="${pages.other}">${esc(pages.otherText)}</a></div>`,
      result(formula, value, extra) {
        $('formulaText').innerHTML = formula;
        $('resultValue').textContent = value;
        $('resultExtra').innerHTML = `${extra}<span class="value-inline"><strong>价值观察：</strong>${esc(ideology.quote)}</span>`;
      },
      legend(title, items) {
        $('legendPanel').innerHTML = `<div class="legend-title">${esc(title)}</div><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
      },
      /** 左栏任一控件改变时重新出题。 */
      onChange(render) {
        document.querySelectorAll('.sidebar select, .sidebar input').forEach(el => el.addEventListener('input', render));
      }
    };
  }

  root.CaseUI = { $, esc, ask, arrows, table, page };
})(window);
