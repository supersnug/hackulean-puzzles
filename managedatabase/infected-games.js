(() => {
  const rooms = [
    "Clock realignment", "Packet isolation", "Buffer purge", "Infected memory",
    "Clock recovery", "Sector isolation", "Residual purge", "Uncorruption",
  ];
  const directions = [
    "Lock each pulse while the marker is in the green band. Click or press Space.",
    "Route from S to E through the lettered nodes in order. Click adjacent tiles or use the arrow keys.",
    "Move the cursor or use the arrow keys. Stay clear of the spider and the marked blasts.",
  ];
  const maps = [
    ["SA.#.", "##.#.", "...B.", ".###.", "....E"],
    ["S.A##", "##.##", "C.B..", "..##.", "....E"],
    ["S..#.", ".#AB.", "...#.", "#..C.", "#.#.E"],
    ["S.#..#", ".A#...", "....#.", "#.B...", "#..#C.", "...#E."],
  ];

  function shell(title, number) {
    const layer = document.createElement("section");
    layer.className = "md-infected-game";
    layer.innerHTML = `<header><div><p>DATABASE VIEWER // RECOVERY</p><h1></h1></div><output></output></header><div class="md-infected-work"></div><footer></footer>`;
    layer.querySelector("h1").textContent = title;
    layer.querySelector("footer").textContent = number === 8
      ? "Move the cursor or use the arrow keys. Stay clear of the spiders and the marked blasts."
      : directions[(number - 1) % 4];
    layer.setAttribute("aria-label", `Recovery game ${number}: ${title}`);
    document.body.append(layer);
    return layer;
  }

  function timing(layer, secondClock, win) {
    const work = layer.querySelector(".md-infected-work");
    const status = layer.querySelector("output");
    work.innerHTML = '<div class="md-timing"><i></i><b></b></div><button type="button">Lock pulse</button>';
    const arm = work.querySelector("i");
    const target = work.querySelector("b");
    const button = work.querySelector("button");
    const events = new AbortController();
    let hits = 0;
    let point = 0;
    let zone = .28;
    let previous = 0;
    let elapsed = 0;
    let frame;
    const required = secondClock ? 12 : 10;
    const tolerance = secondClock ? .09 : .1;
    const speed = secondClock ? -1.8 : 2.5;
    function draw() {
      arm.style.left = `${point * 100}%`;
      target.style.left = `${(zone - tolerance) * 100}%`;
      target.style.width = `${tolerance * 200}%`;
      status.textContent = `${hits} / ${required} CLOCKS LOCKED`;
    }
    function stop() {
      events.abort();
      cancelAnimationFrame(frame);
    }
    function lock() {
      if (Math.abs(point - zone) <= tolerance) {
        hits++;
        zone = .18 + ((hits * 27) % 64) / 100;
      } else if (!secondClock) {
        hits = Math.max(0, hits - 1);
      }
      if (hits === required) {
        stop();
        win();
      } else draw();
    }
    button.addEventListener("click", lock, { signal: events.signal });
    window.addEventListener("keydown", event => {
      if (event.code === "Space" && !event.repeat) {
        event.preventDefault();
        lock();
      }
    }, { signal: events.signal });
    function animate(now) {
      if (previous && !document.hidden) elapsed += Math.min(.035, (now - previous) / 1000);
      previous = now;
      point = (Math.sin(elapsed * speed) + 1) / 2;
      draw();
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return stop;
  }

  function route(layer, hard, win) {
    const work = layer.querySelector(".md-infected-work");
    const status = layer.querySelector("output");
    const events = new AbortController();
    let sector = hard ? 0 : 1;
    const end = hard ? 4 : 3;
    let cells, columns, routeTrace;

    function begin() {
      const map = maps[sector];
      columns = map[0].length;
      cells = map.join("").split("");
      routeTrace = [cells.indexOf("S")];
      render();
    }

    function render() {
      const grid = document.createElement("div");
      grid.className = "md-infected-grid";
      grid.style.setProperty("--md-grid-columns", columns);
      const used = routeTrace.map(index => cells[index]).filter(label => /^[ABC]$/.test(label)).join("");
      const required = cells.filter(label => /^[ABC]$/.test(label)).sort().join("");
      status.textContent = `SECTOR ${sector + 1} / ${end} · ${used || "–"} / ${required}`;
      cells.forEach((label, index) => {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.textContent = label === "#" ? "×" : label === "." ? "·" : label;
        cell.disabled = label === "#";
        cell.classList.toggle("md-live-cell", routeTrace.includes(index));
        cell.addEventListener("click", () => move(index));
        grid.append(cell);
      });
      const clear = document.createElement("button");
      clear.type = "button";
      clear.textContent = "Clear route";
      clear.addEventListener("click", begin);
      work.replaceChildren(grid, clear);
    }

    function move(index) {
      const current = routeTrace.at(-1);
      if (!cells[index] || cells[index] === "#") return;
      const x = Math.abs(index % columns - current % columns);
      const y = Math.abs(Math.floor(index / columns) - Math.floor(current / columns));
      if (x + y !== 1) return;
      if (routeTrace.at(-2) === index) routeTrace.pop();
      else if (!routeTrace.includes(index)) {
        if (cells[index] === "E") {
          const path = routeTrace.map(cell => cells[cell]).filter(label => /^[ABC]$/.test(label)).join("");
          if (path !== cells.filter(label => /^[ABC]$/.test(label)).sort().join("")) return;
          if (++sector === end) {
            events.abort();
            win();
          } else begin();
          return;
        }
        routeTrace.push(index);
      }
      render();
    }
    window.addEventListener("keydown", event => {
      const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
      if (offset) {
        event.preventDefault();
        move(routeTrace.at(-1) + offset);
      }
    }, { signal: events.signal });
    begin();
    return () => events.abort();
  }

  function survival(layer, duration, final, win) {
    const work = layer.querySelector(".md-infected-work");
    const status = layer.querySelector("output");
    const field = document.createElement("canvas");
    field.className = "md-purge-field";
    field.setAttribute("aria-label", "Player position and hazards");
    work.append(field);
    const context = field.getContext("2d");
    const events = new AbortController();
    const signal = events.signal;
    const art = new Image();
    art.src = "../runner-spider.svg?v=2";
    const keys = new Set();
    const bombs = [];
    const sweeps = [];
    const player = { x: .52, y: .58 };
    const spiders = [{ x: .15, y: .34, pace: 1 }];
    if (final) spiders.push({ x: .85, y: .66, pace: .84 });
    const startingSpiders = spiders.length;
    const arrivals = final ? [45, 100, 155, 215] : [];
    let elapsed = 0;
    let checkpoint = 0;
    let nextBomb = 2.2;
    let nextSweep = 12;
    let nextVerticalSweep = final ? 80 : Infinity;
    let lastFrame;
    let frame;
    let width;
    let height;

    function resize() {
      const bounds = field.getBoundingClientRect();
      if (!bounds.width || !bounds.height || (bounds.width === width && bounds.height === height)) return;
      width = bounds.width;
      height = bounds.height;
      const pixelsWide = Math.max(1, Math.round(width));
      const pixelsHigh = Math.max(1, Math.round(height));
      if (field.width !== pixelsWide) field.width = pixelsWide;
      if (field.height !== pixelsHigh) field.height = pixelsHigh;
      context.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
      draw();
    }
    const observer = new ResizeObserver(resize);
    function stop() {
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
    }
    function placeSpider(spider, index) {
      const farX = player.x < .5 ? .88 : .12;
      const farY = player.y < .5 ? .88 : .12;
      if (index < startingSpiders) {
        spider.x = farX;
        spider.y = index === 0 ? farY : 1 - farY;
        return;
      }
      const offset = .32 + Math.floor((index - startingSpiders) / 2) * .32;
      spider.x = index % 2 === 0 ? farX : offset;
      spider.y = index % 2 === 0 ? offset : farY;
    }
    function reset() {
      elapsed = checkpoint;
      nextBomb = elapsed + 2.2;
      nextSweep = elapsed + 12;
      nextVerticalSweep = final ? Math.max(80, elapsed + 7) : Infinity;
      sweeps.length = 0;
      bombs.length = 0;
      spiders.length = startingSpiders + arrivals.filter(at => at <= elapsed).length;
      spiders.forEach(placeSpider);
    }
    function draw() {
      const restored = Math.floor(elapsed / duration * 34);
      context.fillStyle = `rgb(${29 - restored / 2},${8 + restored},${22 + restored / 2})`;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = "#fc5b7730";
      for (let i = 0; i < width; i += 36) context.strokeRect(i, 0, 0, height);
      for (let i = 0; i < height; i += 36) context.strokeRect(0, i, width, 0);
      for (const bomb of bombs) {
        context.beginPath();
        context.arc(bomb.x * width, bomb.y * height, bomb.radius, 0, Math.PI * 2);
        context.strokeStyle = "#ff8c9b";
        context.fillStyle = elapsed >= bomb.at ? "#f33a5ca0" : "#f380852e";
        context.fill();
        context.stroke();
      }
      for (const sweep of sweeps) {
        context.fillStyle = elapsed >= sweep.at ? "#ff5875a0" : "#ff879642";
        if (sweep.vertical) context.fillRect(sweep.position * width - 13, 0, 26, height);
        else context.fillRect(0, sweep.position * height - 13, width, 26);
      }
      if (art.complete && art.naturalWidth) {
        for (const spider of spiders) {
          context.drawImage(art, spider.x * width - 32, spider.y * height - 32, 64, 64);
        }
      }
      context.fillStyle = "#c4ffee";
      context.beginPath();
      context.arc(player.x * width, player.y * height, 6, 0, Math.PI * 2);
      context.fill();
      const remaining = Math.max(0, Math.ceil(duration - elapsed));
      const countdown = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
      status.textContent = final ? `${Math.floor(elapsed / duration * 100)}% CLEAN · ${countdown}` : countdown;
    }
    function tick(now) {
      const dt = lastFrame && !document.hidden ? Math.min(.04, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      elapsed += dt;
      const intensity = elapsed / duration;
      const clamp = number => Math.min(.98, Math.max(.02, number));
      player.x = clamp(player.x + dt * (Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"))) * .55);
      player.y = clamp(player.y + dt * (Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"))) * .65);
      const arrivalIndex = spiders.length - startingSpiders;
      if (arrivalIndex < arrivals.length && elapsed >= arrivals[arrivalIndex]) {
        const spider = { pace: .68 + arrivalIndex * .07 };
        placeSpider(spider, spiders.length);
        spiders.push(spider);
      }
      const speed = (final ? 79 : 65) + intensity * (final ? 105 : 76);
      let caught = false;
      for (const spider of spiders) {
        const dx = (player.x - spider.x) * width;
        const dy = (player.y - spider.y) * height;
        const gap = Math.hypot(dx, dy);
        const step = Math.min(gap, speed * spider.pace * dt);
        spider.x += dx / Math.max(1, gap) * step / width;
        spider.y += dy / Math.max(1, gap) * step / height;
        caught ||= gap - step < 25;
      }
      if (elapsed >= nextBomb) {
        bombs.push({ x: clamp(player.x + (Math.random() - .5) * .38), y: clamp(player.y + (Math.random() - .5) * .38),
          radius: 26 + intensity * 41, at: elapsed + 1.12 - intensity * .41 });
        nextBomb = elapsed + 3.1 - intensity * 2.25;
      }
      if (elapsed >= nextSweep) {
        sweeps.push({ position: player.y, at: elapsed + 1.5 - intensity * .55 });
        nextSweep = elapsed + 12 - intensity * 7.2;
      }
      if (elapsed >= nextVerticalSweep) {
        sweeps.push({ vertical: true, position: player.x, at: elapsed + 1.65 - intensity * .55 });
        nextVerticalSweep = elapsed + 16 - intensity * 10;
      }
      let swept = false;
      for (let index = sweeps.length - 1; index >= 0; index--) {
        const sweep = sweeps[index];
        if (elapsed >= sweep.at + .42) {
          sweeps.splice(index, 1);
        } else if (elapsed >= sweep.at) {
          const distance = sweep.vertical
            ? Math.abs(player.x - sweep.position) * width
            : Math.abs(player.y - sweep.position) * height;
          swept ||= distance < 15;
        }
      }
      while (bombs.length && elapsed >= bombs[0].at + .54) bombs.shift();
      if (caught || swept || bombs.some(bomb => elapsed >= bomb.at &&
          Math.hypot((player.x - bomb.x) * width, (player.y - bomb.y) * height) < bomb.radius)) reset();
      if (elapsed >= duration) {
        stop();
        win();
        return;
      }
      if (final) checkpoint = Math.floor(elapsed / 60) * 60;
      draw();
      frame = requestAnimationFrame(tick);
    }
    function move(event) {
      const box = field.getBoundingClientRect();
      player.x = Math.max(.02, Math.min(.98, (event.clientX - box.left) / box.width));
      player.y = Math.max(.02, Math.min(.98, (event.clientY - box.top) / box.height));
    }
    observer.observe(field);
    window.addEventListener("resize", resize, { signal });
    field.addEventListener("pointermove", move, { signal });
    field.addEventListener("pointerdown", move, { signal });
    window.addEventListener("keydown", event => { if (event.key.startsWith("Arrow")) { keys.add(event.key); event.preventDefault(); } }, { signal });
    window.addEventListener("keyup", event => keys.delete(event.key), { signal });
    window.addEventListener("blur", () => keys.clear(), { signal });
    resize();
    frame = requestAnimationFrame(tick);
    return stop;
  }

  function play(index, completed) {
    const layer = shell(rooms[index], index + 1);
    const win = () => {
      layer.remove();
      completed();
    };
    let stop;
    if (index === 0 || index === 4) stop = timing(layer, index === 4, win);
    else if (index === 1 || index === 5) stop = route(layer, index === 5, win);
    else stop = survival(layer, index === 7 ? 300 : index === 6 ? 54 : 38, index === 7, win);
    return () => { stop(); layer.remove(); };
  }

  window.HackuleanInfectedGames = Object.freeze({ play, count: rooms.length });
})();
