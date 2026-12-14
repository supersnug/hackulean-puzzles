(() => {
  const KEY = "hackulean_puzzle03_breakout";
  const phases = ["select", "panic", "exposed", "cleared"];
  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      if (data && phases.includes(data.phase)) return {
        phase: data.phase,
        fallen: Array.isArray(data.fallen) ? [...new Set(data.fallen.filter(n => Number.isInteger(n) && n >= 0 && n < 4))] : [],
        holes: Array.isArray(data.holes) ? data.holes.filter(r => r && [r.x,r.y,r.w,r.h].every(Number.isFinite) && r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0 && r.x + r.w <= 1.001 && r.y + r.h <= 1.001).slice(0, 40) : [],
        corrupted: Array.isArray(data.corrupted) ? data.corrupted.filter(id => /^(part|screw)-\d+$/.test(id)).slice(0, 40) : [],
        broken: Array.isArray(data.broken) ? data.broken.filter(id => /^part-\d+$/.test(id)).slice(0, 40) : [],
      };
    } catch (_) {}
    return null;
  }
  function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} }
  function run(context, state, transition) {
    const { shell, screen, underlay, hole, fastbootMarkup, spiderMarkup } = context;
    const controls = new AbortController();
    const timers = new Set();
    const later = (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); if (!controls.signal.aborted) fn(); }, ms);
      timers.add(id);
      return id;
    };
    const on = (node, name, fn) => node.addEventListener(name, fn, { signal: controls.signal });
    const downloads = underlay.querySelector(".sa-downloads");
    const oldPrompt = underlay.querySelector(".recovery-prompt");
    let targets = [];
    let selected = null;
    let selectionBag = [];
    let spider = null;
    let punching = false;
    let stopped = false;
    let terminalOpen = false;
    let deletionStarted = false;
    let deletedAt = null;
    let assemblyFrame = 0;
    let motionFrame = 0;
    let debrisCount = 0;
    const selector = document.createElement("div");
    selector.className = "sb-selection";
    selector.setAttribute("aria-hidden", "true");
    shell.append(selector);
    const area = node => {
      const r = node.getBoundingClientRect();
      return { x: Math.max(0, r.left) / innerWidth, y: Math.max(0, r.top) / innerHeight,
        w: Math.min(r.width, innerWidth - Math.max(0,r.left)) / innerWidth, h: Math.min(r.height, innerHeight - Math.max(0,r.top)) / innerHeight };
    };
    function damageMask(includeFallen = true) {
      const holes = [hole, ...state.holes].filter(Boolean);
      if (includeFallen) state.fallen.forEach(index => holes.push({ x: index % 2 / 2, y: Math.floor(index / 2) / 2, w: .5, h: .5 }));
      const cuts = holes.map(r => `<rect x="${r.x * 1000}" y="${r.y * 1000}" width="${r.w * 1000}" height="${r.h * 1000}" fill="black"/>`).join("");
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs><mask id="cut"><rect width="1000" height="1000" fill="white"/>${cuts}</mask></defs><rect width="1000" height="1000" fill="white" mask="url(#cut)"/></svg>`;
      return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    }
    function updateMask() {
      screen.style.clipPath = "none";
      screen.style.maskImage = damageMask();
      screen.style.maskSize = "100% 100%";
    }
    function selectionPosition() {
      selector.dataset.target = selected?.id || "hole";
      if (state.phase === "exposed" || state.phase === "cleared") { selector.hidden = true; return; }
      const rect = selected?.element.isConnected ? area(selected.element) : hole;
      if (!rect) { selector.hidden = true; return; }
      selector.hidden = false;
      Object.assign(selector.style, { left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` });
    }
    function isAvailable(target) {
      if (!target.element.isConnected || state.broken.includes(target.id)) return false;
      if (target.screw !== undefined) return !state.fallen.includes(target.screw);
      const r = area(target.element);
      if (r.w <= 0 || r.h <= 0) return false;
      const x = r.x + r.w / 2, y = r.y + r.h / 2;
      if ([hole, ...state.holes].filter(Boolean).some(cut => x >= cut.x && x <= cut.x + cut.w && y >= cut.y && y <= cut.y + cut.h)) return false;
      const quadrant = (x >= .5 ? 1 : 0) + (y >= .5 ? 2 : 0);
      return !state.fallen.includes(quadrant);
    }
    function randomSelection() {
      const available = targets.filter(isAvailable);
      selectionBag = selectionBag.filter(item => available.includes(item) && item !== selected);
      if (!selectionBag.length) selectionBag = available.filter(item => item !== selected);
      if (!selectionBag.length) return;
      selected = selectionBag.splice(Math.floor(Math.random() * selectionBag.length), 1)[0];
      selectionPosition();
    }
    function moveSpider(x, y, duration = 140) {
      spider.style.transition = `left ${duration}ms linear, top ${duration}ms linear`;
      spider.style.left = `${x}px`; spider.style.top = `${y}px`;
    }
    function createSpider() {
      if (spider) return;
      spider = document.createElement("div");
      spider.className = "sa-spider sb-panicked-spider";
      spider.innerHTML = `${spiderMarkup}<span class="sb-spider-target" hidden><b>spider</b></span>`;
      shell.append(spider);
      moveSpider(innerWidth + 90, innerHeight / 2, 0);
      later(roam, 50);
    }
    function roam() {
      if (stopped) return;
      if (!punching) moveSpider(40 + Math.random() * Math.max(1, innerWidth - 80), 40 + Math.random() * Math.max(1, innerHeight - 80));
      later(roam, 160);
    }
    function fragment(index, screw, trying = false) {
      const piece = document.createElement("div");
      piece.className = `sa-piece sa-piece-${index} sb-loose-piece`;
      piece.innerHTML = fastbootMarkup;
      piece.querySelector(".sa-fastboot").style.maskImage = damageMask(false);
      piece.querySelector(".sa-fastboot").style.maskSize = "100% 100%";
      if (screw) {
        const copy = screw.cloneNode(true);
        copy.className = "sa-screw sb-fragment-screw";
        Object.assign(copy.style, { left: index % 2 ? "auto" : "16px", right: index % 2 ? "16px" : "auto", top: index < 2 ? "16px" : "auto", bottom: index < 2 ? "auto" : "16px" });
        piece.append(copy);
      }
      if (trying) piece.classList.add("sb-rebuild-piece");
      shell.append(piece);
      return piece;
    }
    function hit(target) {
      target.element.classList.remove("sb-corrupted");
      state.corrupted = state.corrupted.filter(id => id !== target.id);
      if (target.screw !== undefined) {
        const index = target.screw;
        const piece = fragment(index, target.element);
        target.element.remove();
        state.fallen.push(index);
        piece.classList.add("sb-piece-falling");
        later(() => piece.remove(), 1500);
      } else {
        const rect = area(target.element);
        const bounds = target.element.getBoundingClientRect();
        const style = getComputedStyle(target.element);
        const debris = document.createElement("div");
        debris.className = "sb-falling-part";
        debris.textContent = target.element.textContent;
        Object.assign(debris.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px`, font: style.font, color: style.color, padding: style.padding });
        shell.append(debris);
        later(() => debris.remove(), 1500);
        if (rect.w > 0 && rect.h > 0) state.holes.push(rect);
        state.broken.push(target.id);
        target.element.classList.add("sb-punched");
      }
      if (selected === target) selected = null;
      updateMask();
      selectionPosition();
      if (state.fallen.length === 4) {
        state.phase = "exposed";
        state.corrupted = [];
        showExposed();
      }
      save(state);
    }
    function punchNext() {
      if (stopped || state.phase !== "panic") return;
      const candidates = targets.filter(target => state.corrupted.includes(target.id) && isAvailable(target));
      if (!candidates.length) { later(punchNext, 350); return; }
      const target = candidates[Math.floor(Math.random() * candidates.length)];
      punching = true;
      const r = target.element.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      moveSpider(Math.max(35, Math.min(innerWidth - 35, x - 55)), y, 280);
      later(() => {
        moveSpider(x, y, 110);
        later(() => {
          if (isAvailable(target)) hit(target);
          spider.classList.add("sa-punching");
          later(() => { spider.classList.remove("sa-punching"); punching = false; punchNext(); }, 240);
        }, 110);
      }, 280);
    }
    function corruptSelection() {
      if (!selected || !isAvailable(selected)) return;
      if (!state.corrupted.includes(selected.id)) state.corrupted.push(selected.id);
      selected.element.classList.add("sb-corrupted");
      if (state.phase === "select") {
        state.phase = "panic";
        createSpider();
        later(punchNext, 600);
      }
      save(state);
    }
    function overlap(a, b) { return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
    let promptButton = null;
    function updatePrompt() {
      if (terminalOpen || !promptButton || stopped) return;
      const r = oldPrompt.getBoundingClientRect();
      const covered = [...downloads.children].some(button => overlap(button.getBoundingClientRect(), r));
      promptButton.hidden = covered;
      Object.assign(promptButton.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${Math.max(r.height, 30)}px` });
    }
    function pushDownload(done) {
      if (stopped || state.phase !== "exposed") return;
      const prompt = oldPrompt.getBoundingClientRect();
      const buttons = [...downloads.children];
      const blockers = buttons.filter(button => overlap(button.getBoundingClientRect(), prompt));
      const choices = blockers.length ? blockers : buttons;
      if (!choices.length) { done(); return; }
      const button = choices[Math.floor(Math.random() * choices.length)];
      const r = button.getBoundingClientRect();
      let dx = 0, dy = 0;
      if (blockers.includes(button)) {
        const up = prompt.top - r.bottom - 30;
        const down = prompt.bottom - r.top + 30;
        dy = r.bottom + down < innerHeight && Math.abs(down) < Math.abs(up) ? down : up;
      } else {
        for (let attempt = 0; attempt < 50; attempt++) {
          dx = (Math.random() - .5) * 260;
          dy = (Math.random() - .5) * 180;
          const dest = { left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy };
          if (dest.left >= 0 && dest.right <= innerWidth && dest.top >= 0 && dest.bottom <= innerHeight && !overlap(dest, prompt) && Math.hypot(dx,dy) > 50) break;
          dx = 0; dy = 0;
        }
      }
      const distance = Math.hypot(dx,dy);
      if (!distance) { later(done, 200); return; }
      const nx = dx / distance, ny = dy / distance;
      const edge = Math.min(Math.abs(nx) > .001 ? r.width / 2 / Math.abs(nx) : Infinity, Math.abs(ny) > .001 ? r.height / 2 / Math.abs(ny) : Infinity);
      const contact = { x: r.left + r.width / 2 - nx * (edge + 22), y: r.top + r.height / 2 - ny * (edge + 22) };
      punching = true;
      moveSpider(contact.x, contact.y, 350);
      later(() => {
        if (stopped) return;
        const left = parseFloat(getComputedStyle(button).left), top = parseFloat(getComputedStyle(button).top);
        button.style.transition = "none";
        spider.style.transition = "none";
        spider.classList.add("sb-pushing");
        button.dataset.spiderPushing = "true";
        const started = performance.now();
        const duration = Math.max(550, Math.min(1100, distance * 4));
        function push(now) {
          if (stopped) return;
          const progress = Math.min(1, (now - started) / duration);
          button.style.left = `${left + dx * progress}px`; button.style.top = `${top + dy * progress}px`;
          spider.style.left = `${contact.x + dx * progress}px`; spider.style.top = `${contact.y + dy * progress}px`;
          if (progress < 1) motionFrame = requestAnimationFrame(push);
          else {
            delete button.dataset.spiderPushing;
            spider.classList.remove("sb-pushing");
            punching = false;
            updatePrompt();
            done();
          }
        }
        motionFrame = requestAnimationFrame(push);
      }, 350);
    }
    function rebuildAttempt() {
      if (stopped || state.phase !== "exposed") return;
      if (debrisCount < 2) {
        const index = Math.floor(Math.random() * 4);
        const piece = fragment(index, null, true);
        debrisCount++;
        punching = true;
        const grip = { x: innerWidth / 2 + (index % 2 ? 28 : -28), y: innerHeight / 2 + (index < 2 ? -28 : 28) };
        moveSpider(grip.x, innerHeight + 80, 120);
        later(() => moveSpider(grip.x, grip.y, 550), 130);
        later(() => { punching = false; }, 1050);
        later(() => {
          piece.remove(); debrisCount--;
          pushDownload(() => pushDownload(() => later(rebuildAttempt, 350)));
        }, 1700);
      }
    }
    function showExposed() {
      shell.dataset.screen = "breakout-exposed";
      selector.hidden = true;
      screen.style.pointerEvents = "none";
      if (!promptButton) {
        promptButton = document.createElement("button");
        promptButton.type = "button";
        promptButton.className = "sb-terminal-trigger";
        promptButton.textContent = oldPrompt.textContent;
        promptButton.setAttribute("aria-label", "Open recovery terminal");
        promptButton.hidden = true;
        shell.append(promptButton);
        on(promptButton, "click", openTerminal);
      }
      createSpider();
      later(rebuildAttempt, 900);
      later(updatePrompt, 100);
    }
    function openTerminal() {
      if (terminalOpen || promptButton.hidden) return;
      terminalOpen = true;
      promptButton.hidden = true;
      const terminal = document.createElement("form");
      terminal.className = "sb-terminal";
      terminal.autocomplete = "off";
      terminal.innerHTML = '<p>Use <code>delete &lt;target&gt;</code> to remove an object.</p><label>root@recovery-node-03:~# <input aria-label="Recovery command" spellcheck="false" autocomplete="off"></label><p class="sb-terminal-feedback" role="status"></p>';
      shell.append(terminal);
      const input = terminal.querySelector("input");
      const target = spider.querySelector(".sb-spider-target");
      on(input, "input", () => { target.hidden = !/^delete(?:\s|$)/.test(input.value.trim()); });
      on(terminal, "submit", event => {
        event.preventDefault();
        if (deletionStarted) return;
        const command = input.value.trim().replace(/\s+/g, " ");
        if (command === "delete spider") { deletionStarted = true; input.disabled = true; deleteSpider(terminal); }
        else terminal.querySelector(".sb-terminal-feedback").textContent = command === "delete" ? "Specify a target: delete <target>" : "Unknown command. Use delete <target>.";
      });
      input.focus();
    }
    function clearedRecovery() {
      stopped = true;
      shell.dataset.screen = "cleared-recovery";
      screen.remove();
      selector.remove();
      spider?.remove();
      downloads.remove();
      shell.querySelectorAll(".sa-screw, .sb-loose-piece, .sb-falling-part, .sb-terminal, .sb-terminal-trigger, .sb-wave").forEach(node => node.remove());
      oldPrompt.removeAttribute("role"); oldPrompt.removeAttribute("tabindex");
      underlay.querySelectorAll("button,input").forEach(button => { button.disabled = true; });
      state.phase = "cleared";
      state.fallen = [0,1,2,3];
      save(state);
      window.HackuleanSpiderMachine.start({ shell, underlay, spiderMarkup, delay: deletedAt === null ? 0 : Math.max(0, 5000 - (performance.now() - deletedAt)) });
    }
    function deleteSpider(terminal) {
      stopped = true;
      cancelAnimationFrame(motionFrame);
      state.phase = "cleared";
      save(state);
      shell.querySelectorAll(".sb-loose-piece").forEach(piece => piece.remove());
      const rect = spider.getBoundingClientRect();
      const point = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      spider.style.transition = "none";
      spider.style.left = `${point.x}px`; spider.style.top = `${point.y}px`;
      spider.classList.add("sb-exploding");
      terminal.querySelector(".sb-terminal-feedback").textContent = "Deleting target...";
      later(() => {
        spider.remove();
        deletedAt = performance.now();
        const wave = document.createElement("div");
        wave.className = "sb-wave";
        wave.style.left = `${point.x}px`; wave.style.top = `${point.y}px`;
        shell.append(wave);
        const maxRadius = Math.hypot(innerWidth, innerHeight);
        const started = performance.now();
        function sweep(now) {
          const progress = Math.min(1, (now - started) / 2200);
          const radius = maxRadius * progress;
          wave.style.width = wave.style.height = `${radius * 2}px`;
          [...downloads.children].forEach(button => {
            const b = button.getBoundingClientRect();
            if (Math.hypot(b.left + b.width / 2 - point.x, b.top + b.height / 2 - point.y) <= radius) button.remove();
          });
          if (progress < 1) assemblyFrame = requestAnimationFrame(sweep);
          else clearedRecovery();
        }
        assemblyFrame = requestAnimationFrame(sweep);
      }, 600);
    }
    function showFastboot() {
      shell.dataset.screen = "breakout-fastboot";
      screen.innerHTML = fastbootMarkup;
      screen.inert = true;
      screen.querySelectorAll("h1, section > p, dt, dd, .sa-options > div, .sa-error-log").forEach((element, index) => {
        targets.push({ id: `part-${index}`, element });
      });
      for (let index = 0; index < 4; index++) {
        const element = shell.querySelector(`.sa-corner-${index}`);
        if (state.fallen.includes(index)) element?.remove();
        else if (element) targets.push({ id: `screw-${index}`, element, screw: index });
      }
      targets.forEach(target => {
        target.element.dataset.breakoutTarget = target.id;
        if (state.corrupted.includes(target.id)) target.element.classList.add("sb-corrupted");
      });
      updateMask();
      selectionPosition();
      if (state.phase === "panic") { createSpider(); later(punchNext, 600); }
      if (state.phase === "exposed" || state.fallen.length === 4) { state.phase = "exposed"; showExposed(); }
    }
    on(document, "keydown", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || terminalOpen || stopped) return;
      if (!["ArrowUp","ArrowDown","Enter"].includes(event.key)) return;
      event.preventDefault();
      if (shell.dataset.screen === "transition" || event.repeat || state.phase === "exposed") return;
      if (event.key === "ArrowUp") randomSelection();
      if (event.key === "Enter") corruptSelection();
    });
    on(window, "resize", () => { updateMask(); selectionPosition(); updatePrompt(); });
    on(window, "pagehide", () => {
      stopped = true;
      timers.forEach(id => clearTimeout(id));
      cancelAnimationFrame(assemblyFrame);
      cancelAnimationFrame(motionFrame);
      controls.abort();
    });
    window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
    if (state.phase === "cleared") clearedRecovery();
    else if (transition) {
      screen.replaceChildren();
      shell.dataset.screen = "transition";
      updateMask();
      selectionPosition();
      later(showFastboot, 1000);
    } else showFastboot();
  }
  function begin(context) {
    const state = { phase: "select", fallen: [], holes: [], corrupted: [], broken: [] };
    save(state);
    run(context, state, true);
  }
  function resume(context) {
    const state = read();
    if (!state) return false;
    run(context, state, false);
    return true;
  }
  window.HackuleanSpiderBreakout = Object.freeze({ begin, resume });
})();
