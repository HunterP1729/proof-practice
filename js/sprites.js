// Pixel-art sprites as text grids: one character per pixel, "." is transparent.
// spriteSvg() turns a grid into a crisp SVG; colours are CSS variables so sprites follow the theme.

// char -> [css variable, fallback colour]
export const PALETTE = {
  O: ["--sp-line", "#1a1426"],     // outline
  R: ["--sp-rim", "#1a1426"],      // the pig's outline (lightens at night so a black pig still reads)
  B: ["--sp-pig", "#2b2433"],      // black pig body
  H: ["--sp-pig-hi", "#4b4258"],
  S: ["--sp-pig-lo", "#17131c"],
  P: ["--sp-pink", "#f0a3b4"],
  N: ["--sp-pink-dk", "#a14a63"],
  E: ["--sp-eye", "#0b0910"],
  W: ["--sp-white", "#f7f2e6"],
  w: ["--sp-white-lo", "#d4cab8"],
  G: ["--sp-grey", "#9a96a3"],
  g: ["--sp-grey-dk", "#5f5b6a"],
  Y: ["--sp-yellow", "#ffcf4d"],
  y: ["--sp-yellow-dk", "#d99a1e"],
  A: ["--sp-orange", "#f08a24"],
  C: ["--sp-red", "#d8433a"],
  T: ["--sp-brown", "#8a5a35"],
  t: ["--sp-brown-dk", "#5c3a22"],
  L: ["--sp-tan", "#d9b27c"],
  V: ["--sp-green", "#5fae4e"],
  F: ["--sp-wood", "#b07a45"],
  f: ["--sp-wood-dk", "#7a5230"],
};

const PIG = [
  "..............RR.RR.....",
  ".............RBPRBPR....",
  ".......RRRRRRBBBBBBBR...",
  "..RR.RRBBBBBBBBBBBBBBR..",
  ".R..RBHHHHBBBBBBBBEBBBR.",
  "..RRBHHBBBBBBBBBBBBBBPPR",
  "...RBBBBBBBBBBBBBBBBBPNR",
  "...RBBBBBBBBBBBBBBBBBPPR",
  "...RBBBBBBBBBBBBBBBBBRR.",
  "...RSBBBBBBBBBBBBBBBSR..",
  "....RSSSSSSSSSSSSSSSR...",
  "....RBBRRBBR..RBBRRBBR..",
  "....RSBRRSBR..RSBRRSBR..",
  "....RRRRRRRR..RRRRRRRR..",
];

export const SPRITES = {
  pig: PIG,
  "pig-blink": PIG.map((row, y) => (y === 4 ? row.slice(0, 18) + "S" + row.slice(19) : row)),
  "pig-head": [
    "..RR........RR..",
    ".RBPR......RPBR.",
    ".RBBPRRRRRRPBBR.",
    "..RBBBBBBBBBBR..",
    "RBBBBBBBBBBBBBBR",
    "RBBEBBBBBBBBEBBR",
    "RBBBBBBBBBBBBBBR",
    "RBBBBRPPPPRBBBBR",
    "RBBBRPNPPNPRBBBR",
    "RBBBRPPPPPPRBBBR",
    "RBBBBRRRRRRBBBBR",
    ".RBBBBBBBBBBBBR.",
    "..RRBBBBBBBBRR..",
    "....RRRRRRRR....",
  ],
  sheep: [
    "...OO.OO.OO.......",
    "..OWWOWWOWWO.OOO..",
    ".OWWWWWWWWWWWOEEEO",
    "OWWWWWWWWWWWWOEWEO",
    "OWWWWWWWWWWWWWEEEO",
    "OWWWWWWWWWWWWWOEEO",
    "OwWWWWWWWWWWWwO...",
    ".OwwWWWWWWWWwwO...",
    "..OOOOOOOOOOOO....",
    "..OEO.OEO.OEO.OEO.",
    "..OEO.OEO.OEO.OEO.",
    "..OOO.OOO.OOO.OOO.",
  ],
  owl: [
    ".OO......OO.",
    ".OTO....OTO.",
    ".OTTOOOOTTO.",
    "OTTTTTTTTTTO",
    "OTYYYTTYYYTO",
    "OTYEYTTYEYTO",
    "OTYYYAAYYYTO",
    "OTTTTAATTTTO",
    "OTLLLLLLLLTO",
    "OTLtLLLLtLTO",
    "OTLLLtLtLLTO",
    ".OTLLLLLLTO.",
    "..OOOOOOOO..",
    "...AA..AA...",
  ],
  hen: [
    "........CC....",
    ".......OCCO...",
    "......OWWWWO..",
    "......OWWEWOAA",
    ".OO...OWWWCO..",
    "OWWO..OWWWWO..",
    "OWWWOOWWWWWO..",
    "OWWWWWWWWWWO..",
    ".OWWWWwwWWWO..",
    ".OwWWWWWWWwO..",
    "..OwwwwwwwO...",
    "...OOOOOOO....",
    ".....A..A.....",
    "....AA.AA.....",
  ],
  cow: [
    "..............L...L.",
    "..............OOOOO.",
    "..OOOOOOOOOOOOOWWWO.",
    ".OWWEEWWWWWEEWOWEWO.",
    ".OWEEEWWWWEEEWOWWWO.",
    ".OWWEWWWWWWEWWWOPPPO",
    ".OWWWWWWEEWWWWWOPNPO",
    ".OWWWWWEEEWWWWWOOOO.",
    ".OWWWWWWWWWWWWWO....",
    "..OOOOOOOOOOOOOO....",
    "..OEO.OEO...OEO.OEO.",
    "..OWO.OWO...OWO.OWO.",
    "..OEO.OEO...OEO.OEO.",
    "..OOO.OOO...OOO.OOO.",
  ],
  goat: [
    "............LL....",
    "...........L.OOOO.",
    "...........OOGGGGO",
    "..OOOOOOOOOOGGEGGO",
    ".OGGGGGGGGGGGGGGGO",
    ".OGGGGGGGGGGGOGGgO",
    ".OGGGGGGGGGGGO.OWO",
    ".OgGGGGGGGGGgO..W.",
    "..OOOOOOOOOOOO....",
    "..OgO.OgO.OgO.OgO.",
    "..OgO.OgO.OgO.OgO.",
    "..OOO.OOO.OOO.OOO.",
  ],
  duck: [
    ".....OOOO.....",
    "....OYYYYO....",
    "....OYYEYOAA..",
    "....OYYYYOAAA.",
    ".....OYYYO....",
    "OYO..OYYYYO...",
    "OYYOOYYYYYYO..",
    "OYYYYYYyyYYYO.",
    ".OyYYYYYYYYyO.",
    "..OOOOOOOOOO..",
    ".....A..A.....",
    "....AA.AA.....",
  ],
  rabbit: [
    ".....OO.OO..",
    ".....OPO.OPO",
    ".....OPO.OPO",
    ".....OTOOOTO",
    "....OTTTTTTO",
    "....OTTTETTO",
    "....OTTTTTPO",
    "..OOOTTTTTO.",
    ".OTTTTTTTTO.",
    "OWTTTTTLLTO.",
    "OTTTTTTLLTO.",
    ".OTTTTTTTTO.",
    "..OOOOOOOOO.",
    "...OtO..OtO.",
  ],
  horse: [
    "...............OO...",
    "..............OtTO..",
    ".............OttTTO.",
    "............OttTETTO",
    "...........OttTTTTTO",
    "..........OttTTOOLLO",
    "..OOOOOOOOttTTO.OOO.",
    ".OTTTTTTTTTTTTO.....",
    "OtOTTTTTTTTTTTO.....",
    "OtOTTTTTTTTTTTO.....",
    ".t.OOOOOOOOOOOO.....",
    "...OTO.OTO.OTO.OTO..",
    "...OTO.OTO.OTO.OTO..",
    "...OtO.OtO.OtO.OtO..",
    "...OOO.OOO.OOO.OOO..",
  ],
  corn: [
    "...OO...",
    "..OYYO..",
    ".OYyYYO.",
    ".OYYyYO.",
    ".OyYYyO.",
    ".OYyYYO.",
    ".OYYyYO.",
    "OVOYYOVO",
    "OVVOOVVO",
    ".OVVVVO.",
    "..OVVO..",
    "...OO...",
  ],
  heart: [
    ".OO.OO.",
    "OWCOCCO",
    "OCCCCCO",
    ".OCCCO.",
    "..OCO..",
    "...O...",
  ],
  egg: [
    "..OO..",
    ".OWWO.",
    "OWWWWO",
    "OWWWWO",
    "OWWWwO",
    "OwWWwO",
    ".OwwO.",
    "..OO..",
  ],
  puff: [
    ".OO.OO.",
    "OWWOWWO",
    "OWWWWWO",
    ".OWWWO.",
    "..OOO..",
  ],
  fence: [
    ".OO.........",
    "OFFO........",
    "OFfOOOOOOOOO",
    "OFfFFFFFFFFF",
    "OFfOOOOOOOOO",
    "OFfO........",
    "OFfOOOOOOOOO",
    "OFfFFFFFFFFF",
    "OFfOOOOOOOOO",
    "OFfO........",
  ],
};

// Merges runs of the same colour on each row into one <rect>, so a sprite is a few dozen nodes.
export function spriteRects(grid) {
  const width = grid[0].length;
  const rects = [];
  grid.forEach((row, y) => {
    if (row.length !== width) throw new Error(`ragged sprite row ${y}: ${row.length} != ${width}`);
    for (let x = 0; x < width; ) {
      const ch = row[x];
      let end = x + 1;
      while (end < width && row[end] === ch) end++;
      if (ch !== ".") {
        if (!PALETTE[ch]) throw new Error(`unknown sprite colour "${ch}"`);
        rects.push({ x, y, w: end - x, ch });
      }
      x = end;
    }
  });
  return { width, height: grid.length, rects };
}

// `flat` uses the fallback colours only, for contexts without page CSS (the favicon).
export function spriteSvg(name, { scale = 4, label = "", flat = false } = {}) {
  const grid = SPRITES[name];
  if (!grid) throw new Error(`unknown sprite "${name}"`);
  const { width, height, rects } = spriteRects(grid);
  const fill = (ch) => (flat ? PALETTE[ch][1] : `var(${PALETTE[ch][0]},${PALETTE[ch][1]})`);
  const body = rects
    .map(({ x, y, w, ch }) => `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${fill(ch)}"/>`)
    .join("");
  const a11y = label ? `role="img" aria-label="${label}"` : `aria-hidden="true"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="sprite sprite-${name}" ${a11y} width="${width * scale}" height="${height * scale}" ` +
    `viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>`;
}
