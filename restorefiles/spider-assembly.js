(() => {
  const KEY = "hackulean_puzzle03_fastboot_assembled";
  const SCREEN_KEY = "hackulean_puzzle03_fastboot_screen";
  const HOLE_KEY = "hackulean_puzzle03_adb_hole";
  const DOWNLOAD_SEED_KEY = "hackulean_puzzle03_download_seed";
  function eligible() {
    if (window.HackuleanRecoveryState.isPuzzleThreeRecovered()) return false;
    try { return JSON.parse(localStorage.getItem("hackulean_puzzle_completion_map") || "{}")["09-knowledge-test"] === true; }
    catch (_) { return false; }
  }
  function assembled() {
    try { return eligible() && localStorage.getItem(KEY) === "1"; }
    catch (_) { return false; }
  }
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  function readHole() {
    try {
      const hole = JSON.parse(localStorage.getItem(HOLE_KEY));
      if (hole && [hole.x, hole.y, hole.w, hole.h].every(Number.isFinite) && hole.x >= 0 && hole.y >= 0 && hole.w > 0 && hole.h > 0 && hole.x + hole.w <= 1.001 && hole.y + hole.h <= 1.001) return hole;
    } catch (_) {}
    return null;
  }
  function createDownloads() {
    let seed = 0;
    try { seed = Number(localStorage.getItem(DOWNLOAD_SEED_KEY)) >>> 0; } catch (_) {}
    if (!seed) {
      seed = (Math.random() * 0xffffffff >>> 0) || 1;
      try { localStorage.setItem(DOWNLOAD_SEED_KEY, String(seed)); } catch (_) {}
    }
    const random = () => {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
    const downloads = document.createElement("div");
    downloads.className = "sa-downloads";
    const labels = ["DOWNLOAD NOW", "DOWNLOAD RECOVERY", "FREE DOWNLOAD", "DOWNLOAD FILES", "START DOWNLOAD", "DOWNLOAD REPAIR"];
    for (let index = 0; index < 48; index++) {
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = true;
      button.tabIndex = -1;
      button.textContent = labels[Math.floor(random() * labels.length)];
      button.style.left = `${(index % 6) * 17 - 3 + random() * 8}%`;
      button.style.top = `${Math.floor(index / 6) * 13 + random() * 6}%`;
      button.style.setProperty("--tilt", `${random() * 18 - 9}deg`);
      button.style.setProperty("--hue", String(Math.floor(random() * 360)));
      downloads.append(button);
    }
    return downloads;
  }
  const spiderMarkup = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3"><path d="M26 25 12 12 4 22M25 30 9 25 2 35M25 36 10 42 4 53M27 42 19 53 20 62M38 25 52 12 60 22M39 30 55 25 62 35M39 36 54 42 60 53M37 42 45 53 44 62"/></g><ellipse cx="32" cy="36" rx="11" ry="16" fill="currentColor"/><circle cx="32" cy="18" r="8" fill="currentColor"/><circle cx="29" cy="16" r="2" fill="#000"/><circle cx="35" cy="16" r="2" fill="#000"/></svg>';
  const fastbootMarkup = `<div class="sa-fastboot"><div class="sa-robot" aria-hidden="true"><div class="sa-robot-head">× ×</div><div class="sa-robot-body">!</div></div><section><h1>FASTBOOT MODE</h1><p>HACKULEAN RECOVERY INTERFACE</p><dl><dt>PRODUCT</dt><dd>hackulean-network</dd><dt>BOOTLOADER</dt><dd>HK-09.00 / EMERGENCY</dd><dt>SECURE BOOT</dt><dd>FAILED</dd><dt>SYSTEM STATE</dt><dd>CORRUPTED</dd><dt>RECOVERY STATUS</dt><dd>AWAITING INSTRUCTIONS</dd></dl><div class="sa-options"><div>START</div><div>RESTART BOOTLOADER</div><div>RECOVERY MODE</div><div>POWER OFF</div></div><p>No valid operating system found.</p></section><p class="sa-error-log">Error log: p8fVkkm8</p></div>`;
  let running = false;
  function corner(index) {
    return { x: index % 2 ? innerWidth - 30 : 30, y: index < 2 ? 30 : innerHeight - 30 };
  }
  function put(element, point) {
    element.style.left = `${point.x}px`;
    element.style.top = `${point.y}px`;
  }
  function createShell() {
    document.body.classList.add("sa-active");
    [...document.body.children].forEach(element => { element.inert = true; });
    window.scrollTo(0, 0);
    const shell = document.createElement("div");
    shell.className = "sa-shell";
    shell.dataset.stage = "downloads";
    document.body.append(shell);
    const controls = new AbortController();
    const block = event => {
      if (shell.dataset.stage === "assembled") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " ", "Tab"].includes(event.key)) event.preventDefault();
    };
    document.addEventListener("keydown", block, { capture: true, signal: controls.signal });
    window.addEventListener("pagehide", () => controls.abort(), { once: true });
    return shell;
  }
  function makePiece(index) {
    const piece = document.createElement("div");
    piece.className = `sa-piece sa-piece-${index}`;
    piece.dataset.piece = String(index);
    piece.setAttribute("aria-hidden", "true");
    piece.innerHTML = fastbootMarkup;
    return piece;
  }
  function makeScrew(index) {
    const screw = document.createElement("div");
    screw.className = `sa-screw sa-corner-${index}`;
    screw.setAttribute("aria-hidden", "true");
    return screw;
  }
  function finish(shell) {
    shell.dataset.stage = "assembled";
    try { localStorage.setItem(KEY, "1"); } catch (_) {}
    mountConsole(shell);
  }
  function mountConsole(shell) {
    shell.querySelectorAll(".sa-piece").forEach(piece => piece.remove());
    const underlay = document.createElement("div");
    underlay.className = "sa-underlay";
    underlay.inert = true;
    underlay.setAttribute("aria-hidden", "true");
    const oldRecovery = document.getElementById("recovery-screen").cloneNode(true);
    oldRecovery.classList.remove("hidden");
    oldRecovery.removeAttribute("id");
    oldRecovery.querySelectorAll("[id]").forEach(element => element.removeAttribute("id"));
    underlay.append(oldRecovery, createDownloads());
    shell.prepend(underlay);
    const screen = document.createElement("main");
    screen.className = "sa-live-screen";
    shell.prepend(screen);
    const breakoutContext = { shell, screen, underlay, hole: readHole(), fastbootMarkup, spiderMarkup };
    if (window.HackuleanSpiderBreakout.resume(breakoutContext)) return;
    const controls = new AbortController();
    let mode = "fastboot";
    let selected = 0;
    let buttons = [];
    let transitionTimer = 0;
    let bootTimer = 0;
    let errorTimer = 0;
    let busy = false;
    let hole = readHole();
    const holeFocus = document.createElement("div");
    holeFocus.className = "sa-hole-focus";
    holeFocus.hidden = true;
    shell.append(holeFocus);
    function updateHoleFocus() {
      holeFocus.hidden = !(hole && mode === "recovery" && selected === 2);
      if (hole) Object.assign(holeFocus.style, { left: `${hole.x * 100}%`, top: `${hole.y * 100}%`, width: `${hole.w * 100}%`, height: `${hole.h * 100}%` });
    }
    const saveScreen = next => { try { localStorage.setItem(SCREEN_KEY, next); } catch (_) {} };
    const on = (element, name, handler, capture = false) => element.addEventListener(name, handler, { signal: controls.signal, capture });
    function applyHole() {
      if (!hole) return;
      const x = hole.x * innerWidth;
      const y = hole.y * innerHeight;
      const right = (hole.x + hole.w) * innerWidth;
      const bottom = (hole.y + hole.h) * innerHeight;
      // One physical cutout in the console plane, exposing the inert layer beneath every mode.
      screen.style.clipPath = `polygon(evenodd, 0px 0px, ${innerWidth}px 0px, ${innerWidth}px ${innerHeight}px, 0px ${innerHeight}px, 0px 0px, ${x}px ${y}px, ${right}px ${y}px, ${right}px ${bottom}px, ${x}px ${bottom}px, ${x}px ${y}px, 0px 0px)`;
      shell.classList.add("sa-has-hole");
      updateHoleFocus();
    }
    applyHole();
    on(window, "resize", applyHole);
    const setMode = next => {
      window.clearTimeout(transitionTimer);
      window.clearInterval(bootTimer);
      window.clearInterval(errorTimer);
      busy = false;
      mode = next;
      holeFocus.hidden = true;
      shell.dataset.screen = next;
      buttons = [];
      screen.replaceChildren();
    };
    function select(index) {
      const available = buttons.map((button, slot) => button && !button.disabled ? slot : -1).filter(slot => slot >= 0);
      if (!available.length) return;
      const direction = index < selected ? -1 : 1;
      selected = (index + buttons.length) % buttons.length;
      while (!available.includes(selected)) selected = (selected + direction + buttons.length) % buttons.length;
      buttons.forEach((button, slot) => {
        if (!button) return;
        button.classList.toggle("sa-selected", slot === selected);
        button.tabIndex = slot === selected ? 0 : -1;
      });
      buttons[selected].focus({ preventScroll: true });
      updateHoleFocus();
    }
    function show(next) {
      setMode(next);
      saveScreen(next);
      if (next === "recovery") {
        screen.innerHTML = `<div class="sa-recovery"><header><h1>HacKulean Recovery</h1><p>hackulean/network/recovery<br>HK-09.00/emergency:user/release-keys</p><p>Use ↑ / ↓ to select and Enter to choose.</p></header><div class="sa-options"></div><div class="sa-diagnostics"><p>E: Failed to mount /system (Invalid argument)</p><p>E: System image verification failed</p><p>Supported API: 3</p><p>Recovery environment ready.</p></div></div>`;
      } else screen.innerHTML = fastbootMarkup;
      const labels = next === "recovery"
        ? ["Reboot system now", "Reboot to bootloader", "Apply update from ADB", "Wipe data/factory reset", "Wipe cache partition", "Power off"]
        : ["START", "RESTART BOOTLOADER", "RECOVERY MODE", "POWER OFF"];
      const menu = screen.querySelector(".sa-options");
      menu.replaceChildren();
      menu.setAttribute("aria-label", next === "recovery" ? "Recovery options" : "Fastboot options");
      buttons = labels.map((label, index) => {
        if (next === "recovery" && index === 2 && hole) {
          const gap = document.createElement("div");
          gap.className = "sa-adb-gap sa-hole-option";
          gap.tabIndex = -1;
          gap.setAttribute("role", "button");
          gap.setAttribute("aria-label", "Damaged opening");
          gap.addEventListener("focus", () => select(2));
          menu.append(gap);
          return gap;
        }
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", () => { selected = index; activate(); });
        button.addEventListener("focus", () => {
          selected = index;
          buttons.forEach((entry, slot) => {
            if (!entry) return;
            entry.classList.toggle("sa-selected", index === slot);
            entry.tabIndex = index === slot ? 0 : -1;
          });
          updateHoleFocus();
        });
        menu.append(button);
        return button;
      });
      select(0);
    }
    function appendDiagnostic(text) {
      const log = screen.querySelector(".sa-diagnostics");
      const line = document.createElement("p");
      line.textContent = text;
      log.append(line);
      while (log.children.length > 80) log.firstElementChild.remove();
      log.scrollTop = log.scrollHeight;
    }
    async function factoryReset() {
      busy = true;
      appendDiagnostic("Factory reset started...");
      await wait(600);
      if (controls.signal.aborted) return;
      appendDiagnostic("Mounting /system...");
      await wait(1000);
      if (controls.signal.aborted) return;
      appendDiagnostic("E: Failed to mount /system (Invalid argument)");
      appendDiagnostic("Factory reset failed.");
      busy = false;
      select(selected);
    }
    async function breakAdbButton() {
      if (hole) return;
      busy = true;
      const button = buttons[2];
      const error = () => appendDiagnostic("E: No ADB connection. Waiting for a connected device...");
      error();
      errorTimer = window.setInterval(error, 80);
      await wait(1800);
      if (controls.signal.aborted) return;
      const spider = document.createElement("div");
      spider.className = "sa-spider sa-adb-spider";
      spider.innerHTML = spiderMarkup;
      spider.setAttribute("aria-hidden", "true");
      shell.append(spider);
      const move = async (point, duration) => {
        spider.style.transition = `left ${duration}ms ease-in-out, top ${duration}ms ease-in-out`;
        put(spider, point);
        await wait(duration);
      };
      let bounds = button.getBoundingClientRect();
      put(spider, { x: innerWidth + 80, y: bounds.top + bounds.height / 2 });
      void spider.offsetWidth;
      await move({ x: bounds.left + bounds.width * .7, y: bounds.top - 50 }, 650);
      if (controls.signal.aborted) return;
      await move({ x: bounds.left + bounds.width * .7, y: bounds.top - 85 }, 200);
      bounds = button.getBoundingClientRect();
      await move({ x: bounds.left + bounds.width * .7, y: bounds.top + bounds.height / 2 }, 130);
      if (controls.signal.aborted) return;
      window.clearInterval(errorTimer);
      const falling = document.createElement("div");
      falling.className = "sa-falling-adb";
      falling.textContent = button.textContent;
      Object.assign(falling.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px`, font: getComputedStyle(button).font });
      shell.append(falling);
      hole = { x: Math.max(0, bounds.left) / innerWidth, y: Math.max(0, bounds.top) / innerHeight, w: Math.min(bounds.width, innerWidth - Math.max(0, bounds.left)) / innerWidth, h: Math.min(bounds.height, innerHeight - Math.max(0, bounds.top)) / innerHeight };
      try { localStorage.setItem(HOLE_KEY, JSON.stringify(hole)); } catch (_) {}
      const gap = document.createElement("div");
      gap.className = "sa-adb-gap sa-hole-option";
      gap.tabIndex = -1;
      gap.setAttribute("role", "button");
      gap.setAttribute("aria-label", "Damaged opening");
      gap.addEventListener("focus", () => select(2));
      button.replaceWith(gap);
      buttons[2] = gap;
      applyHole();
      spider.classList.add("sa-punching");
      await wait(850);
      falling.remove();
      spider.classList.remove("sa-punching");
      if (controls.signal.aborted) return;
      await move({ x: innerWidth + 80, y: bounds.top - 50 }, 600);
      spider.remove();
      busy = false;
      select(3);
    }
    function transition(next) {
      setMode("transition");
      saveScreen(next);
      transitionTimer = window.setTimeout(() => show(next), 1000);
    }
    function replayBootFailure() {
      setMode("boot");
      saveScreen("boot");
      screen.innerHTML = '<div class="sa-boot-log"><pre role="log" aria-live="polite"></pre></div>';
      const output = screen.querySelector("pre");
      const lines = ["[FAIL] Stop request intercepted", "[FAIL] System services terminated", "[FAIL] Network nodes disconnected", "[FAIL] Root filesystem destroyed", "[FATAL] No bootable system. Entering recovery..."];
      const startedAt = performance.now();
      let rendered = 0;
      const update = () => {
        const elapsed = performance.now() - startedAt;
        const count = Math.min(lines.length, Math.floor(elapsed / 4000 * lines.length) + 1);
        if (count !== rendered) { output.textContent = lines.slice(0, count).join("\n"); rendered = count; }
        if (elapsed >= 4700) show("fastboot");
      };
      bootTimer = window.setInterval(update, 50);
      update();
    }
    function powerOff() {
      setMode("off");
      saveScreen("off");
    }
    function activate() {
      if (busy || (mode !== "fastboot" && mode !== "recovery")) return;
      if (selected === 0) replayBootFailure();
      else if (selected === 1) transition("fastboot");
      else if (mode === "recovery" && selected === 2 && hole) {
        controls.abort();
        window.clearTimeout(transitionTimer);
        window.clearInterval(bootTimer);
        window.clearInterval(errorTimer);
        holeFocus.remove();
        saveScreen("fastboot");
        window.HackuleanSpiderBreakout.begin({ ...breakoutContext, hole });
      }
      else if (mode === "recovery" && selected === 2) breakAdbButton();
      else if (mode === "recovery" && selected === 3) factoryReset();
      else if (mode === "recovery" && selected === 4) appendDiagnostic("Wiped cache");
      else if (mode === "fastboot" && selected === 2) transition("recovery");
      else if ((mode === "fastboot" && selected === 3) || (mode === "recovery" && selected === 5)) powerOff();
    }
    on(document, "keydown", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (!["ArrowUp", "ArrowDown", "Enter"].includes(event.key)) return;
      event.preventDefault();
      if (busy || (mode !== "fastboot" && mode !== "recovery")) return;
      if (event.key === "Enter") { if (!event.repeat) activate(); }
      else select(selected + (event.key === "ArrowDown" ? 1 : -1));
    });
    // Capture runs before a Power off button's handler, so that click cannot immediately wake it.
    on(shell, "click", () => { if (mode === "off") replayBootFailure(); }, true);
    on(window, "pagehide", () => {
      window.clearTimeout(transitionTimer);
      window.clearInterval(bootTimer);
      window.clearInterval(errorTimer);
      controls.abort();
    });
    window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
    let saved = "fastboot";
    try { saved = localStorage.getItem(SCREEN_KEY) || saved; } catch (_) {}
    if (saved === "off") powerOff();
    else if (saved === "boot") replayBootFailure();
    else show(saved === "recovery" ? "recovery" : "fastboot");
  }
  function showSaved() {
    if (running || !assembled()) return;
    running = true;
    const shell = createShell();
    shell.classList.add("sa-saved");
    for (let index = 0; index < 4; index++) shell.append(makePiece(index), makeScrew(index));
    finish(shell);
  }
  async function start() {
    if (running || !eligible()) return;
    if (assembled()) { showSaved(); return; }
    running = true;
    try { localStorage.removeItem(SCREEN_KEY); } catch (_) {}
    const shell = createShell();
    const downloads = createDownloads();
    shell.append(downloads);
    await wait(2200);
    const spider = document.createElement("div");
    spider.className = "sa-spider";
    spider.innerHTML = spiderMarkup;
    spider.setAttribute("aria-hidden", "true");
    shell.append(spider);
    put(spider, { x: innerWidth + 80, y: innerHeight * .4 });
    const move = async (point, duration) => {
      spider.style.transition = `left ${duration}ms ease-in-out, top ${duration}ms ease-in-out`;
      put(spider, point);
      await wait(duration);
    };
    await move({ x: innerWidth * .6, y: innerHeight * .45 }, 650);
    shell.dataset.stage = "pieces";
    for (let index = 0; index < 4; index++) {
      const left = index % 2 === 0;
      const top = index < 2;
      const offsetX = left ? -innerWidth * .6 : innerWidth * .6;
      const offsetY = top ? -innerHeight * .6 : innerHeight * .6;
      const grip = { x: innerWidth * .5 + (left ? -28 : 28), y: innerHeight * .5 + (top ? -28 : 28) };
      await move({ x: grip.x + offsetX, y: grip.y + offsetY }, 550);
      const piece = makePiece(index);
      piece.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
      shell.insertBefore(piece, spider);
      void piece.offsetWidth;
      piece.style.transition = "transform 1100ms ease-in-out";
      piece.style.transform = "translate(0, 0)";
      await move(grip, 1100);
      piece.style.transition = "none";
      piece.style.transform = "none";
      piece.classList.add("sa-placed");
      await wait(250);
    }
    shell.dataset.stage = "screws";
    for (let index = 0; index < 4; index++) {
      const target = corner(index);
      await move({ x: index % 2 ? innerWidth + 85 : -85, y: target.y }, 550);
      const carried = document.createElement("div");
      carried.className = "sa-carried-screw";
      spider.append(carried);
      await wait(250);
      await move(target, 850);
      carried.remove();
      const screw = makeScrew(index);
      shell.insertBefore(screw, spider);
      const reach = { x: index % 2 ? -42 : 42, y: index < 2 ? 24 : -24 };
      await move({ x: target.x + reach.x, y: target.y + reach.y }, 220);
      spider.style.setProperty("--tool-angle", `${Math.atan2(-reach.y, -reach.x)}rad`);
      screw.classList.add("sa-tightening");
      spider.classList.add("sa-working");
      await wait(1400);
      screw.classList.remove("sa-tightening");
      spider.classList.remove("sa-working");
    }
    await move({ x: innerWidth + 85, y: innerHeight * .6 }, 700);
    spider.remove();
    downloads.remove();
    finish(shell);
  }
  window.HackuleanPuzzleThreeSecret = Object.freeze({ eligible, assembled, start, showSaved });
})();
