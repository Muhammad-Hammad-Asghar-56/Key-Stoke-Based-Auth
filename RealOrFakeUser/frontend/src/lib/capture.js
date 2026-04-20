export function createCapture() {
  const events = [];
  const now = () => performance.now();

  function push(type, e) {
    if (e && (e.isComposing || e.repeat)) return;
    const obj = { type, t: now() };
    if (e?.code) obj.code = e.code;
    events.push(obj);
  }

  return {
    events,
    onKeyDown: (e) => push("down", e),
    onKeyUp: (e) => push("up", e),
    onPaste: () => push("paste"),
    reset: () => {
      events.length = 0;
    }
  };
}

