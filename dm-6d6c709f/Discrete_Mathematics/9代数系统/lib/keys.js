/* 让只能用鼠标点的卡片、图上的节点也能用键盘操作：Tab 选中，回车或空格等于点击。
   用法：<script src="…/keys.js" data-click="选择器"></script>。后来生成的节点也会处理。 */
(function () {
  'use strict';
  const selector = document.currentScript.dataset.click;
  function prepare() {
    document.querySelectorAll(selector).forEach(n => { if (n.hasAttribute('data-keys')) return; n.setAttribute('data-keys', ''); if (n.matches('button,a[href],input,select')) return;
      n.setAttribute('tabindex', '0'); if (!n.hasAttribute('role') && n.tagName !== 'TR') n.setAttribute('role', 'button');
      n.addEventListener('keydown', e => { if (e.target === n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); n.dispatchEvent(new MouseEvent('click', { bubbles: true })); } }); });
  }
  const start = () => { prepare(); new MutationObserver(prepare).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
