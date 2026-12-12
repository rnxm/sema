// Light / dark theme toggle. Cycles automatic -> light -> dark. "Automatic" follows the system setting,
// or the data-theme the Claude artifact viewer puts on <html>; the choice is remembered in localStorage.
const ICONS = {
  auto: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 3a9 9 0 1 0 0 18V3z"/><circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  light: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',
  dark: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
};
const LABEL = { auto: 'automatic', light: 'light', dark: 'dark' };
const NEXT = { auto: 'light', light: 'dark', dark: 'auto' };

function stored() {
  try { const t = localStorage.getItem('sema-theme'); return t === 'light' || t === 'dark' ? t : 'auto'; } catch { return 'auto'; }
}

export function mountThemeToggle(button) {
  const root = document.documentElement;
  // What the viewer (or nothing) set before we touched it: "automatic" goes back to this.
  const viewerTheme = stored() === 'auto' ? root.dataset.theme ?? null : null;
  let mode = stored();
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = () => {
    if (mode === 'auto') {
      if (viewerTheme) root.dataset.theme = viewerTheme; else delete root.dataset.theme;
    } else root.dataset.theme = mode;
    button.innerHTML = ICONS[mode];
    button.setAttribute('aria-label', `Theme: ${LABEL[mode]} (tap to change)`);
    button.title = `Theme: ${LABEL[mode]}`;
    meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--card').trim() || '#ffffff');
  };
  button.addEventListener('click', () => {
    mode = NEXT[mode];
    try { if (mode === 'auto') localStorage.removeItem('sema-theme'); else localStorage.setItem('sema-theme', mode); } catch {}
    apply();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', apply);
  apply();
}
