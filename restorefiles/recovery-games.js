(() => {
  function circuits({ layer, onConnected, onComplete, isInteractive = () => true }) {
    const controls = new AbortController();
    const on = (node, type, fn) => node.addEventListener(type, fn, { signal: controls.signal });
    const panel = document.createElement("section"); panel.className = "rg-circuit-panel";
    panel.setAttribute("aria-label", "Recovery circuit repair");
    panel.innerHTML = '<h2>RECONNECT RECOVERY CIRCUITS</h2><p class="rg-circuit-status">Drag each wire to its matching terminal.</p><svg class="rg-wires" aria-hidden="true"></svg>';
    layer.append(panel);
    const labels = ["ROOT", "NET", "SHELL"], colors = ["#8affad", "#70cfff", "#ffd275"];
    const sources = [], sockets = [], wires = [], connected = new Set();
    let drag = null, selected = null, feedbackTimer = 0, finished = false;
    const feedback = panel.querySelector(".rg-circuit-status"), svg = panel.querySelector("svg");
    function point(node) {
      const r = node.getBoundingClientRect(), p = panel.getBoundingClientRect();
      return { x: r.left + r.width / 2 - p.left, y: r.top + r.height / 2 - p.top };
    }
    function draw(index, end) {
      const a = point(sources[index]);
      wires[index].setAttribute("d", `M ${a.x} ${a.y} C ${a.x + 65} ${a.y}, ${end.x - 65} ${end.y}, ${end.x} ${end.y}`);
    }
    function idleWire(index) { const a = point(sources[index]); draw(index, { x: a.x + 35, y: a.y + 12 }); }
    function restoreWires() { sources.forEach((_, i) => connected.has(i) ? draw(i, point(sockets[i])) : idleWire(i)); }
    function connect(index, socket) {
      if (!isInteractive() || finished || connected.has(index)) return;
      if (socket !== index) {
        idleWire(index); panel.classList.remove("rg-spark"); void panel.offsetWidth; panel.classList.add("rg-spark");
        feedback.textContent = "Connection rejected. Match the terminal labels.";
        clearTimeout(feedbackTimer); feedbackTimer = setTimeout(() => panel.classList.remove("rg-spark"), 450);
        return;
      }
      connected.add(index); draw(index, point(sockets[index]));
      sources[index].disabled = true; sockets[index].disabled = true;
      wires[index].classList.add("rg-wire-connected");
      onConnected(index); feedback.textContent = `CIRCUITS RESTORED ${connected.size}/3`;
      if (connected.size === 3) { finished = true; onComplete(); }
    }
    function release() {
      if (!drag) return;
      const previous = drag; drag = null;
      if (sources[previous.index].hasPointerCapture(previous.id)) sources[previous.index].releasePointerCapture(previous.id);
    }
    labels.forEach((label, i) => {
      const source = document.createElement("button"); source.type = "button"; source.className = "rg-port rg-source";
      source.textContent = `${label} ●`; source.dataset.circuitSource = i;
      source.style.top = `${110 + i * 85}px`; source.style.setProperty("--wire-color", colors[i]);
      source.setAttribute("aria-label", `Connect ${label} wire`); panel.append(source); sources[i] = source;
      const socket = document.createElement("button"); socket.type = "button"; socket.className = "rg-port rg-socket";
      socket.textContent = `○ ${label}`; socket.dataset.circuitSocket = i;
      socket.style.top = `${110 + [1, 2, 0][i] * 85}px`; socket.style.setProperty("--wire-color", colors[i]);
      socket.setAttribute("aria-label", `${label} terminal`); panel.append(socket); sockets[i] = socket;
      const wire = document.createElementNS("http://www.w3.org/2000/svg", "path"); wire.style.stroke = colors[i];
      svg.append(wire); wires[i] = wire;
      on(source, "pointerdown", event => {
        if (!isInteractive() || event.button !== 0 || finished || connected.has(i)) return;
        event.preventDefault(); selected = i; drag = { index: i, id: event.pointerId }; source.setPointerCapture(event.pointerId);
      });
      on(source, "lostpointercapture", () => { if (drag?.index === i) { idleWire(i); drag = null; } });
      on(source, "click", () => { if (isInteractive()) selected = i; });
      on(socket, "click", () => { if (selected !== null) { connect(selected, i); selected = null; } });
    });
    on(document, "pointermove", event => {
      if (!drag || event.pointerId !== drag.id) return;
      event.preventDefault(); const r = panel.getBoundingClientRect(); draw(drag.index, { x: event.clientX - r.left, y: event.clientY - r.top });
    });
    on(document, "pointerup", event => {
      if (!drag || event.pointerId !== drag.id) return;
      const index = drag.index;
      const socket = sockets.findIndex(node => { const r = node.getBoundingClientRect(); return event.clientX >= r.left - 8 && event.clientX <= r.right + 8 && event.clientY >= r.top - 8 && event.clientY <= r.bottom + 8; });
      release(); connect(index, socket); selected = null;
    });
    function cancel() { if (drag) { idleWire(drag.index); release(); } selected = null; }
    on(document, "pointercancel", cancel); on(window, "blur", cancel); on(window, "resize", restoreWires);
    restoreWires();
    const openingTimer = setTimeout(() => { panel.classList.add("rg-panel-opened"); restoreWires(); }, 650);
    return () => { release(); controls.abort(); clearTimeout(feedbackTimer); clearTimeout(openingTimer); panel.remove(); };
  }
  function fragments(layer, origin) {
    return Array.from({ length: 6 }, (_, i) => {
      const node = document.createElement("div"); node.className = "rg-fragment"; node.textContent = ["{ }", "</>", "01", "#_", "::", "[ ]"][i];
      node.dataset.fragment = i;
      const x = .18 + i % 3 * .32, y = .25 + Math.floor(i / 3) * .3;
      node.style.left = `${x * 100}%`; node.style.top = `${y * 100}%`;
      node.style.setProperty("--burst-x", `${origin.x - x * innerWidth}px`);
      node.style.setProperty("--burst-y", `${origin.y - y * innerHeight}px`);
      layer.append(node); return { node, x, y, collected: false };
    });
  }
  function recharge({ layer, buttons, spiderMarkup, shards, onProgress, onComplete, isInteractive = () => true }) {
    const controls = new AbortController();
    const on = (node, type, fn) => node.addEventListener(type, fn, { signal: controls.signal });
    const burst = shards || fragments(layer, { x: innerWidth / 2, y: innerHeight * .8 });
    let landed = Boolean(shards);
    function settleFragments() { landed = true; burst.forEach(shard => { shard.node.style.animation = "none"; }); }
    const burstTimer = shards ? null : setTimeout(settleFragments, 2200);
    if (shards) settleFragments();
    const spiders = [];
    let pointer = null, last = 0, frame = 0, grace = shards ? 1400 : 2400, score = 0, finished = false;
    const flash = document.createElement("div"); flash.className = "rg-recharge-hit"; layer.append(flash);
    let flashTime = 0;
    for (let i = 0; i < 12; i++) {
      const r = buttons[i % 3].getBoundingClientRect();
      const node = document.createElement("div"); node.className = "sa-spider rg-recharge-spider rf-game-entering"; node.innerHTML = spiderMarkup; node.dataset.rechargeSpider = i;
      layer.append(node);
      const angle = (i + .5) * Math.PI * 2 / 12;
      spiders.push({ node, x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(angle) * 80, vy: Math.sin(angle) * 80, dead: false });
    }
    function put(spider) { spider.node.style.left = `${spider.x}px`; spider.node.style.top = `${spider.y}px`; }
    spiders.forEach(put); onProgress(0, false);
    function retry() {
      score = 0; grace = 1600; flashTime = 450; flash.classList.add("rg-hit-visible");
      burst.forEach(shard => { shard.collected = false; shard.node.hidden = false; shard.node.classList.remove("rg-fragment-collected"); });
      onProgress(0, true);
    }
    function tick(now) {
      const dt = last ? Math.min(40, now - last) : 0; last = now;
      if (!document.hidden && pointer && isInteractive()) {
        grace = Math.max(0, grace - dt); flashTime = Math.max(0, flashTime - dt);
        if (!flashTime) flash.classList.remove("rg-hit-visible");
        for (const spider of spiders) {
          spider.x += spider.vx * dt / 1000; spider.y += spider.vy * dt / 1000;
          if (spider.x < 25 || spider.x > innerWidth - 25) { spider.vx *= -1; spider.x = Math.max(25, Math.min(innerWidth - 25, spider.x)); }
          if (spider.y < 60 || spider.y > innerHeight - 30) { spider.vy *= -1; spider.y = Math.max(60, Math.min(innerHeight - 30, spider.y)); }
          put(spider);
        }
        if (!grace && spiders.some(spider => Math.hypot(pointer.x - spider.x, pointer.y - spider.y) < 26)) retry();
        else if (landed) for (const shard of burst) {
          if (!shard.collected && Math.hypot(pointer.x - shard.x * innerWidth, pointer.y - shard.y * innerHeight) < 25) {
            shard.collected = true; shard.node.hidden = true; score++; onProgress(score, false);
            if (score === 6) { finished = true; controls.abort(); flash.remove(); burst.forEach(entry => entry.node.remove()); onComplete(spiders); return; }
          }
        }
      }
      frame = requestAnimationFrame(tick);
    }
    on(document, "pointermove", event => { pointer = { x: event.clientX, y: event.clientY }; });
    on(document, "pointerdown", event => { pointer = { x: event.clientX, y: event.clientY }; });
    on(document, "pointerup", event => { if (event.pointerType !== "mouse") pointer = null; });
    on(document, "pointerout", event => { if (!event.relatedTarget) pointer = null; });
    on(document, "pointercancel", () => { pointer = null; }); on(window, "blur", () => { pointer = null; });
    frame = requestAnimationFrame(tick);
    return () => { controls.abort(); cancelAnimationFrame(frame); clearTimeout(burstTimer); flash.remove(); burst.forEach(shard => shard.node.remove()); if (!finished) spiders.forEach(spider => spider.node.remove()); };
  }
  window.HackuleanRecoveryGames = Object.freeze({ circuits, fragments, recharge });
})();
