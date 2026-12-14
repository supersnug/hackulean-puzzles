(() => {
  const KEY = "hackulean_puzzle07_critical";
  function start({ layer, terminal, spiderMarkup }) {
    if (layer.dataset.critical) return;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    const menu = layer.querySelector(".p7o-recovery-menu");
    const options = [...menu.children];
    const deleted = new Set(Array.isArray(saved?.deleted) ? saved.deleted.filter(i => Number.isInteger(i) && i >= 0 && i < options.length) : []);
    const controls = new AbortController(), timers = new Set();
    let mode = "options", selected = 0, spider = null, codePanel = null, codeIndex = 0, codeBag = [];
    const recovery = document.getElementById("recovery-screen");
    const hint = document.createElement("div"); hint.className = "p7c-controls"; layer.append(hint);
    const code = [
      "0x00A7  boot.recovery.entry = 0x0040",
      "0x01F2  ui.dispatch_table[EXIT] = 0x0031",
      "0x0210  display.framebuffer.guard = ON",
      "0x03C8  kernel.recovery.map = VERIFIED",
      "0x041D  terminal.exec.guard = LOCKED",
      "0x05E0  boot.fallback.pointer = 0x0007",
    ];
    function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
    function setMode(next) { mode = next; layer.dataset.critical = next; }
    function save(phase = "repair") { try { localStorage.setItem(KEY, JSON.stringify({ phase, deleted: [...deleted] })); } catch (_) {} }
    function put(node, point) { node.style.left = `${point.x}px`; node.style.top = `${point.y}px`; }
    function print(text) {
      const output = terminal.querySelector(".p7o-output"), row = document.createElement("div"); row.textContent = text; output.append(row);
      while (output.children.length > 24) output.firstElementChild.remove(); output.scrollTop = output.scrollHeight;
    }
    function available() { return options.map((_, i) => i).filter(i => !deleted.has(i)); }
    function select(index) {
      selected = index;
      options.forEach((node, i) => { node.classList.toggle("p7c-selected", i === index && !deleted.has(i)); node.setAttribute("aria-selected", String(i === index && !deleted.has(i))); });
      if (index >= 0) menu.setAttribute("aria-activedescendant", options[index].id);
      else menu.removeAttribute("aria-activedescendant");
    }
    function applyDeletions() {
      options.forEach((node, i) => {
        node.style.visibility = deleted.has(i) ? "hidden" : "";
        if (deleted.has(i)) node.setAttribute("aria-hidden", "true");
      });
    }
    function selectCode(index) {
      codeIndex = index;
      [...codePanel.children].forEach((node, i) => node.classList.toggle("p7c-code-selected", i === index));
      hint.textContent = `CURSOR TARGET: ${code[index].slice(0, 6)} · ↑ SELECT · ENTER`;
    }
    function showCode() {
      if (codePanel) return;
      codePanel = document.createElement("div"); codePanel.className = "p7c-code";
      codePanel.setAttribute("aria-label", "Recovery memory fragments");
      code.forEach((line, index) => { const node = document.createElement("div"); node.textContent = line; node.dataset.codeFragment = index; codePanel.append(node); });
      layer.append(codePanel);
    }
    function codeGlitch() {
      setMode("code"); select(-1); menu.removeAttribute("tabindex");
      terminal.dataset.running = "false"; spider.classList.remove("p7c-typing");
      layer.classList.remove("p7c-screen-tear"); recovery.classList.remove("p7c-screen-tear");
      showCode(); selectCode(0);
    }
    function repair() {
      setMode("repair"); save(); hint.textContent = "↑ ↓ SELECT · ENTER";
      spider = document.createElement("div"); spider.className = "p7o-spider p7c-repair-spider"; spider.innerHTML = spiderMarkup;
      put(spider, { x: innerWidth + 80, y: innerHeight * .56 }); layer.append(spider);
      later(() => {
        const r = terminal.getBoundingClientRect(); spider.style.transition = "left 1.2s linear, top 1.2s linear";
        put(spider, { x: r.left + r.width / 2, y: r.top - 34 });
      }, 50);
      later(() => {
        spider.classList.add("p7c-typing"); terminal.dataset.running = "true";
        print("root@recovery:~# restore --missing-options");
      }, 1350);
      later(() => print("repair option_table --force --keep-layer"), 2050);
      later(() => {
        print("write display.map -> cursor.dispatch");
        layer.classList.add("p7c-screen-tear"); recovery.classList.add("p7c-screen-tear");
      }, 2850);
      later(() => print("E: CURSOR TARGET MISMATCH / critical map exposed"), 3500);
      later(codeGlitch, 4200);
    }
    function finalScene() {
      timers.forEach(clearTimeout); timers.clear(); setMode("corrupted");
      terminal.remove(); spider?.remove(); hint.remove();
      layer.querySelectorAll(".p7c-blast,.p7c-terminal-shard").forEach(node => node.remove());
      layer.classList.remove("p7c-screen-tear"); recovery.classList.remove("p7c-screen-tear");
      layer.classList.add("p7c-final"); recovery.classList.add("p7c-final");
      showCode(); codePanel.classList.add("p7c-code-broken");
      [...codePanel.children].forEach((node, i) => { node.classList.remove("p7c-code-selected"); node.textContent = `${code[i].slice(0, 6)}  ${["ENTRY LOST ▓▓▓", "DISPATCH TABLE: NULL", "FRAMEBUFFER ▒ UNBOUND", "RECOVERY MAP: INVALID", "EXEC GUARD: ▓▒░", "FALLBACK POINTER: ???"][i]}`; });
      select(-1); menu.removeAttribute("tabindex"); layer.inert = true;
      save("corrupted");
      window.HackuleanRecoveryVacuum.start({ layer, recovery, spiderMarkup });
    }
    function corrupt() {
      setMode("exploding"); menu.removeAttribute("tabindex"); hint.textContent = "E: RECOVERY MAP CORRUPTED";
      print(`write ${code[codeIndex].slice(0, 6)} -> ▓▒░ / invalid target`);
      terminal.dataset.running = "false";
      layer.classList.add("p7c-screen-tear"); recovery.classList.add("p7c-screen-tear");
      const r = terminal.getBoundingClientRect(), point = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      terminal.classList.add("p7c-terminal-exploding"); spider.classList.add("p7c-spider-erased");
      for (let i = 0; i < 12; i++) {
        const shard = document.createElement("div"); shard.className = "p7c-terminal-shard";
        shard.textContent = ["0x00", "▓▓", "ERR", "{ }", "/!/"][i % 5];
        put(shard, point); shard.style.setProperty("--shard-x", `${Math.cos(i * Math.PI / 6) * innerWidth * .5}px`);
        shard.style.setProperty("--shard-y", `${Math.sin(i * Math.PI / 6) * innerHeight * .5}px`); layer.append(shard);
      }
      const blast = document.createElement("div"); blast.className = "p7c-blast"; put(blast, point); layer.append(blast);
      later(() => { terminal.remove(); spider.remove(); layer.classList.add("p7c-final"); recovery.classList.add("p7c-final"); }, 1000);
      later(finalScene, 1800);
    }
    layer.inert = false; terminal.inert = true;
    menu.setAttribute("role", "listbox"); menu.setAttribute("aria-label", "Glitched Recovery options"); menu.tabIndex = 0;
    options.forEach((node, i) => { node.id = `p7c-option-${i}`; node.setAttribute("role", "option"); });
    applyDeletions(); select(available()[0] ?? -1); setMode("options"); hint.textContent = "↑ ↓ SELECT · ENTER";
    document.addEventListener("keydown", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || !["ArrowUp", "ArrowDown", "Enter"].includes(event.key) || ["exploding", "corrupted"].includes(mode)) return;
      event.preventDefault();
      if (mode === "code") {
        if (event.key === "ArrowUp") {
          codeBag = codeBag.filter(index => index !== codeIndex);
          if (!codeBag.length) codeBag = code.map((_, i) => i).filter(i => i !== codeIndex);
          selectCode(codeBag.splice(Math.floor(Math.random() * codeBag.length), 1)[0]);
        } else if (event.key === "Enter") corrupt();
        return;
      }
      const entries = available();
      if (event.key === "Enter") {
        if (selected < 0 || deleted.has(selected)) return;
        deleted.add(selected); applyDeletions(); select(entries.find(i => !deleted.has(i)) ?? -1); save();
        if (mode === "options") repair();
      } else if (entries.length) {
        const delta = event.key === "ArrowUp" ? -1 : 1;
        select(entries[(entries.indexOf(selected) + delta + entries.length) % entries.length]);
      }
    }, { signal: controls.signal });
    window.addEventListener("pagehide", () => { timers.forEach(clearTimeout); controls.abort(); }, { signal: controls.signal });
    if (saved?.phase === "corrupted") finalScene();
    else {
      menu.focus({ preventScroll: true });
      if (saved?.phase === "repair" || deleted.size) repair();
    }
  }
  window.HackuleanRecoveryCritical = Object.freeze({ start });
})();
