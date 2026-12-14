(() => {
  const KEY = "hackulean_puzzle_root_onboarding";
  const firstPuzzle = "01-hackpretend";
  const completionSignal = "puzzle_completed";
  const rootClass = "root-tile-boot";
  const otherProgress = /^(?:destroy_database_|restore_files_|hackulean_(?:metapuzzle_|mp[12]_|puzzle0[2-9]_|managedatabase_|fixcorruption_|defeathackers_|recovery_|recovered_puzzles$|secret_root_phase$|spider_finale$|knowledge_test$))/;
  let current;

  function read() {
    try { current = localStorage.getItem(KEY) ?? current; } catch (_) {}
    return current;
  }

  function save(state) {
    current = state;
    try { localStorage.setItem(KEY, state); } catch (_) {}
  }

  function hasProgress(includeHackPretend) {
    try {
      const completion = JSON.parse(localStorage.getItem("hackulean_puzzle_completion_map") || "{}");
      if (completion && Object.values(completion).some(value => value === true)) return true;
    } catch (_) {}
    try {
      return Object.keys(localStorage).some(key => {
        if (!otherProgress.test(key) &&
            !(includeHackPretend && /^(?:hackpretend_|hackulean_server_unavailable$)/.test(key))) return false;
        const value = localStorage.getItem(key);
        return value && !["0", "false", "null", "{}", "[]"].includes(value);
      });
    } catch (_) {
      return true;
    }
  }

  function prepareRoot() {
    const state = read();
    const params = new URLSearchParams(location.search);
    const signal = params.get("signal");
    if (state === "ready" && (!signal ||
        (signal === completionSignal && params.get("puzzle") === firstPuzzle))) {
      document.documentElement.classList.add(rootClass);
    } else if (!signal && state !== "opened" && state !== "ready" && !hasProgress(state !== "started")) {
      save("started");
      document.documentElement.classList.add(rootClass);
      location.replace("/hackpretend/");
    }
  }

  function prepareCompletion() {
    const state = read();
    if (state === "ready") return true;
    if (state === "opened" || hasProgress(false)) return false;
    save("ready");
    return true;
  }

  function pendingPuzzle() {
    return read() === "ready" && document.documentElement.classList.contains(rootClass) ? firstPuzzle : "";
  }

  function revealRoot() {
    if (!pendingPuzzle()) return;
    const root = document.documentElement;
    const shell = document.querySelector(".shell");
    const grid = document.createElement("div");
    function finish() {
      save("opened");
      grid.remove();
      shell.inert = false;
      root.classList.remove(rootClass, "root-tile-active");
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    const columns = Math.max(3, Math.min(26, Math.ceil(innerWidth / 78)));
    const rows = Math.max(4, Math.min(16, Math.ceil(innerHeight / 78)));
    grid.className = "root-tile-grid";
    grid.setAttribute("aria-hidden", "true");
    grid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
    grid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    const tiles = Array.from({ length: columns * rows }, () => document.createElement("span"));
    grid.append(...tiles);
    shell.inert = true;
    document.body.append(grid);
    root.classList.add("root-tile-active");

    const order = tiles.map((tile, index) => ({
      tile,
      distance: Math.hypot(index % columns, Math.floor(index / columns)),
    })).sort((a, b) => a.distance - b.distance);
    const interval = Math.max(55, Math.min(850, 19_500 / (order.length - 1)));
    const startAt = performance.now() + 220;
    let index = 0;
    function revealTile(now) {
      while (index < order.length && now >= startAt + index * interval) {
        order[index++].tile.classList.add("root-tile-built");
      }
      if (index < order.length) requestAnimationFrame(revealTile);
      else window.setTimeout(finish, 280);
    }
    requestAnimationFrame(revealTile);
  }

  window.HackuleanRootOnboarding = Object.freeze({
    prepareRoot, prepareCompletion, pendingPuzzle, revealRoot,
    isCompletionPending: () => read() === "ready",
  });
})();
