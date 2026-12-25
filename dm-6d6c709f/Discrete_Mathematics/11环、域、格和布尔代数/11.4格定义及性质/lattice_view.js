/* 在画布上画哈斯图：最小元在下、最大元在上。11.4、11.5、11.6 的基础层和拓展层共用，计算见 lattice_math.js。 */
(function (root) {
  'use strict';
  const M = root.LatticeMath, NODE = '#2f7d57', PICK = '#b8321a', RESULT = '#2c5c9a';

  function prepare(canvas) {
    const box = canvas.getBoundingClientRect(), dpr = root.devicePixelRatio || 1, ctx = canvas.getContext('2d');
    canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, box.width, box.height);
    return { ctx, w: box.width, h: box.height };
  }
  /** area: {x, y, w, h}；pick：红底的元素；result：蓝框的元素。返回每个元素的中心点。 */
  function hasse(ctx, L, area, opts) {
    const pick = opts && opts.pick || [], result = opts && opts.result || [];
    const top = area.y + 30, span = area.h - 60, at = M.layout(L).map(([x, y]) => ({ x: area.x + x * area.w, y: top + (1 - y) * span }));
    M.covers(L).forEach(([i, j]) => {
      ctx.strokeStyle = 'rgba(44,92,154,.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(at[i].x, at[i].y); ctx.lineTo(at[j].x, at[j].y); ctx.stroke();
    });
    ctx.font = '800 14px "JetBrains Mono", Consolas, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    at.forEach((p, i) => {
      const w = Math.max(34, ctx.measureText(L.labels[i]).width + 16), h = 30;
      const shape = grow => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(p.x - w / 2 - grow, p.y - h / 2 - grow, w + 2 * grow, h + 2 * grow, 15 + grow); else ctx.rect(p.x - w / 2 - grow, p.y - h / 2 - grow, w + 2 * grow, h + 2 * grow); };
      if (result.includes(i)) { shape(5); ctx.fillStyle = RESULT; ctx.fill(); }
      shape(2); ctx.fillStyle = '#fff'; ctx.fill();
      shape(0); ctx.fillStyle = pick.includes(i) ? PICK : NODE; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(L.labels[i], p.x, p.y + 1);
    });
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    return at;
  }
  /** 给读屏软件的文字：元素和覆盖关系。 */
  function describe(L) {
    return L.name + ' 的哈斯图。覆盖关系（下小上大）：' + M.covers(L).map(([i, j]) => L.labels[i] + ' 在 ' + L.labels[j] + ' 之下').join('，') + '。';
  }
  root.LatticeView = { prepare, hasse, describe, NODE, PICK, RESULT };
})(self);
