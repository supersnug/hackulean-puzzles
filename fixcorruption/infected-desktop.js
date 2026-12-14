(() => {
  const KEY = "hackulean_puzzle05_infected_desktop";
  function read() { try { const saved = JSON.parse(localStorage.getItem(KEY)); return saved?.version === 1 ? saved : null; } catch (_) { return null; } }
  function hasSave() { return Boolean(read()); }
  function enter() {
    if (hasSave() || document.querySelector(".pid-desktop")) return;
    try { localStorage.setItem(KEY, JSON.stringify({ version: 1, state: window.HackuleanInfectedDesktopModel.initial() })); } catch (_) {}
    const panel = document.getElementById("viewer-intro");
    panel.inert = true; panel.classList.add("pid-scam-falling");
    const timer = setTimeout(() => start({ reveal: true }), 1300);
    window.addEventListener("pagehide", () => clearTimeout(timer), { once: true });
  }
  function start({ reveal = false } = {}) {
    if (document.querySelector(".pid-desktop")) return;
    const library = window.HackuleanInfectedDesktopModel, saved = read();
    let state = library.restore(saved?.state), z = 10;
    const model = library.forRun(state.seed);
    const hints = Object.fromEntries(model.actions.filter(action => Number.isFinite(saved?.hints?.[action.id])).map(action => [action.id, saved.hints[action.id]]));
    const draft = saved?.draft && typeof saved.draft === "object" && !Array.isArray(saved.draft) ? saved.draft : {};
    const log = Array.isArray(saved?.log) ? saved.log.filter(s => typeof s === "string").slice(-100) : ["Desktop protection session started. Sixteen payloads detected; evidence capture pending."];
    const transcript = Array.isArray(saved?.transcript) ? saved.transcript.filter(s => typeof s === "string").map(line => line.replace("ARCHIVE MAINTENANCE TERMINAL. Type help for commands.", "OS MANAGEMENT CONSOLE ONLINE. Review the maintenance guide, then execute each operation.").replace("Type help for commands.", "Review the maintenance guide, then execute each operation.")) : ["OS MANAGEMENT CONSOLE ONLINE. Review the maintenance guide, then execute each operation."];
    const windows = new Map(), errors = new Map(), hiddenErrors = new Set(Array.isArray(saved?.hiddenErrors) ? saved.hiddenErrors : []), events = new AbortController();
    let restoring = true;
    document.body.classList.add("p5-desktop-mode");
    document.getElementById("viewer-intro").classList.add("hidden");
    document.querySelectorAll(".p5-spider-arrival,.p5-repair-download").forEach(node => node.remove());
    if (!reveal) document.querySelector(".p5-infection-layer")?.remove();
    const desktop = document.createElement("main"); desktop.className = "pid-desktop";
    if (reveal) { desktop.classList.add("pid-entering"); desktop.inert = true; }
    desktop.innerHTML = '<header class="pid-top"><div><strong>ARCHIVE OS // INCIDENT 05</strong><span class="pid-phase"></span></div><span class="pid-save">AUTOSAVE · UNTImED</span></header><section class="pid-workarea" aria-label="Desktop workspace"><div class="pid-wallpaper"><h1>CONTAIN. TRACE. RESTORE.</h1><p class="pid-progress"></p></div><nav class="pid-shortcuts" aria-label="Desktop programs"></nav></section><p class="pid-notice" role="status"></p><nav class="pid-taskbar" aria-label="Desktop taskbar"><label>Programs <select class="pid-launcher"><option value="">Open…</option></select></label><button type="button" data-desktop>Desktop</button><button type="button" data-errors>Errors</button><div class="pid-tabs"></div></nav>';
    document.body.append(desktop);
    const area = desktop.querySelector(".pid-workarea"), tabs = desktop.querySelector(".pid-tabs"), launcher = desktop.querySelector(".pid-launcher"), notice = desktop.querySelector(".pid-notice");
    function text(parent, value, tag = "p") { const node = document.createElement(tag); node.textContent = value; parent.append(node); return node; }
    function button(parent, label, handler) { const node = document.createElement("button"); node.type = "button"; node.textContent = label; node.addEventListener("click", handler); parent.append(node); return node; }
    function save() {
      if (restoring) return;
      const workspace = [...windows].map(([id, win]) => ({ id, x: win.x, y: win.y, minimized: win.node.hidden, maximized: win.maximized, file: win.file, order: Number(win.node.style.zIndex) || 0, scroll: win.body.scrollTop }));
      try { localStorage.setItem(KEY, JSON.stringify({ version: 1, state, draft, hints, workspace, log, transcript, hiddenErrors: [...hiddenErrors] })); desktop.querySelector(".pid-save").textContent = "SAVED · UNTIMED"; }
      catch (_) { desktop.querySelector(".pid-save").textContent = "SAVE UNAVAILABLE"; }
    }
    function clamp(win) {
      if (win.maximized) return;
      win.x = Math.max(0, Math.min(win.x, Math.max(0, area.clientWidth - win.node.offsetWidth)));
      win.y = Math.max(0, Math.min(win.y, Math.max(0, area.clientHeight - 45)));
      win.node.style.left = `${win.x}px`; win.node.style.top = `${win.y}px`;
    }
    function focus(win) { win.node.hidden = false; win.node.style.zIndex = ++z; clamp(win); }
    function taskbar() {
      tabs.replaceChildren(); windows.forEach((win, id) => {
        const tab = button(tabs, win.title, () => { focus(win); save(); }); tab.dataset.tab = id; tab.setAttribute("aria-label", `Restore ${win.title}`);
      });
    }
    function draggable(win, bar) {
      let drag;
      bar.addEventListener("pointerdown", event => {
        if (event.button !== 0 || event.target.closest("button") || win.maximized) return;
        focus(win); drag = { id: event.pointerId, x: event.clientX - win.x, y: event.clientY - win.y };
        bar.setPointerCapture(event.pointerId); event.preventDefault();
      }, { signal: events.signal });
      bar.addEventListener("pointermove", event => {
        if (!drag || drag.id !== event.pointerId) return;
        win.x = event.clientX - drag.x; win.y = event.clientY - drag.y; clamp(win);
      }, { signal: events.signal });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => bar.addEventListener(type, () => { if (drag) { drag = null; save(); } }, { signal: events.signal }));
    }
    function titlebar(win, close, minimize, maximize) {
      const bar = document.createElement("header"); bar.className = "pid-titlebar"; text(bar, win.title, "strong");
      const controls = document.createElement("span"); bar.append(controls);
      if (minimize) button(controls, "−", minimize).setAttribute("aria-label", `Minimize ${win.title}`);
      if (maximize) button(controls, "□", maximize).setAttribute("aria-label", `Maximize ${win.title}`);
      button(controls, "×", close).setAttribute("aria-label", `Close ${win.title}`);
      win.node.append(bar); draggable(win, bar);
    }
    const faults = [
      { id: "outbound", until: "isolate", title: "UNTRUSTED DELIVERY ROUTE", detail: "The installer is still connected. Capture its evidence before isolating the external interface." },
      { id: "respawn", until: "stop", title: "PROCESSES KEEP RETURNING", detail: "Two unsigned children share a supervisor. Stopping a child alone will not hold." },
      { id: "archive", until: "manifest", title: "ARCHIVE RECORDS DAMAGED", detail: "Route fragments and signed snapshots are present. Recover working space and mount the archive first." },
      { id: "persistence", until: "proxy", title: "RELAUNCH MECHANISMS ACTIVE", detail: "The repaired incident report can identify the scheduler, login, and browser persistence chain." },
      { id: "trust", until: "integrity", title: "TRUST CHAIN UNAVAILABLE", detail: "Network, time, certificates, and services must agree before the boot scan is trustworthy." },
      { id: "root", until: "seal", title: "BOOT INTEGRITY UNVERIFIED", detail: "A clean process list is not proof of a clean boot. Complete the root audit after rebuilding trusted services." },
    ];
    function refreshErrors() {
      faults.forEach((fault, i) => {
        if (state.done.includes(fault.until) || hiddenErrors.has(fault.id)) { errors.get(fault.id)?.node.remove(); errors.delete(fault.id); return; }
        if (errors.has(fault.id)) return;
        const node = document.createElement("section"); node.className = "pid-error"; node.dataset.error = fault.id;
        const win = { node, x: 145 + i % 3 * 25, y: 45 + i * 30, title: fault.title };
        const hide = () => { hiddenErrors.add(fault.id); refreshErrors(); save(); };
        titlebar(win, hide); text(node, fault.detail); button(node, "Hide message", hide);
        area.append(node); node.style.zIndex = i + 1; errors.set(fault.id, win); clamp(win);
        node.addEventListener("pointerdown", () => { node.style.zIndex = ++z; });
      });
    }
    function refresh() {
      const phase = model.phase(state), clean = phase === 5;
      desktop.dataset.phase = clean ? "clean" : String(phase + 1);
      desktop.querySelector(".pid-phase").textContent = clean ? "SYSTEM CLEAN — CASE CLOSED" : `CASE ${phase + 1}/5 · ${model.phases[phase]}`;
      desktop.querySelector(".pid-progress").textContent = `${state.done.length}/${model.actions.length} verified repairs · ${clean ? "Archive integrity restored. Desktop ready." : "Progress is saved. Use Casebook for your investigation."}`;
      desktop.querySelector("h1").textContent = clean ? "ARCHIVE RESTORED" : "CONTAIN. TRACE. RESTORE.";
      refreshErrors();
    }
    function commit(result, command) {
      state = result.state; notice.textContent = result.message; log.push(result.message); log.splice(0, Math.max(0, log.length - 100));
      if (command) { transcript.push(`archive> ${command}`, result.message); transcript.splice(0, Math.max(0, transcript.length - 60)); }
      windows.forEach(render); refresh(); save();
      if (model.phase(state) === 5) window.HackuleanDesktopRuins.begin(desktop);
    }
    function renderActions(win, app) {
      const phase = model.phase(state);
      model.actions.filter(action => action.app === app && action.phase === phase).forEach(action => {
        const done = state.done.includes(action.id);
        const section = document.createElement("details"); section.className = "pid-operation"; section.dataset.operation = action.id;
        section.open = true;
        text(section, `${done ? "✓ " : ""}${action.title}`, "summary");
        if (done) text(section, action.success);
        else {
          const deps = action.deps.filter(id => !state.done.includes(id));
          if (deps.length) text(section, `Requires: ${deps.map(id => model.actions.find(a => a.id === id).title).join(", ")}.`);
          const form = document.createElement("form");
          action.fields.forEach(field => {
            const label = document.createElement("label"); text(label, field.label, "span");
            const node = document.createElement(field.options ? "select" : "input"); node.name = field.key;
            node.setAttribute("aria-label", field.label); node.dataset.field = field.key;
            if (field.options) { const empty = document.createElement("option"); empty.value = ""; empty.textContent = "Choose…"; node.append(empty); field.options.forEach(value => { const option = document.createElement("option"); option.value = value; option.textContent = value; node.append(option); }); }
            else { node.placeholder = field.placeholder || "Enter value from the evidence"; node.autocomplete = "off"; node.spellcheck = false; }
            const key = `${action.id}:${field.key}`; node.value = typeof draft[key] === "string" ? draft[key] : "";
            node.addEventListener("input", () => { draft[key] = node.value; save(); }); node.addEventListener("change", () => { draft[key] = node.value; save(); });
            label.append(node); form.append(label);
          });
          const submit = document.createElement("button"); submit.type = "submit"; submit.textContent = "Verify and apply"; form.append(submit);
          form.addEventListener("submit", event => { event.preventDefault(); commit(model.apply(state, action.id, Object.fromEntries(new FormData(form)))); }); section.append(form);
        }
        win.body.append(section);
      });
    }
    function render(win) {
      const scroll = win.body.scrollTop; win.body.replaceChildren();
      const records = model.files(state);
      if (win.id.startsWith("doc:")) {
        text(win.body, records[win.file] || "Record unavailable.", "pre");
      } else if (win.id === "casebook") {
        const phase = model.phase(state);
        text(win.body, phase === 5 ? "CASE CLOSED" : `CASE ${phase + 1}: ${model.phases[phase]}`, "h2");
        const descriptions = ["Contain the installers without damaging the protected desktop or evidence. Compare traffic and process records before committing changes.", "Rebuild damaged records by comparing fragment offsets, signatures, and archive requirements. Reconstruct the event timeline to recover the encrypted report.", "Use the recovered report to distinguish malicious relaunch mechanisms from legitimate look-alikes. Close every relaunch route before quarantine.", "Restore the internal network and trust chain, then bring services online in dependency order. The new integrity scan will expose the root infection.", "Compare both boot slots to the signed manifest. Assemble the repair authorization from recovered records; then restore, reindex, purge, and audit."];
        text(win.body, descriptions[phase] || "All repairs are verified. The clean desktop and your investigation records remain available.");
        const list = document.createElement("ol");
        model.actions.filter(a => a.phase === phase).forEach(action => { const li = document.createElement("li"); li.textContent = `${state.done.includes(action.id) ? "✓ " : "○ "}${action.title}`; list.append(li); }); win.body.append(list);
        const next = model.actions.find(a => !state.done.includes(a.id));
        if (next) {
          const request = button(win.body, "Show a lead", () => { hints[next.id] = Date.now() + 60000; updateHint(); save(); });
          request.dataset.hintRequest = next.id;
          const hint = text(win.body, ""); hint.className = "pid-lead"; hint.dataset.hint = next.id;
          updateHint();
        }
        const undo = button(win.body, "Undo last repair", () => commit(model.undo(state))); undo.disabled = !state.done.length;
        text(win.body, "Investigation notes", "h3"); const notes = document.createElement("textarea"); notes.setAttribute("aria-label", "Investigation notes"); notes.value = state.notes; notes.maxLength = 12000;
        notes.addEventListener("input", () => { state = { ...state, notes: notes.value }; save(); }); win.body.append(notes);
        text(win.body, "No timer or damage. Incorrect operations leave existing repairs intact. Hide error messages to clear your workspace; fix their causes to remove them permanently.");
      } else if (win.id === "files") {
        const picker = document.createElement("select"); picker.setAttribute("aria-label", "File path");
        Object.keys(records).forEach(path => { const option = document.createElement("option"); option.value = path; option.textContent = path; picker.append(option); });
        win.file = Object.hasOwn(records, win.file) ? win.file : "/docs/incident-brief.txt"; picker.value = win.file;
        win.body.append(picker); const content = text(win.body, records[win.file], "pre");
        picker.addEventListener("change", () => { win.file = picker.value; content.textContent = records[win.file]; save(); });
        button(win.body, "Pin this record in a separate window", () => open(`doc:${win.file}`, { file: win.file }));
      } else if (win.id === "terminal") {
        win.node.classList.add("pid-console-window");
        const status = document.createElement("div"); status.className = "pid-console-status";
        const phase = model.phase(state);
        status.innerHTML = "";
        const dot = document.createElement("span"); dot.className = "pid-console-dot"; dot.setAttribute("aria-hidden", "true");
        status.append(dot);
        const label = document.createElement("span");
        label.textContent = phase === 5 ? `ONLINE · ${state.done.length}/30 repairs sealed` : `ONLINE · ${state.done.length}/30 repairs · ${model.phases[phase]}`;
        status.append(label); win.body.append(status);
        const output = text(win.body, transcript.join("\n\n"), "pre"); output.className = "pid-console-output";
        const push = message => { transcript.push(message); transcript.splice(0, Math.max(0, transcript.length - 60)); output.textContent = transcript.join("\n\n"); output.scrollTop = output.scrollHeight; };
        const row = document.createElement("div"); row.className = "pid-console-row"; win.body.append(row);
        button(row, "Show maintenance guide", () => { push(records["/docs/management-guide.txt"]); save(); });
        button(row, "Refresh status", () => { push(`STATUS: ${state.done.length}/30 verified repairs. ${model.phase(state) === 5 ? "System clean." : model.phases[model.phase(state)]}`); save(); });
        model.actions.filter(action => action.app === "terminal").forEach(action => {
          const card = document.createElement("section"); card.className = "pid-console-card"; card.dataset.operation = action.id;
          text(card, `${state.done.includes(action.id) ? "✓ " : ""}${action.title}`, "h3");
          if (state.done.includes(action.id)) { text(card, action.success); }
          else {
            const blocked = action.deps.filter(id => !state.done.includes(id));
            if (blocked.length || action.phase > model.phase(state)) {
              text(card, action.id === "seal" && !state.done.includes("purge") ? "Locked until quarantine purge completes." : blocked.length ? `Locked: ${blocked.map(id => model.actions.find(a => a.id === id).title).join(", ")}.` : "Available in the final case stage.");
            } else if (action.id === "rebuild") {
              text(card, "Rebuilds the archive index from the restored boot image. See the maintenance guide for the required target.");
              const form = document.createElement("form");
              const labelEl = document.createElement("label"); text(labelEl, "Target volume", "span");
              const target = document.createElement("input"); target.name = "target"; target.setAttribute("aria-label", "Rebuild target volume"); target.placeholder = "/archive"; target.autocomplete = "off"; target.spellcheck = false;
              target.value = typeof draft["rebuild:target"] === "string" ? draft["rebuild:target"] : "";
              target.addEventListener("input", () => { draft["rebuild:target"] = target.value; save(); });
              labelEl.append(target); form.append(labelEl);
              const run = document.createElement("button"); run.type = "submit"; run.textContent = "Execute rebuild"; form.append(run);
              form.addEventListener("submit", event => { event.preventDefault(); commit(model.apply(state, "rebuild", { command: `index --rebuild ${target.value.trim()}` })); });
              card.append(form);
            } else {
              text(card, "Verifies the entire chain and seals the archive. See the maintenance guide for the required scope flag.");
              const form = document.createElement("form");
              const labelEl = document.createElement("label"); text(labelEl, "Audit scope", "span");
              const scope = document.createElement("select"); scope.name = "scope"; scope.setAttribute("aria-label", "Audit scope flag");
              ["", "--verify", "--seal"].forEach(value => { const option = document.createElement("option"); option.value = value; option.textContent = value === "" ? "Choose…" : value; scope.append(option); });
              scope.value = typeof draft["seal:scope"] === "string" ? draft["seal:scope"] : "";
              scope.addEventListener("change", () => { draft["seal:scope"] = scope.value; save(); });
              labelEl.append(scope); form.append(labelEl);
              const run = document.createElement("button"); run.type = "submit"; run.textContent = "Execute audit"; form.append(run);
              form.addEventListener("submit", event => { event.preventDefault(); commit(model.apply(state, "seal", { command: `audit ${scope.value}` })); });
              card.append(form);
            }
          }
          win.body.append(card);
        });
        text(win.body, "Console operations commit only when their prerequisites are satisfied. Incorrect entries change nothing.");
      } else {
        renderActions(win, win.id);
        if (win.id === "logs") { text(win.body, "Session journal", "h3"); text(win.body, log.join("\n\n"), "pre"); }
      }
      win.body.scrollTop = scroll;
    }
    function updateHint() {
      const hint = desktop.querySelector("[data-hint]");
      if (!hint) return;
      const action = model.actions.find(action => action.id === hint.dataset.hint);
      const readyAt = hints[action.id], request = desktop.querySelector("[data-hint-request]");
      request.disabled = readyAt !== undefined;
      if (readyAt === undefined) { hint.textContent = "Request a lead · analysis takes 60 seconds."; return; }
      const remaining = Math.max(0, Math.ceil((readyAt - Date.now()) / 1000));
      request.textContent = remaining ? `Analyzing… ${remaining}s` : "Lead available";
      hint.textContent = remaining ? "Tracing a lead. You can continue investigating while you wait." : action.clue ? `Look in ${action.clue}, then use ${model.apps[action.app]}.` : "Open Event Viewer and capture the incident evidence.";
    }
    function open(id, restored) {
      const doc = id.startsWith("doc:") ? id.slice(4) : null;
      if (!Object.hasOwn(model.apps, id) && !(doc && Object.hasOwn(model.files(state), doc))) return;
      if (windows.has(id)) { focus(windows.get(id)); save(); return; }
      const node = document.createElement("section"); node.className = "pid-window"; node.dataset.app = id; node.setAttribute("role", "region");
      const win = { id, title: doc ? doc.split("/").pop() : model.apps[id], file: doc || restored?.file, node, body: document.createElement("div"), x: Number.isFinite(restored?.x) ? restored.x : 150 + windows.size % 5 * 22, y: Number.isFinite(restored?.y) ? restored.y : 20 + windows.size % 5 * 25, maximized: restored?.maximized === true };
      node.setAttribute("aria-label", win.title);
      titlebar(win, () => { node.remove(); windows.delete(id); taskbar(); save(); }, () => { node.hidden = true; save(); }, () => { win.maximized = !win.maximized; node.classList.toggle("pid-maximized", win.maximized); clamp(win); save(); });
      win.body.className = "pid-window-body"; node.append(win.body); area.append(node); windows.set(id, win); node.classList.toggle("pid-maximized", win.maximized);
      render(win); focus(win); win.body.scrollTop = Number.isFinite(restored?.scroll) ? restored.scroll : 0;
      node.addEventListener("pointerdown", () => { node.style.zIndex = ++z; });
      if (restored?.minimized) node.hidden = true;
      taskbar(); save();
    }
    Object.entries(model.apps).forEach(([id, title], i) => {
      const option = document.createElement("option"); option.value = id; option.textContent = title; launcher.append(option);
      const icon = button(desktop.querySelector(".pid-shortcuts"), title, () => open(id)); icon.dataset.app = id; icon.style.setProperty("--app-hue", String(i * 27));
    });
    launcher.addEventListener("change", () => { open(launcher.value); launcher.value = ""; });
    desktop.querySelector("[data-desktop]").addEventListener("click", () => { windows.forEach(win => { win.node.hidden = true; }); faults.forEach(fault => hiddenErrors.add(fault.id)); refreshErrors(); save(); });
    desktop.querySelector("[data-errors]").addEventListener("click", () => { hiddenErrors.clear(); refreshErrors(); save(); });
    window.addEventListener("resize", () => { windows.forEach(win => { if (!win.node.hidden) clamp(win); }); errors.forEach(clamp); }, { signal: events.signal });
    const hintTimer = setInterval(updateHint, 250);
    const revealTimer = reveal ? setTimeout(() => {
      desktop.classList.remove("pid-entering"); desktop.inert = false;
      document.querySelector(".p5-infection-layer")?.remove();
    }, 4400) : 0;
    window.addEventListener("pagehide", () => { save(); events.abort(); clearInterval(hintTimer); clearTimeout(revealTimer); window.HackuleanDesktopRuins.cancel(); }, { once: true });
    refresh();
    if (Array.isArray(saved?.workspace)) saved.workspace.filter(win => win && typeof win.id === "string").slice(0, 24).sort((a, b) => (a.order || 0) - (b.order || 0)).forEach(win => open(win.id, win));
    else open("casebook");
    restoring = false; save();
    notice.textContent = model.phase(state) === 5 ? "Desktop restored. Your completed case is saved." : "Protected desktop ready. Open Casebook to begin; use the taskbar to reach programs behind errors.";
    if (model.phase(state) === 5) window.HackuleanDesktopRuins.resume(desktop);
  }
  window.HackuleanInfectedDesktop = Object.freeze({ start, enter, hasSave, read });
})();
