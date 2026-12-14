(() => {
  let started = false;
  function start(button) {
    if (started) return; started = true; button.disabled = true; button.textContent = "DOWNLOADING…";
    document.body.dataset.infection = "downloading";
    const download = document.createElement("aside"); download.className = "p5-repair-download transfer-notice";
    download.innerHTML = '<strong>↓ EmergencyRepair.pkg</strong><span role="status">Downloading… 0%</span><div role="progressbar" aria-label="EmergencyRepair.pkg download" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>';
    document.body.append(download);
    const status = download.querySelector("span"), track = download.querySelector("[role=progressbar]"), bar = download.querySelector("i");
    let frame = 0, elapsed = 0, previous = performance.now(), last = -1;
    function tick(now) {
      if (!document.hidden) elapsed += Math.min(now - previous, 100);
      previous = now;
      const progress = Math.min(100, Math.floor(elapsed / 2100 * 100));
      if (progress !== last) {
        last = progress; bar.style.width = `${progress}%`; track.setAttribute("aria-valuenow", String(progress));
        status.textContent = progress === 100 ? "Download complete · 4.8 MB" : `Downloading… ${progress}%`;
        if (progress === 100) { download.classList.add("transfer-complete"); document.body.dataset.infection = "downloaded"; }
      }
      if (elapsed >= 2900) { download.remove(); install(button); return; }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    window.addEventListener("pagehide", () => { cancelAnimationFrame(frame); download.remove(); }, { once: true });
  }
  function install(button) {
    button.textContent = "INSTALLING…";
    document.body.dataset.infection = "installing";
    const layer = document.createElement("div"); layer.className = "p5-infection-layer";
    layer.innerHTML = '<div class="p5-infection-tint"></div><div class="p5-virus-grid" aria-label="Virus installations"></div>';
    document.body.append(layer);
    const grid = layer.querySelector(".p5-virus-grid");
    const names = ["REDHOOK", "FILELEECH", "GHOSTSYNC", "COREWORM", "LOCKJAW", "DARKCACHE", "BITROT", "SHADOWTASK", "NETVENOM", "BOOTFANG", "CRYPTMITE", "ROOTSWARM", "HEXSPAWN", "VOIDLINK", "NIGHTBYTE", "SHELLROT"];
    const finishOrder = names.map((_, i) => i);
    for (let i = finishOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [finishOrder[i], finishOrder[j]] = [finishOrder[j], finishOrder[i]];
    }
    const finishTimes = [];
    finishOrder.forEach((id, rank) => { finishTimes[id] = 5500 + rank * 350; });
    const installs = names.map((name, i) => {
      const card = document.createElement("section"); card.className = "p5-virus-install"; card.hidden = true;
      card.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 16 9 8M31 16l8-8M14 22H4M34 22h10M14 29 5 36M34 29l9 7M18 36l-5 8M30 36l5 8"/><rect x="14" y="12" width="20" height="26" rx="9"/><path class="p5-virus-eyes" d="m19 21 3 3m7-3-3 3M20 30h8"/></svg><strong>${name}</strong><span class="p5-install-status">QUEUED</span><div class="p5-install-track" role="progressbar" aria-label="${name} installation" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>`;
      grid.append(card);
      return { card, status: card.querySelector(".p5-install-status"), track: card.querySelector(".p5-install-track"), bar: card.querySelector("i"), delay: i * 280, duration: finishTimes[i] - i * 280, last: -1 };
    });
    let frame = 0, elapsed = 0, previous = performance.now(), desktopTimer = 0;
    function tick(now) {
      if (!document.hidden) elapsed += Math.min(now - previous, 100);
      previous = now; let total = 0, completed = 0;
      installs.forEach(item => {
        const progress = Math.max(0, Math.min(100, Math.floor((elapsed - item.delay) / item.duration * 100)));
        total += progress; if (progress === 100) completed++;
        item.card.hidden = elapsed < item.delay || progress === 100;
        if (progress === item.last) return; item.last = progress;
        item.status.textContent = progress === 100 ? "INSTALLED" : `INSTALLING ${progress}%`;
        item.track.setAttribute("aria-valuenow", String(progress)); item.bar.style.width = `${progress}%`;
        item.track.hidden = progress === 100;
        item.card.classList.toggle("p5-virus-installed", progress === 100);
      });
      layer.style.setProperty("--infection", String(total / (installs.length * 100)));
      if (completed === installs.length) {
        document.body.dataset.infection = "installed"; button.textContent = "INSTALLATION COMPLETE";
        desktopTimer = setTimeout(() => window.HackuleanInfectedDesktop.enter(), 2000); return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    window.addEventListener("pagehide", () => { cancelAnimationFrame(frame); clearTimeout(desktopTimer); layer.remove(); }, { once: true });
  }
  window.HackuleanSecretInfection = Object.freeze({ start });
})();
