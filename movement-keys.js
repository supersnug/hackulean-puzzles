(() => {
  const preference = "hackulean_movement_layout";
  const arrows = { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right" };
  const layouts = {
    wasd: { w: "up", a: "left", s: "down", d: "right" },
    esdf: { e: "up", s: "left", d: "down", f: "right" },
  };
  let layout = "wasd";
  try { if (sessionStorage.getItem(preference) === "esdf") layout = "esdf"; } catch (_) {}
  window.addEventListener("storage", event => {
    if (event.storageArea === sessionStorage && event.key === preference) {
      layout = event.newValue === "esdf" ? "esdf" : "wasd";
    }
  });

  const key = event => event.key.toLowerCase();
  const direction = key => arrows[key] ?? layouts[layout][key];

  function read(event, pressed = key(event)) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    if (!event.repeat) {
      const next = pressed === "e" || pressed === "f" ? "esdf"
        : pressed === "w" || pressed === "a" ? "wasd" : layout;
      if (layout !== next) {
        layout = next;
        try { sessionStorage.setItem(preference, layout); } catch (_) {}
      }
    }
    return direction(pressed);
  }

  function jumps(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return false;
    if (event.code === "Space" || event.code === "ArrowUp") return true;
    // The runners have always used physical key positions for jump controls.
    const pressed = /^Key[A-Z]$/.test(event.code) ? event.code.slice(3).toLowerCase() : key(event);
    return read(event, pressed) === "up";
  }

  window.HackuleanMovementKeys = Object.freeze({ key, direction, read, jumps });
})();
