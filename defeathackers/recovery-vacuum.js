(() => {
  const KEY = "hackulean_puzzle07_vacuum";
  const COLS = 96, ROWS = 80;

  function start({ layer, recovery, spiderMarkup }) {
    if (document.querySelector(".p7v-clean-stage")) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    const cleaned = new Set(Array.isArray(saved?.cleaned) ? saved.cleaned.filter(i => Number.isInteger(i) && i >= 0 && i < COLS * ROWS) : []);
    let complete = saved?.complete === true, previous = null, frame = 0, saveTimer = 0;
    const events = new AbortController();
    const canvas = document.createElement("canvas"); canvas.width = COLS; canvas.height = ROWS;
    const context = canvas.getContext("2d");
    const stage = document.createElement("div"); stage.className = "p7v-clean-stage"; stage.inert = true;
    stage.setAttribute("aria-label", "Uncovered Recovery interface");
    const surface = recovery.cloneNode(true);
    surface.classList.remove("p7c-final", "p7o-interface-glitched"); surface.classList.add("p7v-surface");
    const cleanTitle = surface.querySelector("#recovery-title");
    cleanTitle.classList.add("p7v-title");
    cleanTitle.innerHTML = '<span class="p7v-boot-title">FASTBOOT MODE</span><span class="p7v-screen-title">SCREEN</span>';
    // Use the existing geometry. No clean-state reflow or end-of-cleaning replacement.
    const sourceTitle = recovery.querySelector("#recovery-title");
    const firstButton = surface.querySelector("[data-recovery-button]");
    firstButton.classList.add("p7v-robot-tile");
    firstButton.replaceChildren();
    stage.append(surface);
    const robotSource = layer.querySelector(".p7o-fragment-1");
    const robot = robotSource.cloneNode(true); robot.classList.add("p7v-robot"); stage.append(robot);
    // Clones are visual only, and must not join the original layout/keyboard queries.
    stage.querySelectorAll("[id],[data-recovery-button],[data-recovery-action],[aria-labelledby],[tabindex]").forEach(node => {
      ["id", "data-recovery-button", "data-recovery-action", "aria-labelledby", "tabindex"].forEach(attr => node.removeAttribute(attr));
    });
    document.body.append(stage);
    const tool = document.createElement("div"); tool.className = "p7v-tool"; tool.setAttribute("aria-hidden", "true");
    tool.innerHTML = '<svg viewBox="0 0 150 120"><path class="p7v-hose" d="M103 66 C150 6 58 6 35 61"/><rect class="p7v-canister" x="83" y="48" width="49" height="49" rx="13"/><path class="p7v-stripe" d="M85 65 H130"/><circle cx="94" cy="99" r="8"/><circle cx="124" cy="99" r="8"/><path class="p7v-pipe" d="M35 61 22 88"/><path class="p7v-nozzle" d="M8 86 41 86 51 105 1 105Z"/><path class="p7v-light" d="M7 101 H44"/></svg>';
    const hint = document.createElement("div"); hint.className = "p7v-hint"; hint.textContent = "MOVE THE VACUUM TO SCRUB AWAY CORRUPTION";
    document.body.append(tool, hint);
    let targets = [];
    function save() {
      clearTimeout(saveTimer); saveTimer = 0;
      try { localStorage.setItem(KEY, JSON.stringify({ cleaned: [...cleaned], complete })); } catch (_) {}
    }
    function positionTool(x, y) { tool.style.left = `${x - 25}px`; tool.style.top = `${y - 101}px`; }
    function layout() {
      const titleRect = sourceTitle.getBoundingClientRect();
      cleanTitle.style.height = `${titleRect.height}px`;
      const font = parseFloat(getComputedStyle(sourceTitle).fontSize);
      cleanTitle.style.setProperty("--boot-font", `${Math.min(font, titleRect.width / 7.65)}px`);
      cleanTitle.style.setProperty("--screen-top", `${font * .9}px`);
      for (const [node, source] of [[robot, robotSource]]) {
        if (node.parentElement !== stage) continue;
        const rect = source.getBoundingClientRect();
        Object.assign(node.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
      }
      const bounds = [recovery.querySelector(".recovery-panel"), ...layer.querySelectorAll(".p7o-fragment,.p7c-code")].map(node => node.getBoundingClientRect());
      targets = [];
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const px = (x + .5) * innerWidth / COLS, py = (y + .5) * innerHeight / ROWS;
        if (bounds.some(r => px >= r.left - 18 && px <= r.right + 18 && py >= r.top - 18 && py <= r.bottom + 18)) targets.push(y * COLS + x);
      }
      previous = null; render();
    }
    function render() {
      frame = 0;
      context.clearRect(0, 0, COLS, ROWS); context.fillStyle = "#fff";
      if (complete) context.fillRect(0, 0, COLS, ROWS);
      else cleaned.forEach(index => context.fillRect(index % COLS, Math.floor(index / COLS), 1, 1));
      stage.style.maskImage = `url("${canvas.toDataURL()}")`;
      stage.dataset.cleaned = String(cleaned.size);
      stage.dataset.phase = complete ? "clean" : "cleaning";
    }
    function finish() {
      complete = true; render(); save(); tool.remove(); hint.remove();
      document.body.classList.remove("p7v-vacuum-active");
      window.HackuleanRecoveryRobot.start({ stage, robot, spiderMarkup });
    }
    function scrub(x, y) {
      const radius = 36, rx = radius * COLS / innerWidth, ry = radius * ROWS / innerHeight;
      const cx = x * COLS / innerWidth, cy = y * ROWS / innerHeight;
      for (let row = Math.max(0, Math.floor(cy - ry)); row < Math.min(ROWS, cy + ry + 1); row++) {
        for (let col = Math.max(0, Math.floor(cx - rx)); col < Math.min(COLS, cx + rx + 1); col++) {
          if (((col + .5 - cx) / rx) ** 2 + ((row + .5 - cy) / ry) ** 2 <= 1) cleaned.add(row * COLS + col);
        }
      }
    }
    function move(event) {
      if (complete || !event.isPrimary) return;
      if (event.cancelable) event.preventDefault();
      const point = { x: event.clientX, y: event.clientY }; positionTool(point.x, point.y);
      const from = previous || point, distance = Math.hypot(point.x - from.x, point.y - from.y);
      const steps = Math.max(1, Math.ceil(distance / 12));
      for (let i = 1; i <= steps; i++) scrub(from.x + (point.x - from.x) * i / steps, from.y + (point.y - from.y) * i / steps);
      previous = point;
      if (targets.length && targets.every(index => cleaned.has(index))) finish();
      else {
        if (!frame) frame = requestAnimationFrame(render);
        if (!saveTimer) saveTimer = setTimeout(save, 250);
      }
    }
    layout(); positionTool(innerWidth - 140, innerHeight - 45);
    if (complete) finish();
    else document.body.classList.add("p7v-vacuum-active");
    window.addEventListener("pointermove", move, { signal: events.signal, passive: false });
    window.addEventListener("pointerdown", move, { signal: events.signal, passive: false });
    window.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") previous = null; }, { signal: events.signal });
    document.addEventListener("pointerleave", () => { previous = null; }, { signal: events.signal });
    window.addEventListener("resize", layout, { signal: events.signal });
    window.addEventListener("pagehide", () => { save(); cancelAnimationFrame(frame); events.abort(); }, { once: true });
  }
  window.HackuleanRecoveryVacuum = Object.freeze({ start });
})();
