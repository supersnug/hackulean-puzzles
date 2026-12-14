(() => {
  // Port bits are north/east/south/west. Red cells are grounded contacts.
  const directions = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
  function board(width, height, path, capacitors, offset) {
    const ports = Array(width * height).fill(0);
    path.forEach((index, i) => {
      const x = index % width, y = Math.floor(index / width);
      const neighbors = [i ? path[i - 1] : -1, i < path.length - 1 ? path[i + 1] : -2];
      neighbors.forEach(neighbor => {
        if (neighbor === -1) ports[index] |= 8;
        else if (neighbor === -2) ports[index] |= 2;
        else { const dx = neighbor % width - x, dy = Math.floor(neighbor / width) - y; ports[index] |= directions.find(d => d[0] === dx && d[1] === dy)[2]; }
      });
    });
    return Object.freeze({ width, height, ports: Object.freeze(ports), capacitors: Object.freeze(capacitors), input: path[0], output: path[path.length - 1], initial: Object.freeze(ports.map((mask, i) => mask ? (i * 3 + offset) % 4 : 0)) });
  }
  const boards = Object.freeze({
    M: board(4, 4, [0, 1, 5, 4, 8, 9, 10, 6, 2, 3, 7, 11, 15], [5, 10, 3], 1),
    N: board(5, 4, [0, 5, 6, 1, 2, 3, 8, 7, 12, 11, 10, 15, 16, 17, 18, 13, 14, 19], [6, 12, 16, 14], 2),
    O: board(5, 5, [0, 1, 6, 5, 10, 15, 16, 11, 12, 7, 2, 3, 4, 9, 8, 13, 14, 19, 18, 17, 22, 23, 24], [6, 16, 7, 19, 22], 3),
  });
  function maskAt(id, turns, index) {
    let mask = boards[id].ports[index];
    for (let i = 0; i < turns[index]; i++) mask = ((mask << 1) & 15) | (mask >> 3);
    return mask;
  }
  function read(id, turns) {
    const board = boards[id], live = new Set(), shorted = new Set(); let gaps = 0;
    if (!(maskAt(id, turns, board.input) & 8)) return { solved: false, live: [], shorted: [], message: "Input disconnected. Connect the top-left wire to the left input." };
    const queue = [board.input]; live.add(board.input);
    for (let head = 0; head < queue.length; head++) {
      const index = queue[head], x = index % board.width, y = Math.floor(index / board.width), mask = maskAt(id, turns, index);
      directions.forEach(([dx, dy, bit, opposite]) => {
        if (!(mask & bit)) return;
        const nx = x + dx, ny = y + dy;
        if ((index === board.input && bit === 8) || (index === board.output && bit === 2)) return;
        if (nx < 0 || ny < 0 || nx >= board.width || ny >= board.height) { gaps++; return; }
        const next = ny * board.width + nx;
        if (!board.ports[next]) { shorted.add(next); return; }
        if (!(maskAt(id, turns, next) & opposite)) { gaps++; return; }
        if (!live.has(next)) { live.add(next); queue.push(next); }
      });
    }
    const output = live.has(board.output) && Boolean(maskAt(id, turns, board.output) & 2);
    const capacitors = board.capacitors.filter(index => live.has(index)).length;
    const solved = !shorted.size && !gaps && output && capacitors === board.capacitors.length;
    const message = shorted.size ? "SHORT CIRCUIT — a live wire touches a red grounded contact." : gaps ? `Open connection. Capacitors powered: ${capacitors}/${board.capacitors.length}.` : !output ? "Output disconnected. Route power to the bottom-right output." : capacitors < board.capacitors.length ? "Some marked capacitors are unpowered. Include every gold ring in the route." : "Clean route established. Energize the circuit beside this console.";
    return { solved, live: [...live], shorted: [...shorted], message };
  }
  window.HackuleanWardenCircuits = Object.freeze({ boards, maskAt, read });
})();
