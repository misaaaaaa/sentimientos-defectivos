/* Lienzo infinito: base común, bloques de texto y navegación (arrastrar / zoom) */
const SVG_NS = "http://www.w3.org/2000/svg";
const world = document.getElementById("world");
const board = document.getElementById("board");

/* Bloque de HTML dentro del lienzo (se mueve y escala con él).
   Si no se da height, se ajusta solo a la altura del contenido. */
function makeHTMLBlock(html, x, y, width, height) {
  const fo = document.createElementNS(SVG_NS, "foreignObject");
  fo.setAttribute("x", x);
  fo.setAttribute("y", y);
  fo.setAttribute("width", width);
  fo.setAttribute("height", height || 10);
  fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml">${html}</div>`;
  world.appendChild(fo);
  if (!height) fitHeight(fo);
  return fo;
}

function fitHeight(fo) {
  fo.setAttribute("height", fo.firstElementChild.offsetHeight + 4);
}

/* Rectángulo de un elemento en coordenadas del lienzo */
function worldRect(el) {
  const r = el.getBoundingClientRect();
  return {
    x: (r.left - view.x) / view.k,
    y: (r.top - view.y) / view.k,
    w: r.width / view.k,
    h: r.height / view.k,
  };
}

function svgEl(tag, attrs, parent = world) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent.appendChild(el);
  return el;
}

/* Conector: marca un elemento (palabra) con un recuadro y lo une con una línea
   al borde izquierdo de un bloque (cuadro de nota). */
function connect(fromEl, toBlock) {
  const a = worldRect(fromEl);
  const pad = 4;
  const g = svgEl("g", { class: "conector" });
  svgEl("rect", { x: a.x - pad, y: a.y - pad, width: a.w + 2*pad, height: a.h + 2*pad, rx: 3 }, g);
  const x1 = a.x + a.w + pad, y1 = a.y + a.h / 2;
  const x2 = +toBlock.getAttribute("x");
  const y2 = +toBlock.getAttribute("y") + 36;
  const mx = (x1 + x2) / 2;
  svgEl("path", { d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 4 }, g);
  return g;
}

/* Conector que sale por arriba de una palabra dentro de una línea de texto:
   sube hasta un carril horizontal (lane px sobre la palabra), corre hacia la
   derecha sin tachar el resto de la línea y termina en el bloque. */
function connectAbove(fromEl, toBlock, lane) {
  const a = worldRect(fromEl);
  const pad = 4;
  const g = svgEl("g", { class: "conector" });
  svgEl("rect", { x: a.x - pad, y: a.y - pad, width: a.w + 2*pad, height: a.h + 2*pad, rx: 3 }, g);
  const x1 = a.x + a.w / 2, y1 = a.y - pad, yl = y1 - lane;
  const x2 = +toBlock.getAttribute("x");
  const y2 = +toBlock.getAttribute("y") + 36;
  const xh = x2 - 140; // donde termina el carril y empieza la curva
  const mx = (xh + x2) / 2;
  svgEl("path", { d: `M ${x1} ${y1} V ${yl} H ${xh} C ${mx} ${yl}, ${mx} ${y2}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 4 }, g);
  return g;
}

/* Conector hacia un bloque que está a la izquierda (y más arriba) de la palabra:
   sale por abajo de la palabra, baja hasta un carril horizontal (yLane, bajo el
   texto que la rodea), corre a la izquierda hasta un carril vertical (gap px a
   la izquierda del bloque), sube y entra al bloque por su borde izquierdo.
   Así no tacha el resto de la línea. */
function connectLeft(fromEl, toBlock, yLane, gap = 40) {
  const a = worldRect(fromEl);
  const pad = 4, r = 12;
  const g = svgEl("g", { class: "conector" });
  svgEl("rect", { x: a.x - pad, y: a.y - pad, width: a.w + 2*pad, height: a.h + 2*pad, rx: 3 }, g);
  // baja cerca del extremo derecho de la palabra, para no cruzar la línea de abajo
  const x1 = a.x + a.w - 14, y1 = a.y + a.h + pad;
  const x2 = +toBlock.getAttribute("x");
  const y2 = +toBlock.getAttribute("y") + 36;
  const xl = x2 - gap;
  svgEl("path", { d: `M ${x1} ${y1} V ${yLane - r} Q ${x1} ${yLane} ${x1 - r} ${yLane}
                     H ${xl + r} Q ${xl} ${yLane} ${xl} ${yLane - r}
                     V ${y2 + r} Q ${xl} ${y2} ${xl + r} ${y2} H ${x2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 4 }, g);
  return g;
}

/* Conector hacia un bloque que está debajo de la palabra: baja recto desde
   la palabra y entra al bloque por su borde superior. */
function connectBelow(fromEl, toBlock) {
  const a = worldRect(fromEl);
  const pad = 4;
  const g = svgEl("g", { class: "conector" });
  svgEl("rect", { x: a.x - pad, y: a.y - pad, width: a.w + 2*pad, height: a.h + 2*pad, rx: 3 }, g);
  const x = a.x + a.w / 2, y1 = a.y + a.h + pad;
  const y2 = +toBlock.getAttribute("y");
  svgEl("path", { d: `M ${x} ${y1} V ${y2}` }, g);
  svgEl("circle", { cx: x, cy: y2, r: 4 }, g);
  return g;
}

/* ---------- Lienzo infinito: arrastrar y zoom ---------- */
let view = { x: 0, y: 0, k: 1 };

function apply() {
  world.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`);
  // la cuadrícula acompaña el movimiento
  const s = 24 * view.k;
  board.style.backgroundSize = `${s}px ${s}px`;
  board.style.backgroundPosition = `${view.x}px ${view.y}px`;
}

// encuadra todo el contenido en pantalla
function center() {
  const b = world.getBBox();
  const pad = 40;
  const k = Math.min(1.5, (innerWidth - 2*pad) / b.width, (innerHeight - 2*pad) / b.height);
  view = {
    k,
    x: innerWidth / 2 - (b.x + b.width / 2) * k,
    y: innerHeight / 2 - (b.y + b.height / 2) * k,
  };
  apply();
}

let drag = null;
board.addEventListener("pointerdown", e => {
  drag = { x: e.clientX - view.x, y: e.clientY - view.y };
  board.classList.add("dragging");
  board.setPointerCapture(e.pointerId);
});
board.addEventListener("pointermove", e => {
  if (!drag) return;
  view.x = e.clientX - drag.x;
  view.y = e.clientY - drag.y;
  apply();
});
board.addEventListener("pointerup", () => { drag = null; board.classList.remove("dragging"); });

board.addEventListener("wheel", e => {
  e.preventDefault();
  const factor = Math.exp(-e.deltaY * 0.0015);
  const k = Math.min(20, Math.max(0.05, view.k * factor));
  // zoom hacia el cursor
  view.x = e.clientX - (e.clientX - view.x) * (k / view.k);
  view.y = e.clientY - (e.clientY - view.y) * (k / view.k);
  view.k = k;
  apply();
}, { passive: false });

// tecla 0 = encuadrar todo
addEventListener("keydown", e => { if (e.key === "0") center(); });
addEventListener("resize", center);
