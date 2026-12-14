(() => {
  const activeKey = "hackulean_active_secret_replay";
  const rootOnboarding = "hackulean_puzzle_root_onboarding";
  const storage = window.localStorage;
  const session = window.sessionStorage;
  const requested = new URLSearchParams(location.search).get("secret-replay");
  let active;
  try {
    if (/^[\da-f-]{36}$/.test(requested ?? "") && storage.getItem(`hk-replay:${requested}:active`) === "1") {
      session.setItem(activeKey, requested);
    }
    active = session.getItem(activeKey);
    if (active && storage.getItem(`hk-replay:${active}:active`) !== "1") {
      session.removeItem(activeKey);
      active = null;
    }
  } catch (_) {}

  const prefix = id => `hk-replay:${id}:save:`;
  const completed = ["03-restorefiles", "07-defeat-hackers", "05-fixcorruption", "02-destroydatabase", "06-manage-database", "01-hackpretend"];
  const routes = [
    ["Puzzle 3 · Restore Files", "/restorefiles/", 0],
    ["Puzzle 7 · Defeat Hackers", "/defeathackers/", 1],
    ["Puzzle 5 · Fix Corruption", "/fixcorruption/", 2],
    ["Puzzle 2 · Destroy Database", "/destroydatabase/", 3],
    ["Corrupted Root · Node 1AE", "/", 3, "hub"],
    ["Puzzle 6 · Manage Database", "/managedatabase/?secret=1&viewer=6", 4, "independent"],
    ["Puzzle 1 · HackPretend", "/hackpretend/", 5, "independent"],
    ["Puzzle 9 · Spider Attack", "/", 6, "independent", "started"],
  ];

  if (active) {
    const scope = prefix(active);
    const keys = () => Object.keys(storage).filter(key => key.startsWith(scope)).map(key => key.slice(scope.length));
    const methods = {
      getItem: key => storage.getItem(scope + key),
      setItem: (key, value) => storage.setItem(scope + key, value),
      removeItem: key => storage.removeItem(scope + key),
      clear: () => keys().forEach(key => storage.removeItem(scope + key)),
      key: index => keys()[index] ?? null,
    };
    // A replay starts after the puzzle root was unlocked, including older saves seeded as "ready".
    try { methods.setItem(rootOnboarding, "opened"); } catch (_) {}
    const isolated = new Proxy({}, {
      get(_, key) {
        if (key === "length") return keys().length;
        if (typeof key === "symbol") return undefined;
        return Object.hasOwn(methods, key) ? methods[key] : methods.getItem(key) ?? undefined;
      },
      set(_, key, value) { methods.setItem(key, value); return true; },
      deleteProperty(_, key) { methods.removeItem(key); return true; },
      ownKeys: keys,
      getOwnPropertyDescriptor: (_, key) => keys().includes(key) ? { enumerable: true, configurable: true } : undefined,
    });
    Object.defineProperty(window, "localStorage", { configurable: true, value: isolated });
    window.addEventListener("storage", event => {
      if (event.storageArea !== storage) return;
      event.stopImmediatePropagation();
      if (!event.key?.startsWith(scope)) return;
      const replay = new Event("storage");
      Object.defineProperties(replay, {
        key: { value: event.key.slice(scope.length) },
        oldValue: { value: event.oldValue },
        newValue: { value: event.newValue },
        url: { value: event.url },
        storageArea: { value: isolated },
      });
      window.dispatchEvent(replay);
    }, true);

    const exit = document.createElement("button");
    exit.type = "button";
    exit.textContent = "Exit secret replay";
    exit.className = "secret-replay-exit";
    exit.style.cssText = "position:fixed;z-index:11000;top:10px;right:10px;padding:7px 10px;border:1px solid #81e9e2;border-radius:5px;background:#142634;color:#eaf9ff;font:inherit;cursor:pointer";
    exit.addEventListener("click", () => {
      session.removeItem(activeKey);
      methods.clear();
      storage.removeItem(`hk-replay:${active}:active`);
      location.replace("/");
    });
    if (window === window.top) document.addEventListener("DOMContentLoaded", () => document.documentElement.append(exit), { once: true });
  }

  function begin(route) {
    const [, url, reached, root, attack] = route;
    const id = crypto.randomUUID();
    const scope = prefix(id);
    const set = (key, value) => storage.setItem(scope + key, value);
    set("hackulean_recovered_puzzles", JSON.stringify(Object.fromEntries(completed.slice(0, reached).map(puzzle => [puzzle, true]))));
    set("hackulean_puzzle_completion_map", storage.getItem("hackulean_puzzle_completion_map") || '{"09-knowledge-test":true}');
    set("hackulean_knowledge_test", '{"phase":"restored"}');
    set(rootOnboarding, "opened");
    if (root) set("hackulean_secret_root_phase", root);
    if (attack) set("hackulean_puzzle09_hub_attack", attack);
    storage.setItem(`hk-replay:${id}:active`, "1");
    location.assign(`${url}${url.includes("?") ? "&" : "?"}secret-replay=${id}`);
  }

  function show(shell) {
    if (active) return;
    const open = document.createElement("button");
    open.type = "button";
    open.className = "secret-replay-button";
    open.textContent = "REPLAY SECRET";
    const menu = document.createElement("dialog");
    menu.className = "secret-replay-dialog";
    menu.setAttribute("aria-labelledby", "secret-replay-title");
    menu.innerHTML = `<h2 id="secret-replay-title">Replay Secret</h2><p>Choose where to start. Your completed run stays saved.</p><div></div>`;
    const choices = menu.querySelector("div");
    for (const route of routes) {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = route[0];
      item.addEventListener("click", () => begin(route));
      choices.append(item);
    }
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.addEventListener("click", () => menu.close());
    menu.append(close);
    document.body.append(menu);
    shell.querySelector(".masthead").append(open);
    open.addEventListener("click", () => menu.showModal());
  }

  function nodeLink() {
    if (!active) return null;
    const link = document.createElement("a");
    link.textContent = "Open Node 1AE in a separate tab";
    link.href = `/recovery/node/1ae/?secret-replay=${active}`;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
  }

  window.HackuleanSecretReplay = Object.freeze({ show, nodeLink });
})();
