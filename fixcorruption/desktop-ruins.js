(() => {
  const KEY = "hackulean_puzzle05_desktop_ruins";
  const PHASE_KEY = "hackulean_puzzle05_infected_desktop";
  let timer = 0, desktop = null;
  function read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (_) { return null; } }
  function solved() {
    try {
      const saved = JSON.parse(localStorage.getItem(PHASE_KEY));
      const state = window.HackuleanInfectedDesktopModel.restore(saved?.state);
      return window.HackuleanInfectedDesktopModel.phase(state) === 5;
    } catch (_) { return false; }
  }
  function write(patch) { try { localStorage.setItem(KEY, JSON.stringify({ phase: "fallen", ...(read() || {}), ...patch })); } catch (_) {} }
  function shatter(root) {
    if (!root || root.dataset.ruins === "fallen") return;
    desktop = root;
    if (read()?.phase === "fallen") { finish(true); return; }
    root.dataset.ruins = "cracking";
    const shards = document.createElement("div");
    shards.className = "pdr-cracks"; shards.setAttribute("aria-hidden", "true");
    shards.innerHTML = '<svg viewBox="0 0 1366 900" preserveAspectRatio="xMidYMid slice"><g stroke-linecap="round" stroke-linejoin="round"><path class="pdr-crack-main" pathLength="100" d="M683 450 620 330 640 170 590 30"/><path class="pdr-crack-main" pathLength="100" d="M683 450 790 350 900 370 1030 260"/><path class="pdr-crack-main" pathLength="100" d="M683 450 570 550 410 560 250 750"/><path class="pdr-crack-main" pathLength="100" d="M683 450 820 550 980 550 1170 690"/><path class="pdr-crack-branch pdr-b1" pathLength="100" d="M620 330 490 260 380 290"/><path class="pdr-crack-branch pdr-b2" pathLength="100" d="M900 370 950 250 1060 200"/><path class="pdr-crack-branch pdr-b3" pathLength="100" d="M570 550 520 660 410 720"/><path class="pdr-crack-branch pdr-b4" pathLength="100" d="M820 550 870 660 1010 690"/><path class="pdr-crack-branch pdr-b5" pathLength="100" d="M640 170 710 110 820 110"/></g></svg>';
    root.append(shards);
    // One continuous escalation: cracks draw while the glow builds and the
    // shake intensifies, then a single flash breaks straight into the fall.
    // Crack paths carry pathLength="100", so the CSS dash draw matches each
    // path's real length and renders solid rather than dashed. The red glow
    // rides on the crack layer (not a filter on the desktop) so it brightens
    // without repainting the desktop black.
    const glow = shards.animate(
      [{ opacity: .55 }, { opacity: 1, offset: .7 }, { opacity: 1, offset: .92 }, { opacity: 1 }],
      { duration: 1700, easing: "ease-in", fill: "forwards" },
    );
    const shake = root.animate(
      [{ transform: "translate(0,0)" }, { transform: "translate(-3px,2px)", offset: .3 }, { transform: "translate(4px,-3px)", offset: .55 }, { transform: "translate(-8px,4px)", offset: .78 }, { transform: "translate(7px,-5px)", offset: .9 }, { transform: "translate(0,0)" }],
      { duration: 1700, easing: "linear", fill: "forwards" },
    );
    const motion = [glow, shake];
    window.addEventListener("pagehide", () => motion.forEach(a => { try { a.cancel(); } catch (_) {} }), { once: true });
    timer = setTimeout(() => { motion.forEach(a => { try { a.finish(); } catch (_) {} }); finish(false); }, 1700);
  }
  function finish(instant) {
    if (!desktop || (desktop.dataset.ruins === "fallen" && document.querySelector(".pdr-grid"))) return;
    desktop.dataset.ruins = "fallen";
    desktop.inert = true;
    write({});
    const grid = document.createElement("div");
    grid.className = "pdr-grid"; grid.setAttribute("aria-label", "Collapsed archive grid");
    const spider = document.createElement("div");
    spider.className = "pdr-spider"; spider.setAttribute("role", "img"); spider.setAttribute("aria-label", "Spider");
    spider.innerHTML = window.HackuleanSpiderFinale.spiderMarkup;
    grid.append(spider);
    document.body.append(grid);
    if (instant) {
      desktop.querySelectorAll(".pid-top,.pid-workarea,.pid-notice,.pid-taskbar").forEach((part, i) => {
        part.classList.add("pdr-fall");
        part.style.setProperty("--pdr-delay", "0ms");
      });
      desktop.querySelectorAll(".pdr-fall").forEach(part => { part.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 1300; } catch (_) {} }); });
      grid.classList.add("pdr-settled");
      spider.getAnimations().forEach(a => a.cancel());
    } else {
      desktop.querySelectorAll(".pid-top,.pid-workarea,.pid-notice,.pid-taskbar").forEach((part, i) => {
        part.classList.add("pdr-fall");
        part.style.setProperty("--pdr-delay", `${i * 90}ms`);
        part.style.setProperty("--pdr-spin", i % 2 ? "-9deg" : "9deg");
      });
      setTimeout(() => desktop.querySelector(".pdr-cracks")?.remove(), 1400);
      requestAnimationFrame(() => grid.classList.add("pdr-settled"));
    }
    window.HackuleanSpiderHunt.maybeBegin();
  }
  function begin(root) {
    if (read()?.phase === "fallen" || root.dataset.ruins) return;
    clearTimeout(timer);
    timer = setTimeout(() => shatter(root), 2000);
  }
  function resume(root) {
    desktop = root;
    if (read()?.phase === "fallen") finish(true);
    else if (solved()) begin(root);
  }
  function cancel() { clearTimeout(timer); }
  window.HackuleanDesktopRuins = Object.freeze({ begin, resume, cancel });
})();
