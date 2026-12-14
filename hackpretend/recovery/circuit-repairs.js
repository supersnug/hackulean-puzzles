export const siliconMask = [
  "AABBB.",
  "AACBD.",
  ".CCBDD",
  ".ECFFD",
  "EECFFD",
  "EEFF..",
];

export const siliconPads = { A: 0, D: 23 };
const stockTurns = [0, 1, 3, 2, 1, 3];
export const siliconDies = Array.from("ABCDEF", (label, index) => {
  const cells = [];
  siliconMask.forEach((row, y) => [...row].forEach((value, x) => {
    if (value === label) cells.push([x, y]);
  }));
  return { label, cells, stock: stockTurns[index] };
});

export function orientDie(cells, turns) {
  let rotated = cells.map(cell => [...cell]);
  for (let turn = 0; turn < turns; turn++) rotated = rotated.map(([x, y]) => [-y, x]);
  rotated.sort(([ax, ay], [bx, by]) => ay - by || ax - bx);
  const [x0, y0] = rotated[0];
  return rotated.map(([x, y]) => [x - x0, y - y0]);
}

export const studs = [
  [0, 0, 3], [0, 1, 1], [1, 0, 5], [1, 2, 3], [1, 3, 3], [2, 2, 1],
  [2, 3, 3], [3, 1, 1], [3, 3, 2], [5, 0, 2], [5, 3, 2],
];

export const bonds = studs.flatMap(([x, y], from) => {
  const right = studs.findIndex(([px, py]) => py === y && px > x);
  const down = studs.findIndex(([px, py]) => px === x && py > y);
  return [right, down].filter(to => to !== -1).map(to => [from, to]);
});

export function bondsCross([a, b], [c, d]) {
  const [x1, y1] = studs[a];
  const [x2, y2] = studs[b];
  const [x3, y3] = studs[c];
  const [x4, y4] = studs[d];
  if (x1 === x2) return y3 === y4 && x3 < x1 && x1 < x4 && y1 < y3 && y3 < y2;
  return x3 === x4 && x1 < x3 && x3 < x2 && y3 < y1 && y1 < y4;
}

export function connectedStuds(wires) {
  const reached = new Set([0]);
  for (const pin of reached) bonds.forEach(([a, b], index) => {
    if (!wires[index]) return;
    if (pin === a) reached.add(b);
    if (pin === b) reached.add(a);
  });
  return reached.size === studs.length;
}

export const gateTypes = {
  AND: (a, b) => a & b,
  OR: (a, b) => a | b,
  XOR: (a, b) => a ^ b,
  NAND: (a, b) => 1 - (a & b),
  XNOR: (a, b) => 1 - (a ^ b),
};
export const gateInputs = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [7, 8], [4, 6]];
export const gateOutputs = [62211, 37635, 63078];
export function runGates(gates, row) {
  const signals = [3, 2, 1, 0].map(bit => (row >> bit) & 1);
  gateInputs.forEach(([a, b], index) => signals.push(gateTypes[gates[index]]?.(signals[a], signals[b]) ?? 0));
  return signals;
}

export const instructions = {
  add: { label: "A += 3", step: ([a, b, c]) => [(a + 3) & 15, b, c] },
  xor: { label: "B = A XOR B", step: ([a, b, c]) => [a, a ^ b, c] },
  shift: { label: "C ×= 2", step: ([a, b, c]) => [a, b, (c * 2) & 15] },
  swap: { label: "Swap A ↔ B", step: ([a, b, c]) => [b, a, c] },
  copy: { label: "C = A", step: ([a, b]) => [a, b, a] },
  inc: { label: "B += 1", step: ([a, b, c]) => [a, (b + 1) & 15, c] },
  fold: { label: "A = A XOR C", step: ([a, b, c]) => [a ^ c, b, c] },
  sum: { label: "C += B", step: ([a, b, c]) => [a, b, (c + b) & 15] },
  dec: { label: "C −= 1", step: ([a, b, c]) => [a, b, (c + 15) & 15] },
};
export const programTray = ["inc", "copy", "shift", "fold", "add", "dec", "xor", "swap", "sum"];
export const registerStart = [2, 4, 3];
export const capturedRegisters = {
  1: [5, null, null], 2: [null, 4, 6], 4: [null, null, 7], 5: [1, null, null],
  6: [null, 5, null], 7: [1, null, null], 9: [0, 6, 0],
};

export const probes = [
  [[0, 6, 8, 13], 1], [[3, 6, 8, 10, 13], 1], [[3, 6, 7, 9], 1], [[1, 5, 8, 11], 1],
  [[3, 4, 6, 10, 14], 1], [[1, 2, 8, 11, 14], 1], [[0, 1, 3, 4, 8], 2],
  [[2, 5, 9, 12], 1], [[1, 2, 4, 5, 8, 9, 12], 3], [[1, 2, 8, 9], 2],
];

export const bootTasks = [
  ["Prime supply", "Power", 2, 0, 2, []],
  ["Read firmware", "Data", 3, 0, 4, []],
  ["Charge backup", "Power", 2, 1, 6, [0]],
  ["Verify firmware", "Data", 2, 2, 7, [0]],
  ["Release relay", "Power", 2, 4, 8, [2, 3]],
  ["Mount system", "Data", 3, 4, 7, [1, 2]],
  ["Restart", "Power", 1, 7, 10, [4, 5]],
];
export const blockedTicks = { Power: [4, 6, 9], Data: [0, 4] };
