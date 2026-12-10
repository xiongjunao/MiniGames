// Store the user's sound-effects preference and pause effects in the background.
window.GS_AUDIO = (() => {
  const storageKey = 'heidian-c2:audio:sfx';
  let pageActive = true;

  function readMute() {
    try {
      return window.localStorage.getItem(storageKey) === 'muted';
    } catch {
      return false;
    }
  }

  function writeMute(muted) {
    try {
      window.localStorage.setItem(storageKey, muted ? 'muted' : 'playing');
    } catch {
      // If storage is unavailable, the setting lasts for this page.
    }
  }

  function visible() {
    return pageActive && !document.hidden;
  }

  function unlock(event) {
    if (!event.isTrusted) return;
    if (event.type === 'keydown' && (event.repeat || event.metaKey || event.ctrlKey || event.altKey ||
        ['Escape', 'Tab', 'Shift', 'Control', 'Alt'].includes(event.key))) return;
    window.GS_DATA?.sfx.ensure();
  }

  function refreshVisibility() {
    window.GS_DATA?.sfx.setPageActive(visible());
  }

  document.addEventListener('click', unlock, true);
  document.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', refreshVisibility);
  window.addEventListener('pagehide', () => {
    pageActive = false;
    refreshVisibility();
  });
  window.addEventListener('pageshow', () => {
    pageActive = true;
    refreshVisibility();
  });

  return { readMute, writeMute, visible };
})();
