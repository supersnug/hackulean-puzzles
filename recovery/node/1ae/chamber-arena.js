(() => {
  const width = 100;
  const height = 64;
  const positions = [[16, 14], [84, 14], [84, 50], [16, 50]];
  const movement = window.HackuleanMovementKeys;
  const svg = window.HackuleanSpiderFinale.spiderMarkup;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));

  function place(node, point) {
    node.style.left = `${point.x / width * 100}%`;
    node.style.top = `${point.y / height * 100}%`;
  }

  function mount({ pane, stage, draft, save, record, pass }) {
    const boss = stage.fight === 2;
    pane.innerHTML = `
      <div class="rc-arena-hud"><output></output><span></span></div>
      <div class="rc-arena" tabindex="0" aria-label="Containment floor"></div>
      <p class="rc-field-message" role="status"></p>
      <div class="rc-field-controls" aria-label="Field unit controls">
        <button type="button" data-move="left" aria-label="Move left">←</button>
        <button type="button" data-move="up" aria-label="Move up">↑</button>
        <button type="button" data-move="down" aria-label="Move down">↓</button>
        <button type="button" data-move="right" aria-label="Move right">→</button>
        <button type="button" class="rc-pulse-control">Pulse ↯</button>
        <span>WASD / ESDF / arrows · Space pulses</span>
      </div>`;
    const field = pane.querySelector(".rc-arena");
    const gauge = pane.querySelector("output");
    const progress = pane.querySelector(".rc-arena-hud span");
    const notice = pane.querySelector(".rc-field-message");
    const events = new AbortController();
    const held = new Set();
    const keyboard = new Set();
    let frame;
    let lastTime = 0;
    let clock = 0;
    let round = boss && Number.isInteger(draft?.round) ? clamp(draft.round, 0, 2) : 0;
    let integrity, player, relayIndex, untilBurst, invulnerable, nextFault, faults, enemies;
    let shieldDownUntil, stabilizeUntil, hazards, retryAt, pulse;
    const relays = positions.slice(0, stage.fight === 0 ? 3 : 4).map(([x, y], index) => {
      const name = "ABCD"[index];
      const node = document.createElement("span");
      node.className = "rc-relay";
      node.textContent = name;
      place(node, { x, y });
      field.append(node);
      return { x, y, name, node };
    });
    const marker = document.createElement("i");
    marker.className = "rc-player";
    marker.setAttribute("aria-hidden", "true");
    field.append(marker);
    const core = boss ? makeSpider(50, 31, "rc-core-spider hk-spider-glowing") : null;

    function makeSpider(x, y, extra = "") {
      const node = document.createElement("div");
      node.className = `rc-field-spider hk-spider-sprite ${extra}`;
      node.innerHTML = svg;
      node.setAttribute("aria-hidden", "true");
      node.hidden = true;
      place(node, { x, y });
      field.append(node);
      return { x, y, node, offlineUntil: 0 };
    }

    function clearHazards() {
      hazards?.forEach(hazard => hazard.node.remove());
      hazards = [];
      pulse?.node.remove();
      pulse = null;
    }

    function reset(message) {
      clearHazards();
      enemies?.forEach(enemy => enemy.node.remove());
      enemies = Array.from({ length: boss ? 0 : stage.fight + 2 }, (_, index) => {
        const [x, y] = [[9, 32], [91, 32], [50, 7]][index];
        return makeSpider(x, y);
      });
      if (core) {
        core.x = 50;
        core.y = 26;
        core.node.hidden = false;
      }
      retryAt = 0;
      integrity = 4;
      player = { x: 50, y: 54 };
      relayIndex = faults = shieldDownUntil = stabilizeUntil = 0;
      untilBurst = clock;
      invulnerable = clock + 1.2;
      nextFault = clock + 2.8;
      notice.textContent = message;
      draw();
    }

    function draw() {
      const sequence = stage.relays[round];
      relays.forEach(({ name, node }) => {
        node.dataset.live = sequence.slice(0, relayIndex).includes(name);
      });
      place(marker, player);
      marker.dataset.invulnerable = clock < invulnerable;
      marker.dataset.offline = retryAt > 0;
      gauge.textContent = `Integrity ${integrity}/4 · Pulse ${clock >= untilBurst ? "ready" : "charging"}`;
      if (boss) {
        progress.textContent = `Core ${round + 1}/3 · ${shieldDownUntil ? "UNSHIELDED" : `Relays ${relayIndex}/${sequence.length}`}`;
        place(core.node, core);
      } else {
        progress.textContent = stabilizeUntil ? `Holding seal · ${Math.max(0, Math.ceil(stabilizeUntil - clock))}s` : `Relays ${relayIndex}/${sequence.length}`;
      }
      for (const enemy of enemies) {
        enemy.node.hidden = clock < enemy.offlineUntil;
        place(enemy.node, enemy);
      }
    }

    function hit() {
      if (clock < invulnerable || retryAt) return;
      integrity--;
      invulnerable = clock + 1.1;
      if (integrity) {
        notice.textContent = "Integrity loss.";
      } else {
        retryAt = clock + 1.3;
        notice.textContent = "Field unit offline · restarting sector checkpoint.";
        record(`[FAULT] Field unit reset / ${stage.title}${boss ? ` / pass ${round + 1}` : ""}.`);
      }
    }

    function showPulse() {
      pulse?.node.remove();
      const node = document.createElement("i");
      node.className = "rc-field-pulse";
      place(node, player);
      field.append(node);
      pulse = { node, until: clock + .38 };
    }

    function fire() {
      if (retryAt || clock < untilBurst || document.hidden) return;
      untilBurst = clock + .85;
      showPulse();
      for (const enemy of enemies) {
        if (distance(player, enemy) < 15 && clock >= enemy.offlineUntil) {
          enemy.offlineUntil = clock + 4.5;
          enemy.x = enemy.x < width / 2 ? 5 : 95;
        }
      }
      if (core && shieldDownUntil && distance(player, core) <= 18) {
        if (round === 2) {
          stop();
          pass();
          return;
        }
        round++;
        save({ round });
        record(`[OK] Core shield layer ${round} stripped.`);
        reset(`Shield layer stripped · pass ${round + 1} active.`);
        return;
      }
      const relay = relays.find(point => distance(player, point) < 8);
      const sequence = stage.relays[round];
      if (!relay || relayIndex === sequence.length || sequence.slice(0, relayIndex).includes(relay.name)) return;
      if (relay.name !== sequence[relayIndex]) {
        relayIndex = 0;
        notice.textContent = `Relay ${relay.name} rejected · sequence reset.`;
        return;
      }
      relayIndex++;
      notice.textContent = `Relay ${relay.name} live.`;
      if (relayIndex === sequence.length) {
        if (boss) {
          shieldDownUntil = clock + 12;
          notice.textContent = "The core shield drops.";
        } else {
          stabilizeUntil = clock + (stage.fight ? 18 : 12);
          notice.textContent = "Relay circuit closed · holding the seal.";
        }
      }
    }

    function fault(axis, coordinate, delay) {
      const node = document.createElement("div");
      node.className = `rc-floor-fault rc-floor-${axis}`;
      if (axis === "row") node.style.top = `${coordinate / height * 100}%`;
      else node.style.left = `${coordinate}%`;
      node.setAttribute("aria-hidden", "true");
      field.append(node);
      hazards.push({ axis, coordinate, node, starts: clock + delay, ends: clock + delay + .46 });
    }

    function update(dt) {
      const directions = new Set(held);
      for (const key of keyboard) directions.add(movement.direction(key));
      const dx = Number(directions.has("right")) - Number(directions.has("left"));
      const dy = Number(directions.has("down")) - Number(directions.has("up"));
      const speed = 29 * dt / (Math.hypot(dx, dy) || 1);
      player.x = clamp(player.x + dx * speed, 3, width - 3);
      player.y = clamp(player.y + dy * speed, 3, height - 3);
      for (const [i, enemy] of enemies.entries()) {
        if (clock < enemy.offlineUntil) continue;
        const travel = (4.4 + stage.fight * 1.6 + round + i * .55) * dt / (distance(enemy, player) || 1);
        enemy.x += (player.x - enemy.x) * travel;
        enemy.y += (player.y - enemy.y) * travel;
        if (distance(enemy, player) < 4.3) hit();
      }
      if (core) {
        const gap = distance(core, player);
        const speed = shieldDownUntil ? 5.5 + round : 8 + round * 2;
        const travel = gap ? Math.min(1, speed * dt / gap) : 0;
        core.x += (player.x - core.x) * travel;
        core.y += (player.y - core.y) * travel;
        if (distance(core, player) < 6) hit();
      }
      if (clock >= nextFault) {
        const delay = stage.fight === 0 ? 1.1 : .85;
        if (faults % 2 === 0 || round === 2) fault("row", player.y, delay);
        if (faults % 2 !== 0 || round > 0) fault("column", player.x, delay + (round === 2 ? .22 : 0));
        faults++;
        nextFault = clock + [3.5, 2.4, 2.0 - round * .28][stage.fight];
      }
      hazards = hazards.filter(hazard => {
        if (clock >= hazard.ends) {
          hazard.node.remove();
          return false;
        }
        if (clock >= hazard.starts) {
          hazard.node.dataset.live = "true";
          const coordinate = hazard.axis === "row" ? player.y : player.x;
          if (Math.abs(coordinate - hazard.coordinate) < 3.4) hit();
        }
        return true;
      });
      if (pulse && clock >= pulse.until) {
        pulse.node.remove();
        pulse = null;
      }
      if (shieldDownUntil && clock >= shieldDownUntil) {
        shieldDownUntil = relayIndex = 0;
        notice.textContent = "Core shield restored · relay sequence lost.";
      }
      if (stabilizeUntil && clock >= stabilizeUntil && !retryAt) {
        stop();
        pass();
      }
    }

    function tick(now) {
      const dt = lastTime ? Math.min(.045, (now - lastTime) / 1000) : 0;
      lastTime = now;
      if (!document.hidden) {
        clock += dt;
        if (!retryAt) update(dt);
        else if (clock >= retryAt) reset("Field unit restored.");
        draw();
      }
      if (!events.signal.aborted) frame = requestAnimationFrame(tick);
    }

    function stop() {
      events.abort();
      cancelAnimationFrame(frame);
      clearHazards();
      clearInput();
    }

    function clearInput() {
      held.clear();
      keyboard.clear();
    }

    const options = { signal: events.signal };
    document.addEventListener("keydown", event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const key = movement.key(event);
      const direction = movement.read(event, key);
      if (direction) {
        event.preventDefault();
        keyboard.add(key);
      } else if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) fire();
      }
    }, options);
    document.addEventListener("keyup", event => keyboard.delete(movement.key(event)), options);
    window.addEventListener("blur", clearInput, options);
    document.addEventListener("visibilitychange", () => { clearInput(); lastTime = 0; }, options);
    for (const control of pane.querySelectorAll("[data-move]")) {
      control.addEventListener("pointerdown", event => {
        control.setPointerCapture(event.pointerId);
        held.add(control.dataset.move);
      }, options);
      control.addEventListener("lostpointercapture", () => held.delete(control.dataset.move), options);
      control.addEventListener("pointerup", () => held.delete(control.dataset.move), options);
    }
    pane.querySelector(".rc-pulse-control").addEventListener("click", fire, options);
    reset("Field unit online.");
    frame = requestAnimationFrame(tick);
    return stop;
  }

  window.HackuleanRecoveryArena = Object.freeze({ mount });
})();
