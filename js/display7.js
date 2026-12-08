/* ---------- Displays de 7 segmentos ----------
   Segmentos:   aaa
               f   b
                ggg
               e   c
                ddd                                  */
const GLYPHS = {
  E: "adefg",
  N: "ceg",    // n minúscula, la forma clásica en 7 segmentos
  R: "eg",     // r minúscula
  G: "acdef",
  I: "bc",
  A: "abcefg",
};

// Geometría de un dígito (unidades locales)
const W = 60, H = 110, T = 12; // ancho, alto, grosor del segmento

function hSeg(x, y) { // segmento horizontal centrado en (x, y)
  const l = W - T, h = T / 2;
  return `${x - l/2},${y} ${x - l/2 + h},${y - h} ${x + l/2 - h},${y - h} ${x + l/2},${y} ${x + l/2 - h},${y + h} ${x - l/2 + h},${y + h}`;
}
function vSeg(x, y) { // segmento vertical centrado en (x, y)
  const l = H / 2 - T / 2, h = T / 2;
  return `${x},${y - l/2} ${x + h},${y - l/2 + h} ${x + h},${y + l/2 - h} ${x},${y + l/2} ${x - h},${y + l/2 - h} ${x - h},${y - l/2 + h}`;
}

const SEGMENTS = {
  a: hSeg(W/2, T/2),
  g: hSeg(W/2, H/2),
  d: hSeg(W/2, H - T/2),
  f: vSeg(T/2, H/4 + T/4),
  b: vSeg(W - T/2, H/4 + T/4),
  e: vSeg(T/2, 3*H/4 - T/4),
  c: vSeg(W - T/2, 3*H/4 - T/4),
};

function makeDigit(char, x, y) {
  const g = document.createElementNS(SVG_NS, "g");
  // ligera inclinación, como los displays reales
  g.setAttribute("transform", `translate(${x},${y}) skewX(-6)`);
  const on = GLYPHS[char] || "";
  for (const [name, pts] of Object.entries(SEGMENTS)) {
    const p = document.createElementNS(SVG_NS, "polygon");
    p.setAttribute("points", pts);
    p.setAttribute("class", "seg " + (on.includes(name) ? "on" : "off"));
    g.appendChild(p);
  }
  return g;
}

function makeDisplayWord(word, cx, cy, scale = 1) {
  const gap = 24;
  const total = word.length * W + (word.length - 1) * gap;
  const group = document.createElementNS(SVG_NS, "g");
  group.setAttribute("transform", `translate(${cx},${cy}) scale(${scale})`);
  [...word.toUpperCase()].forEach((ch, i) => {
    group.appendChild(makeDigit(ch, -total/2 + i * (W + gap), -H/2));
  });
  world.appendChild(group);
  return group;
}
