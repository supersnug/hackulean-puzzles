(() => {
  const KEY = "hackulean_puzzle07_recovery_overlap";
  const spiderMarkup = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3"><path d="M26 25 12 12 4 22M25 30 9 25 2 35M25 36 10 42 4 53M27 42 19 53 20 62M38 25 52 12 60 22M39 30 55 25 62 35M39 36 54 42 60 53M37 42 45 53 44 62"/></g><ellipse cx="32" cy="36" rx="11" ry="16" fill="currentColor"/><circle cx="32" cy="18" r="8" fill="currentColor"/><circle cx="29" cy="16" r="2" fill="#000"/><circle cx="35" cy="16" r="2" fill="#000"/></svg>';
  const commands = [
    "root@recovery:~# attach --display recovery-screen",
    "inject fastboot.title --overlay",
    "inject fastboot.robot --ignore-layout",
    "mount recovery.header --force-overlap",
    "inject recovery.options --locked",
    "patch bootloader.status --corrupted",
    "freeze render.layers --persist",
    "[render] Override installed. Process halted.",
  ];
  function start() {
    if (document.querySelector(".p7o-layer")) return;
    let completed = false;
    try { completed = JSON.parse(localStorage.getItem(KEY))?.phase === "overlapped"; } catch (_) {}
    const layer = document.createElement("div"); layer.className = "p7o-layer"; layer.inert = true;
    document.body.append(layer);
    const rebuild = document.getElementById("rebuild-viewer-button"), shell = document.getElementById("emergency-shell-button");
    const title = document.getElementById("recovery-title");
    const timers = new Set(), controls = new AbortController();
    let spider = null, terminal = null, rig = null, terminalPoint = null, tears = null;
    const fragments = [];
    function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
    function phase(value) { layer.dataset.phase = value; }
    function put(node, point) { node.style.left = `${point.x}px`; node.style.top = `${point.y}px`; }
    function center(node) { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function terminalLayout() {
      const width = Math.min(520, innerWidth - 32), height = Math.min(185, innerHeight * .28);
      terminalPoint = { x: (innerWidth - width) / 2, y: innerHeight - height - 18, width, height };
      Object.assign(terminal.style, { left: `${terminalPoint.x}px`, top: `${terminalPoint.y}px`, width: `${width}px`, height: `${height}px` });
    }
    function makeTerminal() {
      terminal = document.createElement("section"); terminal.className = "p7o-terminal";
      terminal.setAttribute("aria-label", "Injected emergency terminal");
      terminal.innerHTML = '<header>EMERGENCY SHELL // ROOT</header><div class="p7o-output"></div>';
      layer.append(terminal); terminalLayout();
    }
    function print(text) {
      const line = document.createElement("div"); line.textContent = text;
      const output = terminal.querySelector(".p7o-output"); output.append(line); output.scrollTop = output.scrollHeight;
    }
    const markup = [
      '<h2 class="p7o-fastboot-title">FASTBOOT MODE</h2>',
      '<div class="p7o-robot" aria-hidden="true"><div class="p7o-robot-head">× ×</div><div class="p7o-robot-body">!</div></div>',
      '<div class="p7o-recovery-heading">HacKulean Recovery</div>',
      '<div class="p7o-recovery-menu"><div>Reboot system now</div><div>Reboot to bootloader</div><div>Apply update from ADB</div><div>Wipe data/factory reset</div><div>Power off</div></div>',
      '<div class="p7o-fastboot-details">PRODUCT: hackulean-network<br>SECURE BOOT: FAILED<br>SYSTEM STATE: CORRUPTED<br><b>START</b>　RECOVERY MODE</div>',
    ];
    function placeFragments() {
      const r = title.getBoundingClientRect(), panel = document.querySelector(".recovery-panel").getBoundingClientRect();
      const zone = document.getElementById("recovery-buttons").getBoundingClientRect();
      const slots = [...document.querySelectorAll("[data-recovery-button]")].map(node => node.getBoundingClientRect());
      const eyebrow = document.querySelector(".recovery-panel > p").getBoundingClientRect();
      const positions = [
        { x: r.left, y: r.top },
        { x: slots[0].left + 7, y: slots[0].top - 7 },
        { x: r.left + 5, y: r.top + r.height * .46 },
        { x: zone.left, y: zone.top },
        { x: eyebrow.left, y: eyebrow.top - 5 },
      ];
      fragments.forEach((node, i) => {
        if (!node) return;
        put(node, positions[i]);
        node.style.width = `${i === 3 ? zone.width : i === 1 ? Math.min(110, slots[0].width * .5) : r.width}px`;
        if (i === 0) { node.style.height = `${r.height + 8}px`; node.style.setProperty("--title-size", getComputedStyle(title).fontSize); }
        if (i === 1) node.style.height = `${Math.min(145, slots[0].height + 12)}px`;
        if (i === 3) {
          node.style.height = `${zone.height}px`;
          [...node.querySelectorAll(".p7o-recovery-menu > div")].forEach((row, index) => {
            const slot = slots[[0, 1, 1, 2, 2][index]];
            const offset = index === 0 ? 0 : index % 2 ? -12 : 12;
            Object.assign(row.style, { left: `${slot.left - zone.left + 12}px`, top: `${slot.top - zone.top + slot.height / 2 - 10 + offset}px`, width: `${slot.width - 24}px` });
          });
        }
      });
      if (tears) Object.assign(tears.style, { left: `${panel.left}px`, top: `${panel.top}px`, width: `${panel.width}px`, height: `${panel.height}px` });
    }
    function fragment(index) {
      if (fragments[index]) return;
      const node = document.createElement("div"); node.className = `p7o-fragment p7o-fragment-${index}`; node.innerHTML = markup[index];
      if (index === 0 || index === 2) {
        const ghost = node.firstElementChild.cloneNode(true); ghost.classList.add("p7o-text-echo"); ghost.setAttribute("aria-hidden", "true"); node.append(ghost);
      }
      if (!tears) {
        tears = document.createElement("div"); tears.className = "p7o-buffer-tears"; tears.setAttribute("aria-hidden", "true"); layer.append(tears);
        document.getElementById("recovery-screen").classList.add("p7o-interface-glitched");
      }
      fragments[index] = node; layer.append(node); placeFragments();
    }
    function finish() {
      spider?.remove(); phase("overlapped"); terminal.dataset.running = "false";
      try { localStorage.setItem(KEY, JSON.stringify({ phase: "overlapped" })); } catch (_) {}
      window.HackuleanRecoveryCritical.start({ layer, terminal, spiderMarkup });
    }
    function hack() {
      phase("hacking"); terminal.dataset.running = "true";
      let index = 0;
      function command() {
        print(commands[index]);
        if (index >= 1 && index <= 5) fragment(index - 1);
        index++;
        if (index < commands.length) later(command, 800);
        else {
          terminal.dataset.running = "false"; phase("departing");
          spider.classList.remove("p7o-gripping"); spider.style.transition = "left 1.4s linear, top 1.4s linear";
          put(spider, { x: innerWidth + 80, y: innerHeight * .56 });
          later(finish, 1500);
        }
      }
      command();
    }
    function pullTerminal() {
      phase("pulling"); makeTerminal();
      const source = shell.getBoundingClientRect();
      const grip = { x: terminalPoint.x + terminalPoint.width / 2, y: terminalPoint.y - 34 };
      rig = document.createElement("div"); rig.className = "p7o-pull-rig";
      rig.style.setProperty("--pull-x", `${source.left + source.width / 2 - grip.x}px`);
      rig.style.setProperty("--pull-y", `${source.top - 34 - grip.y}px`);
      const grips = document.createElement("div"); grips.className = "p7o-grips";
      grips.innerHTML = '<svg viewBox="0 0 100 50" aria-hidden="true"><path d="M32 14 Q24 32 24 48 L35 48 M68 14 Q76 32 76 48 L65 48"/></svg>';
      put(grips, { x: grip.x - 50, y: terminalPoint.y - 48 });
      spider.style.transition = "none"; put(spider, grip); spider.classList.add("p7o-gripping");
      terminal.classList.add("p7o-terminal-emerging");
      rig.append(terminal, grips, spider); layer.append(rig);
      later(() => {
        rig.style.animation = "none";
        layer.append(terminal, spider); terminal.classList.remove("p7o-terminal-emerging");
        rig.remove(); rig = null; spider.classList.remove("p7o-gripping"); terminalLayout();
        put(spider, { x: terminalPoint.x + terminalPoint.width / 2, y: terminalPoint.y - 34 });
        later(hack, 600);
      }, 2800);
    }
    function reveal() {
      phase("revealing");
      const r = rebuild.getBoundingClientRect(), style = getComputedStyle(rebuild);
      spider = document.createElement("div"); spider.className = "p7o-spider"; spider.innerHTML = spiderMarkup;
      put(spider, center(rebuild)); layer.append(spider);
      const cover = rebuild.cloneNode(true); cover.removeAttribute("id"); cover.className = "p7o-falling-button";
      Object.assign(cover.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, font: style.font, color: style.color, background: style.background, border: style.border, padding: style.padding, letterSpacing: style.letterSpacing });
      layer.append(cover); rebuild.style.visibility = "hidden";
      later(() => cover.remove(), 1500);
      later(() => {
        phase("retrieving"); const rect = shell.getBoundingClientRect();
        spider.style.transition = "left 1.2s linear, top 1.2s linear";
        put(spider, { x: rect.left + rect.width / 2, y: rect.top - 34 });
      }, 1900);
      later(pullTerminal, 3500);
    }
    window.addEventListener("resize", () => { if (terminal && !rig) terminalLayout(); placeFragments(); }, { signal: controls.signal });
    window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); controls.abort(); }, { signal: controls.signal });
    if (completed) {
      rebuild.style.visibility = "hidden"; makeTerminal(); commands.forEach(print); markup.forEach((_, index) => fragment(index));
      fragments.forEach(node => node.classList.add("p7o-restored")); terminal.dataset.running = "false"; phase("overlapped");
      window.HackuleanRecoveryCritical.start({ layer, terminal, spiderMarkup });
    } else { phase("waiting"); later(reveal, 10000); }
  }
  window.HackuleanRecoveryOverlap = Object.freeze({ start });
})();
