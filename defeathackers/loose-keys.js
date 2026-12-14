(() => {
  function start({ keys, positions, angles, storageKey }) {
    const layer = document.createElement("div"); layer.className = "pwc-loose-keys"; document.body.append(layer);
    const events = new AbortController();
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch (_) {}
    const floor = () => Math.max(0, innerHeight - 40);
    const clampX = x => Math.max(32, Math.min(Math.max(32, innerWidth - 32), x));
    const bodies = keys.map((key, i) => {
      const fraction = saved?.positions?.[i];
      const x = clampX(innerWidth * (Number.isFinite(fraction) ? Math.max(0, Math.min(1, fraction)) : positions[i] / 100));
      key.className = "pwc-key pwc-landed-key"; key.style.cssText = "";
      key.setAttribute("aria-label", `Emergency key ${i + 1}, draggable and uncollected`); key.setAttribute("role", "img");
      layer.append(key);
      return { key, x, y: floor(), velocity: 0, pointer: null, offsetX: 0, offsetY: 0, angle: angles[i] };
    });
    function paint(body) {
      body.key.style.left = `${body.x}px`; body.key.style.top = `${body.y}px`;
      body.key.style.transform = `translateX(-50%) rotate(${body.angle}deg)`;
    }
    function save() {
      try { localStorage.setItem(storageKey, JSON.stringify({ phase: "revealed", positions: bodies.map(body => body.x / Math.max(1, innerWidth)) })); } catch (_) {}
    }
    let frame = 0, last = 0;
    function tick(now) {
      const dt = Math.min((now - last) / 1000, .04); last = now; let moving = false;
      bodies.forEach(body => {
        if (body.key.classList.contains("plp-inserted") || body.pointer !== null || (body.y >= floor() && body.velocity === 0)) return;
        body.velocity += 1600 * dt; body.y += body.velocity * dt;
        if (body.y >= floor()) { body.y = floor(); body.velocity = body.velocity > 100 ? -body.velocity * .25 : 0; }
        paint(body); moving ||= body.velocity !== 0 || body.y < floor();
      });
      if (moving) frame = requestAnimationFrame(tick);
      else { frame = 0; save(); }
    }
    function fall() { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }
    bodies.forEach(body => {
      paint(body);
      body.key.addEventListener("pointerdown", event => {
        if (event.button !== 0 || body.pointer !== null || body.key.classList.contains("plp-inserted")) return;
        event.preventDefault(); body.pointer = event.pointerId; body.velocity = 0;
        body.offsetX = event.clientX - body.x; body.offsetY = event.clientY - body.y;
        body.key.setPointerCapture(event.pointerId); body.key.classList.add("pwc-grabbed");
      }, { signal: events.signal });
      body.key.addEventListener("pointermove", event => {
        if (event.pointerId !== body.pointer) return;
        body.x = clampX(event.clientX - body.offsetX); body.y = Math.max(14, Math.min(floor(), event.clientY - body.offsetY)); paint(body);
      }, { signal: events.signal });
      function release(event) {
        if (event.pointerId !== body.pointer) return;
        body.pointer = null; body.key.classList.remove("pwc-grabbed");
        if (body.key.hasPointerCapture(event.pointerId)) body.key.releasePointerCapture(event.pointerId);
        if (event.type === "pointerup" && window.HackuleanLockPortal?.tryInsert(body.key, Number(body.key.dataset.key), event.clientX, event.clientY)) { save(); return; }
        save(); fall();
      }
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => body.key.addEventListener(type, release, { signal: events.signal }));
    });
    let previousWidth = innerWidth;
    window.addEventListener("resize", () => {
      bodies.forEach(body => { if (body.key.classList.contains("plp-inserted")) return; body.x = clampX(body.x / Math.max(1, previousWidth) * innerWidth); if (body.pointer === null) { body.y = floor(); body.velocity = 0; } else body.y = Math.min(floor(), body.y); paint(body); });
      previousWidth = innerWidth; save();
    }, { signal: events.signal });
    window.addEventListener("pagehide", () => { save(); cancelAnimationFrame(frame); events.abort(); }, { once: true });
    save();
  }
  window.HackuleanLooseKeys = Object.freeze({ start });
})();
