(() => {
  const KEY = "hackulean_puzzle07_emergency_desktop";
  const apps = { files: "File Manager", tasks: "Task Manager", network: "Network Settings", services: "Service Manager", disk: "Disk Utility", certificates: "Certificate Manager", logs: "System Logs", terminal: "Terminal" };
  function start({ container, onPhase }) {
    const library = window.HackuleanDesktopModel;
    let saved;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (_) {}
    let state = library.restore(saved?.state), z = 20, drag = null, offered = false;
    const model = library.forRun(state.seed);
    const { generation, expired, staleGateway, staleResolver, root, retiredRoot, helper, pid, cache, cacheSize, broker, target, backup, staleBackup } = model.scenario;
    const events = new AbortController(), windows = new Map(), errors = new Map();
    const hiddenErrors = new Set(Array.isArray(saved?.hiddenErrors) ? saved.hiddenErrors : []);
    const updateWording = line => line.replaceAll("SIMULATED RECOVERY COMMANDS", "RECOVERY COMMANDS").replaceAll("Unknown simulated command.", "Unknown command.").replaceAll("the simulated recovery filesystem", "the recovery filesystem");
    const log = Array.isArray(saved?.log) ? saved.log.filter(line => typeof line === "string").slice(-40).map(updateWording) : ["BOOT: ten recovery faults detected.", `PROC: PID ${pid} ${helper} holds the recovery volume lock.`, "DISK: abandoned downloads recorded in /docs/repair-notes.txt.", "TRUST: policy stored in /vault/trust-policy.txt.", `BROKER: catalog target ${target}; index missing.`];
    const transcript = Array.isArray(saved?.transcript) ? saved.transcript.filter(line => typeof line === "string").slice(-30).map(updateWording) : ["RECOVERY TERMINAL — type help for supported commands."];
    const draft = { gateway: typeof saved?.draft?.gateway === "string" ? saved.draft.gateway : staleGateway, resolver: typeof saved?.draft?.resolver === "string" ? saved.draft.resolver : staleResolver };
    container.replaceChildren(); container.className = "pek-challenge ped-challenge";
    container.innerHTML = '<h2 tabindex="-1">CHALLENGE 03 — ERROR DESKTOP</h2><p>WARDEN: Investigate the failures using this recovery desktop. Closing a message does not repair its cause. Your repairs are saved.</p><div class="ped-summary" role="status"></div><section class="ped-desktop" aria-label="Recovery desktop"><div class="ped-workarea"><div class="ped-shortcuts"></div></div><nav class="ped-taskbar" aria-label="Desktop taskbar"><label>Programs <select class="ped-launcher"><option value="">Open a program…</option></select></label><button type="button" class="ped-show-desktop">Show desktop</button><button type="button" class="ped-show-errors">Show errors</button><div class="ped-tabs"></div></nav></section><p class="ped-notice" role="status">Use the Programs menu even when error windows cover the desktop. Drag title bars to rearrange windows.</p>';
    const area = container.querySelector(".ped-workarea"), shortcuts = container.querySelector(".ped-shortcuts"), launcher = container.querySelector(".ped-launcher"), tabs = container.querySelector(".ped-tabs"), notice = container.querySelector(".ped-notice");
    function button(text, fn) { const node = document.createElement("button"); node.type = "button"; node.textContent = text; node.addEventListener("click", fn); return node; }
    function text(parent, content, tag = "p") { const node = document.createElement(tag); node.textContent = content; parent.append(node); return node; }
    function select(parent, label, values) {
      const field = document.createElement("label"), node = document.createElement("select"); field.append(`${label} `, node);
      values.forEach(([value, name]) => { const option = document.createElement("option"); option.value = value; option.textContent = name; node.append(option); }); parent.append(field); return node;
    }
    function save() {
      const workspace = [...windows].map(([id, win]) => ({ id, x: win.x, y: win.y, minimized: win.node.hidden, file: win.file }));
      try { localStorage.setItem(KEY, JSON.stringify({ state, log, transcript, draft, hiddenErrors: [...hiddenErrors], workspace })); } catch (_) {}
    }
    function clampWindow(win) {
      win.x = Math.max(0, Math.min(win.x, area.clientWidth - win.node.offsetWidth));
      win.y = Math.max(0, Math.min(win.y, area.clientHeight - 45));
      win.node.style.left = `${win.x}px`; win.node.style.top = `${win.y}px`;
    }
    function focus(win) { win.node.hidden = false; win.node.style.zIndex = ++z; clampWindow(win); }
    function updateTabs() {
      tabs.replaceChildren(); windows.forEach((win, id) => { const tab = button(apps[id], () => { focus(win); save(); }); tab.dataset.appTab = id; tabs.append(tab); });
    }
    function titlebar(node, title, close, minimize) {
      const bar = document.createElement("div"); bar.className = "ped-titlebar";
      text(bar, title, "strong");
      const controls = document.createElement("span");
      if (minimize) { const min = button("−", minimize); min.setAttribute("aria-label", `Minimize ${title}`); controls.append(min); }
      const shut = button("×", close); shut.setAttribute("aria-label", `Close ${title}`); controls.append(shut); bar.append(controls); node.append(bar); return bar;
    }
    function draggable(win, bar) {
      bar.addEventListener("pointerdown", event => {
        if (event.target.closest("button") || event.button !== 0) return;
        focus(win); drag = { win, x: event.clientX - win.x, y: event.clientY - win.y, pointer: event.pointerId };
        bar.setPointerCapture(event.pointerId); event.preventDefault();
      }, { signal: events.signal });
      bar.addEventListener("pointermove", event => {
        if (!drag || drag.win !== win || drag.pointer !== event.pointerId) return;
        win.x = event.clientX - drag.x; win.y = event.clientY - drag.y; clampWindow(win);
      }, { signal: events.signal });
      const end = () => { if (drag?.win === win) { drag = null; save(); } };
      bar.addEventListener("pointerup", end, { signal: events.signal }); bar.addEventListener("pointercancel", end, { signal: events.signal });
    }
    function refreshErrors() {
      const pending = model.pending(state), ids = new Set(pending.map(error => error.id));
      errors.forEach((win, id) => { if (!ids.has(id) || hiddenErrors.has(id)) { win.node.remove(); errors.delete(id); } });
      pending.forEach((error, index) => {
        if (errors.has(error.id) || hiddenErrors.has(error.id)) return;
        const node = document.createElement("section"); node.className = "hk-error-window ped-error"; node.dataset.error = error.id; node.setAttribute("aria-label", error.code);
        const win = { node, x: 18 + index % 4 * 45, y: 18 + index % 5 * 38 };
        const hide = () => { hiddenErrors.add(error.id); refreshErrors(); save(); };
        const bar = titlebar(node, error.code, hide); bar.classList.add("hk-error-bar");
        const content = document.createElement("div"); content.className = "hk-error-content"; text(content, "System exception", "h3"); text(content, error.text); node.append(content, button("Hide message", hide));
        area.append(node); node.style.zIndex = index + 1; clampWindow(win); draggable(win, bar); errors.set(error.id, win);
        node.addEventListener("pointerdown", () => { node.style.zIndex = ++z; });
      });
      container.querySelector(".ped-summary").textContent = pending.length ? `${10 - pending.length}/10 faults repaired · ${pending.length} unresolved` : "CHALLENGE 03 PASSED — all ten faults repaired. The Warden offers you the emergency keys.";
      container.dataset.phase = pending.length ? "repairing" : "passed";
      onPhase(pending.length ? "desktop" : "keys-offered");
      if (!pending.length && !offered) {
        offered = true;
        queueMicrotask(() => window.HackuleanWardenFinale.offer({ container, onPhase, onBegin: () => { save(); events.abort(); } }));
      }
    }
    function operate(action, value) {
      const result = model.act(state, action, value); state = result.state;
      log.push(result.message); if (log.length > 40) log.shift(); notice.textContent = result.message;
      if (action === "command") { transcript.push(`root@recovery:~# ${value}`, result.message); transcript.splice(0, Math.max(0, transcript.length - 30)); }
      windows.forEach((win, id) => renderApp(id, win)); refreshErrors(); save();
    }
    function renderApp(id, win) {
      const body = win.body;
      // Preserve the command input while output or other programs update.
      const command = id === "terminal" ? body.querySelector("input")?.value || "" : "";
      body.replaceChildren();
      if (id === "files") {
        const paths = ["/docs/repair-notes.txt", "/system/route.map", backup, staleBackup, "/vault/trust-policy.txt", target];
        const picker = select(body, "File", paths.map(path => [path, path])); picker.value = paths.includes(win.file) ? win.file : paths[0];
        const content = text(body, model.file(picker.value, state), "pre");
        picker.addEventListener("change", () => { win.file = picker.value; content.textContent = model.file(picker.value, state); save(); });
        const source = select(body, "Restore route map from", model.orderOptions([[`v${expired}`, `Generation ${expired} backup`], [`v${generation}`, `Generation ${generation} backup`]]));
        body.append(button(state.manifest ? "Verify restored map" : "Restore selected backup", () => operate("restore-file", source.value)));
      } else if (id === "tasks") {
        text(body, `PID ${pid} — ${helper}: ${state.rogueStopped ? "STOPPED" : "RUNNING"}\nStartup registration: ${state.startupDisabled ? "DISABLED" : "ENABLED"}\nPID 7 — desktop-host: RUNNING (protected)`, "pre");
        const process = select(body, "Process", model.orderOptions([["helper", `${pid} — ${helper}`], ["desktop", "7 — desktop-host"]]));
        body.append(button("Disable startup entry", () => operate("disable-startup", process.value)), button("End process", () => operate("end-process", process.value)));
      } else if (id === "disk") {
        text(body, `Recovery volume: ${state.mounted ? "READ-WRITE" : "READ-ONLY"}\nFree space: ${state.cacheCleared ? 64 + cacheSize : 64} MB\nRepair reserve: 256 MB`, "pre");
        const cleanup = select(body, "Cleanup target", model.orderOptions([["audit", "/logs/audit — required records"], ["cache", `${cache} — ${cacheSize} MB`]]));
        body.append(button("Clean selected target", () => operate("cleanup", cleanup.value)), button("Remount read-write", () => operate("mount")));
      } else if (id === "network") {
        for (const [key, label] of [["gateway", "Gateway"], ["resolver", "DNS resolver"]]) {
          const field = document.createElement("label"), input = document.createElement("input"); field.append(`${label} `, input);
          input.value = draft[key]; input.dataset.setting = key; input.disabled = state.network; input.autocomplete = "off";
          input.addEventListener("input", () => { draft[key] = input.value; save(); }); body.append(field);
        }
        text(body, state.network ? "Route verified and committed." : "Expected route settings are defined by /system/route.map.");
        body.append(button("Apply network settings", () => operate("network", draft)), button("Synchronize system time", () => operate("sync-time")));
        text(body, `Clock: ${state.clock ? "SYNCHRONIZED" : "UNTRUSTED"}`);
      } else if (id === "certificates") {
        text(body, "Compare the root fingerprint against the vault trust policy before importing.");
        const certificate = select(body, "Certificate", model.orderOptions([["11:DE:00:06", "Development root — 11:DE:00:06"], [root, `Recovery authority — ${root}`], [retiredRoot, `Recovery authority — ${retiredRoot}`]]));
        body.append(button("Verify and trust root", () => operate("trust", certificate.value))); text(body, state.certificate ? "Recovery root installed." : "No trusted recovery authority.");
      } else if (id === "services") {
        text(body, `${broker}: ${state.broker ? "RUNNING" : "STOPPED"}\nDependencies: network, clock, recovery certificate\ndesktop-host: RUNNING\ndiagnostics: RUNNING`, "pre");
        const service = select(body, "Service", model.orderOptions([["broker", broker], ["desktop", "desktop-host"], ["diagnostics", "diagnostics"]]));
        body.append(button("Start service", () => operate("start-service", service.value)));
      } else if (id === "logs") {
        text(body, log.join("\n\n"), "pre");
      } else if (id === "terminal") {
        const output = text(body, transcript.join("\n\n"), "pre"); output.className = "ped-terminal-output";
        const form = document.createElement("form"), input = document.createElement("input"); input.setAttribute("aria-label", "Terminal command"); input.autocomplete = "off"; input.spellcheck = false; input.value = command;
        const run = document.createElement("button"); run.type = "submit"; run.textContent = "Run"; form.append(input, run); body.append(form);
        form.addEventListener("submit", event => { event.preventDefault(); const value = input.value.trim(); if (!value) return; input.value = ""; operate("command", value); win.body.querySelector("input").focus({ preventScroll: true }); });
        output.scrollTop = output.scrollHeight;
      }
    }
    function openApp(id, restored) {
      if (!apps[id]) return;
      if (windows.has(id)) { focus(windows.get(id)); save(); return; }
      const node = document.createElement("section"); node.className = "ped-window"; node.dataset.app = id; node.setAttribute("role", "region"); node.setAttribute("aria-label", apps[id]);
      const win = { node, body: document.createElement("div"), x: Number.isFinite(restored?.x) ? restored.x : 24 + windows.size * 18, y: Number.isFinite(restored?.y) ? restored.y : 20 + windows.size * 16, file: restored?.file };
      const bar = titlebar(node, apps[id], () => { node.remove(); windows.delete(id); updateTabs(); save(); }, () => { node.hidden = true; save(); });
      win.body.className = "ped-app-body"; node.append(win.body); area.append(node); windows.set(id, win); renderApp(id, win); focus(win); draggable(win, bar);
      node.addEventListener("pointerdown", () => { node.style.zIndex = ++z; });
      if (restored?.minimized) node.hidden = true;
      updateTabs(); save();
    }
    Object.entries(apps).forEach(([id, name]) => {
      const option = document.createElement("option"); option.value = id; option.textContent = name; launcher.append(option);
      const icon = button(name, () => openApp(id)); icon.dataset.shortcut = id; shortcuts.append(icon);
    });
    launcher.addEventListener("change", () => { openApp(launcher.value); launcher.value = ""; }, { signal: events.signal });
    container.querySelector(".ped-show-desktop").addEventListener("click", () => { windows.forEach(win => win.node.hidden = true); model.pending(state).forEach(error => hiddenErrors.add(error.id)); refreshErrors(); save(); }, { signal: events.signal });
    container.querySelector(".ped-show-errors").addEventListener("click", () => { hiddenErrors.clear(); refreshErrors(); errors.forEach(win => focus(win)); save(); }, { signal: events.signal });
    window.addEventListener("resize", () => { windows.forEach(win => { if (!win.node.hidden) clampWindow(win); }); errors.forEach(clampWindow); }, { signal: events.signal });
    window.addEventListener("pagehide", () => { save(); events.abort(); }, { once: true });
    refreshErrors();
    if (Array.isArray(saved?.workspace)) saved.workspace.slice(0, 8).forEach(win => { if (win && apps[win.id]) openApp(win.id, win); });
    save(); container.querySelector("h2").focus({ preventScroll: true });
  }
  window.HackuleanEmergencyDesktop = Object.freeze({ start });
})();
