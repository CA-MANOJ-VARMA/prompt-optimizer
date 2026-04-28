export function encodeStateToUrl(state) {
  try {
    const json    = JSON.stringify(state);
    const encoded = btoa(unescape(encodeURIComponent(json)));
    return `${window.location.href.split('#')[0]}#s=${encoded}`;
  } catch {
    return null;
  }
}

export function decodeStateFromUrl() {
  try {
    const m = window.location.hash.match(/[#&]s=([^&]*)/);
    if (!m) return null;
    return JSON.parse(decodeURIComponent(escape(atob(m[1]))));
  } catch {
    return null;
  }
}

export function clearShareHash() {
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
}
