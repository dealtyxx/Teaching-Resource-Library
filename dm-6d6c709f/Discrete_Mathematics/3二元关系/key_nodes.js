/* 让只能点的节点也能用键盘操作。
   用法：<script src="../key_nodes.js" data-nodes="选择器"></script>，放在页面脚本之后。
   Tab 移到节点上，回车或空格等同于点击；页面重画后，焦点回到同一个节点。 */
(function () {
    const selector = document.currentScript.dataset.nodes;
    let current = null;   // 焦点所在的节点，页面重画后用它找回焦点

    const style = document.createElement('style');
    style.textContent = `
        [data-key]:focus { outline: none; }
        [data-key]:focus-visible:not(g):not(circle):not(path) { outline: 3px solid #2C1810; outline-offset: 2px; }
        g[data-key]:focus-visible rect, g[data-key]:focus-visible circle, circle[data-key]:focus-visible,
        path[data-key]:focus-visible { stroke: #2C1810 !important; stroke-width: 6px !important; transition: none !important; }`;
    document.head.append(style);

    function mark() {
        document.querySelectorAll(selector).forEach((node, index) => {
            if (node.dataset.key === undefined) {
                node.dataset.key = `${node.tagName}-${node.dataset.id || node.id || index}`;
                node.setAttribute('tabindex', '0');
                node.setAttribute('role', 'button');
                if (!node.textContent.trim() && !node.getAttribute('aria-label')) {
                    const next = node.nextElementSibling;
                    node.setAttribute('aria-label', next ? next.textContent.trim() : '节点');
                }
            }
            if (node instanceof HTMLElement) {
                const on = node.classList.contains('selected') || node.classList.contains('active') || node.classList.contains('on');
                if (node.getAttribute('aria-pressed') !== String(on)) node.setAttribute('aria-pressed', String(on));
            }
        });
        if (current !== null && (document.activeElement === document.body || !document.activeElement)) {
            const again = [...document.querySelectorAll(selector)].find(node => node.dataset.key === current);
            if (again) again.focus({ preventScroll: true });
        }
    }

    document.addEventListener('keydown', event => {
        const node = event.target.closest && event.target.closest('[data-key]');
        if (!node || node !== event.target || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        const box = node.getBoundingClientRect();
        node.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 }));
        mark();
    });
    // 悬停才显示的说明，键盘聚焦时也显示
    document.addEventListener('focusin', event => {
        const node = event.target;
        if (!node.dataset || node.dataset.key === undefined) { current = null; return; }
        current = node.dataset.key;
        if (node.matches(':focus-visible')) node.dispatchEvent(new MouseEvent('mouseenter'));
    });
    document.addEventListener('pointerdown', event => {
        if (!event.target.closest('[data-key]')) current = null;
    });
    document.addEventListener('focusout', event => {
        if (event.target.dataset && event.target.dataset.key !== undefined) event.target.dispatchEvent(new MouseEvent('mouseleave'));
    });

    new MutationObserver(mark).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    mark();
})();
