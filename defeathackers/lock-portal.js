(() => {
  const KEY = "hackulean_puzzle07_lock_portal";
  let background, locks = [], slots = [null, null, null], transitioning = false;
  const timers = new Set();
  function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
  function save(phase = "locks") { try { localStorage.setItem(KEY, JSON.stringify({ phase, slots })); } catch (_) {} }
  function attach(key, index) {
    key.className = "pwc-key plp-inserted"; key.style.cssText = "";
    key.innerHTML = window.HackuleanKeyArt.inserted;
    locks[index].append(key); locks[index].classList.add("plp-filled");
    locks[index].setAttribute("aria-label", `Lock ${index + 1}, key inserted`);
  }
  function travel() {
    if (transitioning) return; transitioning = true; save("portal");
    const scene = document.createElement("div"); scene.className = "plp-portal-scene";
    scene.innerHTML = '<div class="sf-portal plp-portal" aria-label="Portal to Puzzle 5"><i></i><i></i><i></i><b></b></div>';
    // Size the white opening itself to 60% of the viewport's shorter dimension.
    const sizePortal = () => scene.style.setProperty("--plp-start-scale", String(Math.min(innerWidth, innerHeight) * .6 / 70));
    sizePortal(); window.addEventListener("resize", sizePortal);
    window.addEventListener("pagehide", () => window.removeEventListener("resize", sizePortal), { once: true });
    document.body.append(scene);
    // The locks and keys remain attached to the falling screen skin.
    background.classList.add("plp-screen-skin");
    background.style.background = getComputedStyle(document.getElementById("recovery-screen") || document.body).background;
    background.style.zIndex = "100005";
    later(() => {
      background.classList.add("plp-background-falling");
      later(() => {
        scene.classList.add("plp-suction");
        later(() => {
          window.HackuleanRecoveryState.finishPuzzleSeven(); save("arrived");
          location.assign(new URL("../fixcorruption/", location.href).href);
        }, 1800);
      }, 1600);
    }, 450);
  }
  function start(node) {
    if (background) return; background = node; locks = [...node.querySelectorAll(".pfl-lock")];
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    const used = new Set();
    slots = locks.map((lock, index) => {
      const id = saved?.slots?.[index];
      lock.setAttribute("aria-label", `Lock ${index + 1}, drop a key here`);
      if (!Number.isInteger(id) || id < 0 || id > 2 || used.has(id)) return null;
      const key = document.querySelector(`.pwc-loose-keys [data-key="${id}"]`); if (!key) return null;
      used.add(id); attach(key, index); return id;
    });
    save(); if (slots.every(id => id !== null)) travel();
    window.addEventListener("pagehide", () => timers.forEach(clearTimeout), { once: true });
  }
  function tryInsert(key, id, x, y) {
    if (!background || transitioning || slots.includes(id)) return false;
    const index = locks.findIndex((lock, i) => {
      const r = lock.getBoundingClientRect(); return slots[i] === null && x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8;
    });
    if (index < 0) return false;
    slots[index] = id; attach(key, index); save();
    if (slots.every(value => value !== null)) travel();
    return true;
  }
  window.HackuleanLockPortal = Object.freeze({ start, tryInsert });
})();
