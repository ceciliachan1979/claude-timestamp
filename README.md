# Claude Timestamp Extension

A Chrome extension that automatically prepends a timestamp to every message you send on [claude.ai](https://claude.ai).

Every message you send gets a timestamp like this:

```
[2026-03-01 05:39 UTC-08:00] Your message here
```

This is useful for keeping a record of when you said what, especially in long conversations.

## Installation

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked** and select the `timestamp-extension` folder
5. Navigate to [claude.ai](https://claude.ai) — timestamps are added automatically

No configuration needed. The extension works with both the **Enter key** and the **Send button**.

## How it works

Claude.ai uses [Tiptap](https://tiptap.dev/) (built on [ProseMirror](https://prosemirror.net/)), a rich text editor that owns its own event loop. A simple keydown listener can't prepend text before ProseMirror processes the Enter key — by the time any normal listener fires, ProseMirror has already read the editor state and sent the message.

The extension solves this by:

1. Running in the page's JS context (`world: MAIN`) at `document_start` — before Tiptap loads
2. Monkey-patching `EventTarget.prototype.addEventListener` so that every `keydown` handler ProseMirror registers gets wrapped with our timestamp logic
3. Mutating the DOM text node directly before calling ProseMirror's original handler, so it reads the timestamped text as if the user typed it

The Send button is hooked separately via a capture-phase click listener, re-attached through a `MutationObserver` as React re-renders.

## Files

| File | Purpose |
|---|---|
| `manifest.json` | Chrome MV3 extension config — declares `world: MAIN` and `run_at: document_start` |
| `page-script.js` | All logic — addEventListener override, DOM mutation, Send button hook |

## Troubleshooting

If timestamps stop appearing, Claude.ai may have changed their UI. Check these selectors in `page-script.js`:

- **Editor element:** `[data-testid="chat-input"]`
- **Send button:** `button[aria-label="Send message"]`
- **Text node path:** `editorEl.firstChild.firstChild` (Tiptap's `<p>` → text node structure)

## License

MIT

