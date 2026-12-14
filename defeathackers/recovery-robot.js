(() => {
  const KEY = "hackulean_puzzle07_robot";
  function start({ stage, robot, spiderMarkup }) {
    if (document.querySelector(".p7r-layer")) return;
    const layer = document.createElement("div"); layer.className = "p7r-layer";
    document.body.append(layer);
    const red = stage.querySelector(".p7v-robot-tile");
    const logoMarkup = robot.innerHTML;
    const logoWidth = robot.getBoundingClientRect().width;
    const shell = stage.querySelector(".recovery-buttons button:last-child");
    const timers = new Set(), events = new AbortController();
    let spider, menu, rig, mode = "waiting";
    function phase(next) { mode = next; layer.dataset.phase = next; }
    function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
    function put(node, x, y) { node.style.left = `${x}px`; node.style.top = `${y}px`; }
    function move(node, x, y, duration, arc, done, glitch = false) {
      const r = node.getBoundingClientRect();
      node.style.setProperty("--dx", `${x - r.left}px`);
      node.style.setProperty("--dy", `${y - r.top}px`);
      node.style.setProperty("--arc", `${arc}px`);
      node.style.animation = "none"; void node.offsetWidth;
      node.style.animation = `${glitch ? "p7r-transfer" : "p7r-travel"} ${duration}ms ${glitch ? "steps(8,end)" : "linear"} forwards`;
      later(() => { node.style.animation = "none"; put(node, x, y); done?.(); }, duration);
    }
    function shellPoint() { const r = shell.getBoundingClientRect(); return { x: r.left + r.width / 2 - 50, y: r.top + 8 }; }
    function redPoint() { const r = red.getBoundingClientRect(); return { x: r.left + 7, y: r.top - 7 }; }
    function menuLayout() {
      if (!menu) return;
      const r = shell.getBoundingClientRect(), width = Math.min(240, innerWidth - 32);
      put(menu, Math.max(16, Math.min(innerWidth - width - 16, r.left)), Math.min(innerHeight - 185, r.bottom + 12));
      menu.style.width = `${width}px`;
    }
    function makeMenu() {
      menu = document.createElement("div"); menu.className = "p7r-menu"; menu.setAttribute("aria-label", "Fastboot options");
      ["START", "RESTART BOOTLOADER", "RECOVERY MODE", "POWER OFF"].forEach(label => {
        const button = document.createElement("button"); button.type = "button"; button.textContent = label; button.disabled = true; menu.append(button);
      });
      layer.append(menu); menuLayout();
    }
    function finish() {
      phase("saved"); robot.remove(); spider?.remove(); rig?.remove();
      shell.classList.remove("p7r-shell-torn"); red.classList.remove("p7r-red-rift");
      stage.classList.remove("p7r-freeze"); layer.classList.remove("p7r-freeze");
      menu.classList.remove("p7r-menu-leaking");
      layer.querySelectorAll(".p7r-echo,.p7r-screen-rift").forEach(node => node.remove());
      [...menu.children].slice(1).forEach(node => node.style.visibility = "hidden");
      menu.firstElementChild.disabled = true; menu.firstElementChild.classList.remove("p7r-start-ready");
      layer.querySelector(".p7r-hint")?.remove();
      try { localStorage.setItem(KEY, JSON.stringify({ phase: "inside" })); } catch (_) {}
      window.HackuleanEmergencyKeys.start({ stage, exterior: layer, red, spiderMarkup, logoMarkup, logoWidth });
    }
    function sink(node, done) {
      node.style.animation = "p7r-sink 700ms ease-in forwards";
      later(() => { node.remove(); done?.(); }, 700);
    }
    function activate() {
      if (mode !== "ready") return;
      phase("returning"); menu.firstElementChild.disabled = true;
      menu.firstElementChild.classList.remove("p7r-start-ready"); layer.querySelector(".p7r-hint")?.remove();
      stage.classList.add("p7r-freeze"); layer.classList.add("p7r-freeze");
      later(() => {
        stage.classList.remove("p7r-freeze"); layer.classList.remove("p7r-freeze");
        red.classList.add("p7r-red-rift"); screenRift();
        const from = shellPoint(), target = redPoint();
        robot.style.animation = "none"; robot.style.visibility = "visible"; robot.style.clipPath = "none";
        put(robot, from.x, from.y);
        for (let i = 0; i < 7; i++) {
          later(() => {
            const echo = document.createElement("div"); echo.className = "p7r-echo"; echo.setAttribute("aria-hidden", "true");
            echo.append(robot.firstElementChild.cloneNode(true));
            const t = i / 6;
            put(echo, from.x + (target.x - from.x) * t + (i % 2 ? 16 : -12), from.y + (target.y - from.y) * t - Math.sin(t * Math.PI) * 65);
            layer.append(echo); later(() => echo.remove(), 650);
          }, i * 130);
        }
        move(robot, target.x, target.y, 1200, -65, () => sink(robot), true);
        later(() => move(spider, target.x + 22, target.y + 15, 1200, -55, () => sink(spider, finish), true), 650);
      }, 600);
    }
    function screenRift() {
      const rift = document.createElement("div"); rift.className = "p7r-screen-rift"; rift.setAttribute("aria-hidden", "true");
      layer.append(rift); later(() => rift.remove(), 1600);
    }
    function ready() {
      phase("ready");
      const button = menu.firstElementChild; button.disabled = false; button.classList.add("p7r-start-ready");
      button.setAttribute("aria-keyshortcuts", "Enter"); button.focus({ preventScroll: true });
      const hint = document.createElement("div"); hint.className = "p7r-hint"; hint.textContent = "ENTER — START"; layer.append(hint);
    }
    function punch(index) {
      if (index === 4) { ready(); return; }
      const button = menu.children[index], r = button.getBoundingClientRect();
      move(spider, r.left - 30, r.top - 22, 550, -12, () => {
        phase("punching"); spider.classList.add("p7r-punch");
        later(() => {
          // Only contact releases the button; earlier frames keep it attached.
          button.classList.add("p7r-falling"); button.dataset.punched = "true";
          later(() => { button.style.visibility = "hidden"; spider.classList.remove("p7r-punch"); punch(index + 1); }, 850);
        }, 250);
      });
    }
    function throwRobot() {
      phase("throwing");
      const r = robot.getBoundingClientRect(), s = spider.getBoundingClientRect();
      layer.append(robot, spider); put(robot, r.left, r.top); put(spider, s.left, s.top); rig.remove(); rig = null;
      spider.classList.remove("p7r-gripping");
      const point = shellPoint();
      move(robot, point.x, point.y, 1100, -100, () => {
        phase("absorbing"); shell.classList.add("p7r-shell-torn"); screenRift();
        robot.style.animation = "p7r-shell-absorb 650ms steps(7,end) forwards";
        later(() => {
          robot.style.visibility = "hidden"; robot.style.animation = "none";
          makeMenu(); menu.classList.add("p7r-menu-leaking"); phase("buttons");
          later(() => punch(1), 450);
        }, 650);
      });
    }
    function pull() {
      phase("pulling");
      const r = robot.getBoundingClientRect();
      rig = document.createElement("div"); rig.className = "p7r-rig"; put(rig, r.left, r.top - 45);
      const grip = document.createElement("div"); grip.className = "p7r-grip";
      grip.innerHTML = '<svg viewBox="0 0 110 80"><path d="M65 18 30 35 17 65 M85 18 100 35 93 65"/></svg>';
      rig.append(robot, grip, spider); layer.append(rig);
      put(robot, 0, 45); robot.style.height = "144px"; put(spider, 43, -4); spider.classList.add("p7r-gripping");
      move(rig, r.left, Math.max(20, r.top - 115), 1300, -12, throwRobot);
    }
    function arrive() {
      phase("approaching");
      spider = document.createElement("div"); spider.className = "p7r-spider"; spider.innerHTML = spiderMarkup;
      const r = robot.getBoundingClientRect(); put(spider, innerWidth + 20, r.top - 40); layer.append(spider);
      move(spider, r.left + 43, r.top - 49, 1200, 0, pull);
    }
    document.addEventListener("keydown", event => {
      if (mode === "saved") return;
      if (event.key !== "Enter" || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault(); if (mode === "ready") activate();
    }, { signal: events.signal });
    // The highlighted START is keyboard-only, including when focused by Tab.
    layer.addEventListener("click", event => event.preventDefault(), { signal: events.signal });
    window.addEventListener("resize", () => {
      menuLayout();
      if (mode === "ready") { const p = shellPoint(); put(robot, p.x, p.y); }
    }, { signal: events.signal });
    window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); events.abort(); }, { once: true });
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    if (saved?.phase === "inside") { makeMenu(); finish(); }
    else { phase("waiting"); later(arrive, 2000); }
  }
  window.HackuleanRecoveryRobot = Object.freeze({ start });
})();
