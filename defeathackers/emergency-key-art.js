(() => {
  const shape = '<circle cx="12" cy="15" r="9"/><path d="M21 15H54V24H46V15M36 15V22"/>';
  const svg = `<svg class="pek-key-art" viewBox="0 0 60 30" aria-hidden="true">${shape}</svg>`;
  const inserted = '<svg class="pek-key-inserted-art" viewBox="0 0 64 32" aria-hidden="true"><path d="M1 16H35"/><path d="M5 19H33" opacity=".4"/><ellipse cx="47" cy="16" rx="11" ry="9"/></svg>';
  window.HackuleanKeyArt = Object.freeze({ shape, svg, trio: svg.repeat(3), inserted });
})();
