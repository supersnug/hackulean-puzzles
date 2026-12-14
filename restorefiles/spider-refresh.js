(() => {
  const KEY = "hackulean_puzzle03_refresh";
  function start({ shell, scene, terminal, spiderMarkup, delay }) {
    if (scene.dataset.refresh) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    const controls = new AbortController(), timers = new Set();
    let phase = "waiting", swarm = [], signal, sequence = 0;
    const underlay = shell.querySelector(".sa-underlay");
    const attackActors = ".sr-swarm-spider,.sm-spider,.sm-cage,.sc-attack-machine";
    function later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    }
    function setPhase(next) { phase = next; scene.dataset.refresh = next; }
    function save(next) { try { localStorage.setItem(KEY, JSON.stringify({ phase: next })); } catch (_) {} }
    function stop() { timers.forEach(clearTimeout); timers.clear(); }
    function cleanAttack() {
      swarm.forEach(node => node.remove()); swarm = [];
      scene.querySelectorAll(".sr-laser").forEach(node => node.remove());
    }
    function position(node) {
      const r = node.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    function laser(point) {
      const origin = { x: sequence++ % 2 ? innerWidth - 10 : 10, y: 12 };
      window.HackuleanLaserPulse.fire(scene, origin, point, { color: "cyan", duration: 150, className: "sr-laser" });
    }
    function releaseSpider() {
      if (phase !== "emerging" && phase !== "attack") return;
      const node = document.createElement("div"); node.className = "sa-spider sr-swarm-spider"; node.innerHTML = spiderMarkup;
      const rect = terminal.getBoundingClientRect();
      node.style.left = `${rect.left + 15 + Math.random() * Math.max(1, rect.width - 30)}px`;
      node.style.top = `${rect.top + Math.random() * Math.min(70, rect.height)}px`;
      scene.append(node); swarm.push(node);
      later(() => {
        if (phase !== "emerging" && phase !== "attack") return;
        node.style.left = `${30 + Math.random() * Math.max(1, innerWidth - 60)}px`;
        node.style.top = `${60 + Math.random() * Math.max(1, innerHeight - 160)}px`;
      }, 20);
      if (phase === "attack") later(() => shootSpider(node), 700 + Math.random() * 600);
      later(releaseSpider, 120);
    }
    function shootSpider(node) {
      if (!node.isConnected || phase !== "attack") return;
      laser(position(node)); node.classList.add("sc-destroyed");
      later(() => { node.remove(); swarm = swarm.filter(entry => entry !== node); }, 550);
    }
    function terminalFire() {
      if (phase !== "attack") return;
      const rect = terminal.getBoundingClientRect();
      laser({ x: rect.left + Math.random() * rect.width, y: rect.top + Math.random() * rect.height });
      later(terminalFire, 340);
    }
    function showSignal() {
      if (signal) return;
      signal = document.createElement("div");
      signal.className = "sr-refresh-signal";
      signal.innerHTML = '<button class="sr-refresh-button" type="button" disabled aria-label="Reload the page">↻</button>';
      scene.append(signal);
    }
    function awaiting() {
      stop(); setPhase("awaiting-refresh"); save("awaiting-refresh");
      cleanAttack(); terminal.remove();
      scene.querySelectorAll(attackActors).forEach(node => node.remove());
      showSignal();
    }
    function glitch() {
      stop();
      setPhase("glitch");
      terminal.classList.remove("sr-terminal-under-fire");
      terminal.classList.add("sr-glitch-erasing");
      scene.querySelectorAll(attackActors).forEach(node => node.classList.add("sr-glitch-erasing"));
      showSignal();
      later(awaiting, 1600);
    }
    function attack() {
      setPhase("emerging"); save("attack");
      releaseSpider();
      later(() => {
        setPhase("attack"); terminal.classList.add("sr-terminal-under-fire");
        terminalFire(); swarm.forEach((node, index) => later(() => shootSpider(node), index * 70));
        later(glitch, 6500);
      }, 2000);
    }
    function ready() {
      stop(); cleanAttack(); setPhase("ready"); save("ready");
      terminal.remove(); signal?.remove();
      scene.querySelectorAll(".sm-switch").forEach(node => node.remove());
      const badge = underlay.querySelector(".recovery-badge"); badge.style.visibility = "";
      underlay.inert = false; underlay.removeAttribute("aria-hidden");
      underlay.querySelectorAll("[inert]").forEach(node => { node.inert = false; });
      underlay.classList.add("sr-recovery-ready");
      underlay.querySelectorAll(".recovery-status button").forEach(button => {
        button.disabled = false; button.removeAttribute("tabindex");
      });
      shell.dataset.screen = "recovery-ready";
      window.HackuleanRecoveryFinale.start({ shell, scene, underlay, spiderMarkup });
    }
    window.addEventListener("pagehide", () => { stop(); controls.abort(); }, { signal: controls.signal });
    const reloaded = performance.getEntriesByType("navigation")[0]?.type === "reload";
    if (saved?.phase === "ready" || (saved?.phase === "awaiting-refresh" && reloaded)) ready();
    else if (saved?.phase === "awaiting-refresh") awaiting();
    else if (saved?.phase === "attack") attack();
    else { setPhase("waiting"); later(attack, delay); }
  }
  window.HackuleanSpiderRefresh = Object.freeze({ start });
})();
