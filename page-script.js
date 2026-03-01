/**
 * Claude Timestamp Extension - page-script.js
 *
 * Runs in the page's JS world (world: MAIN) at document_start,
 * before Tiptap/ProseMirror loads and registers any event listeners.
 *
 * Strategy: override EventTarget.prototype.addEventListener globally so that
 * every keydown listener registered by ProseMirror gets wrapped. Our wrapper
 * runs first, prepends the timestamp via direct DOM mutation, then calls the
 * original handler. ProseMirror reads the DOM when processing Enter, so it
 * picks up our prepended text as if the user typed it.
 */
(function() {
  console.log('[TS] timestamp extension loaded');

  // Debounce: track last prepend time to avoid stamping multiple times
  // if the UI fires events repeatedly (e.g. during response generation)
  let lastPrependTime = 0;

  /**
   * Returns a formatted timestamp string.
   * Format: [YYYY-MM-DD HH:MM UTC±HH:MM]
   * Uses local time with UTC offset — unambiguous and sortable.
   */
  function getTimestamp() {
    const now = new Date();
    const date = now.toISOString().slice(0, 10); // e.g. 2026-03-01
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const off = -now.getTimezoneOffset();
    const sign = off >= 0 ? '+' : '-';
    const oh = String(Math.floor(Math.abs(off) / 60)).padStart(2, '0');
    const om = String(Math.abs(off) % 60).padStart(2, '0');
    return '[' + date + ' ' + h + ':' + m + ' UTC' + sign + oh + ':' + om + ']';
  }

  /**
   * Prepends a timestamp to the editor's first text node.
   *
   * Claude.ai's Tiptap editor renders as:
   *   <div data-testid="chat-input">   ← editorEl
   *     <p>                             ← firstChild
   *       "your text here"             ← firstChild.firstChild (text node, nodeType 3)
   *     </p>
   *   </div>
   *
   * We mutate the text node directly. ProseMirror reads DOM state
   * synchronously when handling Enter, so it sees our prepended timestamp.
   *
   * Returns false if:
   *  - editor is empty
   *  - already timestamped (regex match on date format)
   *  - called within 1 second of last prepend (debounce)
   */
  function prependToEditor(ts) {
    const now = Date.now();
    if (now - lastPrependTime < 1000) return false; // debounce: 1 second cooldown

    const editorEl = document.querySelector('[data-testid="chat-input"]');
    if (!editorEl) return false;

    const text = editorEl.textContent && editorEl.textContent.trim();
    if (!text) return false;                               // empty editor
    if (/^\[\d{4}-\d{2}-\d{2}/.test(text)) return false; // already timestamped

    const firstChild = editorEl.firstChild || editorEl;
    const textNode = firstChild.firstChild || firstChild;

    if (textNode && textNode.nodeType === Node.TEXT_NODE) {
      textNode.textContent = ts + textNode.textContent;
      lastPrependTime = now;
      return true;
    }
    return false;
  }

  /**
   * Override EventTarget.prototype.addEventListener BEFORE Tiptap loads.
   *
   * This is the core trick. By running at document_start in world: MAIN,
   * we replace addEventListener globally. Every keydown listener that
   * ProseMirror registers gets automatically wrapped with our code.
   *
   * On Enter: we prepend the timestamp, then call ProseMirror's original
   * handler which reads the (now modified) DOM and sends the message.
   */
  const originalAEL = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(type, fn, options) {
    if (type === 'keydown') {
      const wrapped = function(e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
          prependToEditor(getTimestamp() + ' ');
        }
        return fn.call(this, e); // always call the original handler
      };
      return originalAEL.call(this, type, wrapped, options);
    }
    return originalAEL.call(this, type, fn, options);
  };

  /**
   * Hook the Send button for mouse click sends.
   *
   * Enter key sends go through ProseMirror's wrapped handler above.
   * Button clicks bypass that path, so we need a separate capture-phase
   * click listener that prepends before React processes the click.
   *
   * Called repeatedly via MutationObserver because React may re-render
   * the button (e.g. when navigating between conversations).
   */
  function attachButtonHook() {
    const btn = document.querySelector('button[aria-label="Send message"]');
    if (!btn || btn._tsHooked) return;
    btn._tsHooked = true;

    btn.addEventListener('click', function() {
      prependToEditor(getTimestamp() + ' ');
    }, true); // capture phase — runs before React's synthetic event

    console.log('[TS] send button hooked');
  }

  // Watch for the Send button to appear (it may not exist at document_start)
  const obs = new MutationObserver(attachButtonHook);
  obs.observe(document.documentElement, { childList: true, subtree: true });
  attachButtonHook();

})();
