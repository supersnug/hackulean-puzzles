const repeat = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join("");

function scene(background, artwork) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="960" height="540" fill="${background}"/>${artwork}
  </svg>`;
}

const copper = scene("#102c2c", `
  <defs><pattern id="copper-grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 0H18V18" fill="none" stroke="#20453c"/></pattern></defs>
  <rect width="960" height="540" fill="url(#copper-grid)"/>
  ${repeat(14, index => {
    const y = 45 + index * 32;
    const x = 225 + index % 4 * 25;
    const end = 182 + index * 13;
    return `<path d="M0 ${y}H${x}L${x + 54} ${end}H432M528 ${end}H${960 - x - 54}L${960 - x} ${y}H960" fill="none" stroke="#c18c53" stroke-width="${index % 3 === 0 ? 7 : 3}"/>
      <circle cx="${x}" cy="${y}" r="6" fill="#0a181e" stroke="#f0c47c" stroke-width="2"/>`;
  })}
  <rect x="402" y="147" width="156" height="246" rx="8" fill="#8f7048" stroke="#e2b574" stroke-width="3"/>
  <rect x="422" y="163" width="116" height="214" rx="5" fill="#071718" stroke="#6ca287" stroke-width="2"/>
  ${repeat(10, i => `<path d="M408 ${178 + i * 19}h16m112 0h16" stroke="#e6b96b" stroke-width="5"/>`)}
  <path d="M452 242h56m-56 13h44m-44 13h38" stroke="#779f8d" stroke-width="2"/>
  <text x="436" y="349" fill="#b8d2a8" font-family="monospace" font-size="14">RST · U01</text>
`);

const packageInterior = scene("#171d24", `
  <rect x="104" y="49" width="752" height="442" rx="25" fill="#332d2a" stroke="#86715b" stroke-width="4"/>
  <rect x="155" y="84" width="650" height="372" rx="8" fill="#1e2027" stroke="#504653" stroke-width="2"/>
  ${repeat(18, i => {
    const y = 91 + i * 20;
    const pin = 186 + i * 10;
    return `<path d="M120 ${y}h34m652 0h34" stroke="#a88c68" stroke-width="7"/>
      <path d="M155 ${y}Q${pin} ${y - 64} 391 ${166 + i * 12}m178 0Q${960 - pin} ${y + 64} 805 ${y}" fill="none" stroke="#dcb96a" stroke-width="1.9"/>
      <rect x="390" y="${163 + i * 12}" width="8" height="6" fill="#f2d895"/><rect x="562" y="${163 + i * 12}" width="8" height="6" fill="#f2d895"/>`;
  })}
  <rect x="398" y="143" width="164" height="254" fill="#504b64" stroke="#bda6ba" stroke-width="3"/>
  <path d="M416 166h128v205H416zM438 188h84v164h-84z" fill="none" stroke="#ad8fa9" stroke-width="1.5"/>
  ${repeat(13, i => `<path d="M435 ${194 + i * 12}h90" stroke="${i % 3 === 0 ? "#e5b75e" : "#766a94"}" stroke-width="3"/>`)}
  <rect x="416" y="233" width="128" height="74" fill="#292d4b" stroke="#d7ad6c"/>
`);

const die = scene("#252741", `
  ${repeat(24, i => `<path d="M${i * 42 + 4} 0V540m9 0V0" stroke="#393958" stroke-width="2"/>`)}
  <path d="M0 101H267V170H383M960 128H676V216H591M0 407H242V377H389M960 453H716V359H578" fill="none" stroke="#d3a36e" stroke-width="10"/>
  ${repeat(12, i => {
    const x = i % 2 ? 662 : 78;
    const y = 27 + Math.floor(i / 2) * 84;
    return `<rect x="${x}" y="${y}" width="219" height="67" fill="#444665" stroke="#a18ba4"/>
      ${repeat(11, track => `<path d="M${x + 12 + track * 19} ${y + 8}v50" stroke="${track % 3 ? "#8580a6" : "#e2b674"}" stroke-width="3"/>`)}`;
  })}
  <rect x="343" y="74" width="274" height="390" fill="#35334d" stroke="#ccab83" stroke-width="3"/>
  <rect x="374" y="121" width="212" height="298" fill="#241d3c" stroke="#9382a5"/>
  ${repeat(15, i => `<path d="M394 ${140 + i * 18}h${i % 3 ? 172 : 128}m-95 0v15" fill="none" stroke="#ad7790" stroke-width="4"/>`)}
  <path d="M453 176v176M480 156v213m27-193v176" stroke="#e4af72" stroke-width="5"/>
  <rect x="416" y="234" width="128" height="72" fill="#422c48" stroke="#f0c891" stroke-width="2"/>
`);

const transistor = scene("#1c2132", `
  <defs><pattern id="oxide" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1" fill="#746c9c"/><circle cx="17" cy="17" r="1" fill="#746c9c"/></pattern></defs>
  <rect width="960" height="540" fill="url(#oxide)"/>
  ${repeat(7, i => `<rect x="${i * 160 - 22}" y="60" width="126" height="419" rx="32" fill="#384455" stroke="#70818a" stroke-width="3"/>
    <path d="M${i * 160 + 9} 0V540m64 0V0" stroke="#738067" stroke-opacity=".65" stroke-width="9"/>`)}
  <path d="M0 170H960M0 372H960" stroke="#8e586d" stroke-width="42"/>
  <path d="M0 170H960M0 372H960" stroke="#cd8d9c" stroke-width="3"/>
  ${repeat(19, i => `<circle cx="${i * 54 - 8}" cy="${i % 2 ? 372 : 170}" r="8" fill="#252d45" stroke="#f0b9a8" stroke-width="2"/>`)}
  <rect x="420" y="203" width="120" height="133" rx="9" fill="#283650" stroke="#9dbaa6" stroke-width="3"/>
  <path d="M435 220h90v26h-90zm0 74h90v26h-90z" fill="#74958a"/>
  <path d="M443 270h74" stroke="#d1b3a4" stroke-width="7"/>
  <circle cx="480" cy="270" r="13" fill="#f3b8a3" fill-opacity=".28" stroke="#ffd1ae" stroke-width="2"/>
`);

const lattice = scene("#080e1f", `
  ${repeat(11, row => repeat(18, column => {
    const x = (column - 1) * 62 + row % 2 * 31;
    const y = (row - 1) * 54 + 27;
    const color = (column + row * 3) % 7 === 0 ? "#ff9b9f" : "#8ca8e0";
    return `<path d="M${x} ${y}h62m-62 0l31 54m-31-54l-31 54" stroke="#364f79" stroke-width="1.5"/>
      <circle cx="${x}" cy="${y}" r="7" fill="#162742" stroke="${color}" stroke-width="1.7"/>
      <circle cx="${x}" cy="${y}" r="2" fill="${color}"/>`;
  }))}
  <path d="M294 378L418 270H542L666 162" fill="none" stroke="#823e5f" stroke-width="24" opacity=".4"/>
  <path d="M294 378L418 270H542L666 162" fill="none" stroke="#ff9ba7" stroke-width="2"/>
  <circle cx="480" cy="270" r="44" fill="#271523" fill-opacity=".72" stroke="#ffb6bb" stroke-width="2"/>
  <circle cx="480" cy="270" r="26" fill="none" stroke="#cf758c" stroke-width="2" stroke-dasharray="2 5"/>
  <circle cx="480" cy="270" r="8" fill="#ffe1d9"/>
`);

export const circuitLayers = [
  { name: "Restart board", scale: "1×", focusX: 58 / 152, focusY: 20 / 42 },
  { name: "Copper routing", scale: "8×", art: copper },
  { name: "Bond wires", scale: "64×", art: packageInterior },
  { name: "Controller die", scale: "512×", art: die },
  { name: "Transistor junction", scale: "4,096×", art: transistor },
  { name: "Silicon lattice", scale: "32,768×", art: lattice },
];
