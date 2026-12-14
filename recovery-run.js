(() => {
  const key = "hackulean_recovery_1ae_run";
  const exitKey = "hackulean_recovery_1ae_unit_exit";
  const closeGraceMs = 3000;
  let save;

  function read() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return save = null;
      const run = JSON.parse(raw);
      if (Number.isInteger(run?.stage) && run.stage >= 0 && Array.isArray(run.transcript)) return save = run;
    } catch (_) {}
    return save ?? null;
  }

  function write(run) {
    save = run;
    try { localStorage.setItem(key, JSON.stringify(run)); } catch (_) {}
  }

  function watchKey(storageKey, update) {
    window.addEventListener("storage", event => {
      if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) update();
    });
  }

  function onChange(update) { watchKey(key, update); }

  function readExit() {
    try { return JSON.parse(localStorage.getItem(exitKey)); } catch (_) { return null; }
  }

  function writeExit(exit) {
    try { localStorage.setItem(exitKey, JSON.stringify(exit)); } catch (_) {}
  }

  function armUnitExit() {
    const unit = `${Date.now()}-${Math.random()}`;
    let navigating = false;
    const announceOpen = () => writeExit({ unit, closedAt: readExit()?.closedAt ?? null });
    announceOpen();

    window.navigation?.addEventListener("navigate", event => {
      if (!event.destination.sameDocument) {
        navigating = true;
        event.signal.addEventListener("abort", () => { navigating = false; }, { once: true });
      }
    });
    window.addEventListener("pageshow", event => {
      if (event.persisted) {
        navigating = false;
        announceOpen();
      }
    });
    window.addEventListener("pagehide", event => {
      if (navigating || event.persisted) return;
      const exit = readExit();
      if (exit?.unit === unit) writeExit({ ...exit, leftAt: Date.now() });
    });
  }

  function watchUnitExit(onClosed) {
    let timer;
    function checkExit() {
      window.clearTimeout(timer);
      const exit = readExit();
      if (exit?.closedAt) {
        onClosed?.(exit.closedAt);
        return;
      }
      if (!exit?.leftAt) return;
      // A resumed recovery document can cancel a departure before it is recorded.
      timer = window.setTimeout(() => {
        const current = readExit();
        if (current?.unit === exit.unit && current.leftAt === exit.leftAt && !current.closedAt) {
          const closedAt = Date.now();
          writeExit({ ...current, closedAt });
          onClosed?.(closedAt);
        }
      }, Math.max(0, exit.leftAt + closeGraceMs - Date.now()));
    }
    watchKey(exitKey, checkExit);
    checkExit();
  }

  window.HackuleanRecoveryRun = Object.freeze({ read, write, onChange, armUnitExit, watchUnitExit });
})();
