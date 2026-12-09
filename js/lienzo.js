/* Lienzo infinito: base común, bloques de texto y navegación (arrastrar / zoom) */
const SVG_NS = "http://www.w3.org/2000/svg";
const world = document.getElementById("world");
const board = document.getElementById("board");

/* Teléfono o tableta (pantalla táctil sin mouse) o ventana angosta: el lienzo
   va todo encendido y sin interruptor, para recorrerlo como un mapa */
const esMovil = matchMedia("(hover: none) and (pointer: coarse)").matches || innerWidth <= 700;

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
    el,
  };
}

function svgEl(tag, attrs, parent = world) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent.appendChild(el);
  return el;
}

/* Grupo de un conector. Guarda los elementos que une (palabras o bloques),
   para destacarlos al hacer clic. */
function nuevoConector(...extremos) {
  const g = svgEl("g", { class: "conector" });
  g._extremos = extremos.filter(Boolean);
  return g;
}

/* Recuadro alrededor de una palabra (r = worldRect). Dentro de una tarjeta
   (fondo blanco) va en negro; sobre el fondo negro, en blanco. */
function marco(r, g) {
  const pad = 4;
  const rect = svgEl("rect", { x: r.x - pad, y: r.y - pad, width: r.w + 2*pad, height: r.h + 2*pad, rx: 3 }, g);
  if (r.el?.closest?.(".nota")) rect.classList.add("en-nota");
  r.el?.classList?.add("con-marco");
  rect._el = r.el; // clic en el recuadro = clic en la palabra
  return rect;
}

/* Conector: marca un elemento (palabra) con un recuadro y lo une con una línea
   al borde izquierdo de un bloque (cuadro de nota). */
function connect(fromEl, toBlock) {
  const a = worldRect(fromEl);
  const pad = 4;
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  const x1 = a.x + a.w + pad, y1 = a.y + a.h / 2;
  const x2 = +toBlock.getAttribute("x");
  const y2 = +toBlock.getAttribute("y") + 36;
  const mx = (x1 + x2) / 2;
  svgEl("path", { d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  return g;
}

/* Conector de palabra a palabra: recuadra la primera y la une con una curva
   al borde izquierdo de la segunda (que conviene que esté al comienzo de su
   línea). La segunda no se recuadra aquí. */
function connectToWord(fromEl, toEl) {
  const a = worldRect(fromEl), b = worldRect(toEl);
  const pad = 4;
  const g = nuevoConector(fromEl, toEl);
  marco(a, g);
  const x1 = a.x + a.w + pad, y1 = a.y + a.h / 2;
  const x2 = b.x - pad, y2 = b.y + b.h / 2;
  const mx = (x1 + x2) / 2;
  svgEl("path", { d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  return g;
}

/* Conector que sale por arriba de una palabra dentro de una línea de texto:
   sube hasta un carril horizontal (lane px sobre la palabra), corre hacia la
   derecha sin tachar el resto de la línea y termina en el bloque. */
function connectAbove(fromEl, toBlock, lane) {
  const a = worldRect(fromEl);
  const pad = 4;
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  const x1 = a.x + a.w / 2, y1 = a.y - pad, yl = y1 - lane;
  const x2 = +toBlock.getAttribute("x");
  const y2 = +toBlock.getAttribute("y") + 36;
  const xh = x2 - 140; // donde termina el carril y empieza la curva
  const mx = (xh + x2) / 2;
  svgEl("path", { d: `M ${x1} ${y1} V ${yl} H ${xh} C ${mx} ${yl}, ${mx} ${y2}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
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
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  // baja cerca del extremo derecho de la palabra, para no cruzar la línea de abajo
  const x1 = a.x + a.w - 14, y1 = a.y + a.h + pad;
  const x2 = +toBlock.getAttribute("x");
  const y2 = +toBlock.getAttribute("y") + 36;
  const xl = x2 - gap;
  svgEl("path", { d: `M ${x1} ${y1} V ${yLane - r} Q ${x1} ${yLane} ${x1 - r} ${yLane}
                     H ${xl + r} Q ${xl} ${yLane} ${xl} ${yLane - r}
                     V ${y2 + r} Q ${xl} ${y2} ${xl + r} ${y2} H ${x2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  return g;
}

/* Conector que rodea un bloque de texto por la izquierda y por arriba:
   sale por arriba de la palabra hasta el hueco con la línea anterior (yGap),
   corre a la izquierda hasta xLeft, sube hasta un carril horizontal (yTop),
   corre a la derecha hasta xRise, sube un poco más y entra al bloque por su
   borde izquierdo desde arriba. Así no cruza los carriles que salen hacia la derecha. */
function connectAround(fromEl, toBlock, yGap, xLeft, yTop, xRise) {
  const a = worldRect(fromEl);
  const pad = 4, r = 12;
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  const x1 = a.x + 14, y1 = a.y - pad;
  const x2 = +toBlock.getAttribute("x");
  const y2 = +toBlock.getAttribute("y") + 36;
  const yUp = y2 - 26; // tramo final, por encima del punto de entrada
  svgEl("path", { d: `M ${x1} ${y1} V ${yGap + r} Q ${x1} ${yGap} ${x1 - r} ${yGap}
                     H ${xLeft + r} Q ${xLeft} ${yGap} ${xLeft} ${yGap - r}
                     V ${yTop + r} Q ${xLeft} ${yTop} ${xLeft + r} ${yTop}
                     H ${xRise} C ${xRise + 40} ${yTop}, ${xRise + 40} ${yUp}, ${xRise + 80} ${yUp}
                     H ${x2 - 60} C ${x2 - 25} ${yUp}, ${x2 - 30} ${y2}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  return g;
}

/* Conector hacia un bloque que está debajo de la palabra: baja recto desde
   la palabra y entra al bloque por su borde superior. */
function connectBelow(fromEl, toBlock) {
  const a = worldRect(fromEl);
  const pad = 4;
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  const x = a.x + a.w / 2, y1 = a.y + a.h + pad;
  const bx = +toBlock.getAttribute("x"), bw = +toBlock.getAttribute("width");
  if (x >= bx && x <= bx + bw) {
    // el bloque está justo debajo: línea recta a su borde superior
    const y2 = +toBlock.getAttribute("y");
    svgEl("path", { d: `M ${x} ${y1} V ${y2}` }, g);
    svgEl("circle", { cx: x, cy: y2, r: 6 }, g);
  } else {
    // el bloque está debajo pero corrido a un lado: baja hasta la altura de
    // su título y dobla hacia el borde más cercano
    const r = 12, y2 = +toBlock.getAttribute("y") + 36;
    const x2 = x < bx ? bx : bx + bw, s = Math.sign(x2 - x);
    svgEl("path", { d: `M ${x} ${y1} V ${y2 - r} Q ${x} ${y2} ${x + s*r} ${y2} H ${x2}` }, g);
    svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  }
  return g;
}

/* Conector entre dos bloques, del borde inferior de uno al superior del otro.
   Si se solapan en horizontal baja recto por el centro del tramo común;
   si no, hace una curva en S. */
function connectBlocks(fromBlock, toBlock) {
  const box = b => ({ x: +b.getAttribute("x"), y: +b.getAttribute("y"),
                      w: +b.getAttribute("width"), h: +b.getAttribute("height") });
  const a = box(fromBlock), b = box(toBlock);
  const g = nuevoConector(fromBlock, toBlock);
  const izq = Math.max(a.x, b.x), der = Math.min(a.x + a.w, b.x + b.w);
  const y1 = a.y + a.h, y2 = b.y;
  let x1, x2;
  if (izq < der) x1 = x2 = (izq + der) / 2;
  else { x1 = a.x + a.w / 2; x2 = b.x + b.w / 2; }
  const my = (y1 + y2) / 2;
  svgEl("path", { d: x1 === x2 ? `M ${x1} ${y1} V ${y2}`
                               : `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x1, cy: y1, r: 6 }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  return g;
}

/* Conector desde una palabra hacia un bloque que está más abajo y hacia un
   lado: baja hasta un carril horizontal (yLane), corre hasta xIn y baja al
   borde superior del bloque. */
function connectDown(fromEl, toBlock, yLane, xIn) {
  const a = worldRect(fromEl);
  const pad = 4, r = 12;
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  const x1 = a.x + a.w / 2, y1 = a.y + a.h + pad;
  const y2 = +toBlock.getAttribute("y");
  const s = Math.sign(xIn - x1) || 1;
  svgEl("path", { d: `M ${x1} ${y1} V ${yLane - r} Q ${x1} ${yLane} ${x1 + s*r} ${yLane}
                     H ${xIn - s*r} Q ${xIn} ${yLane} ${xIn} ${yLane + r} V ${y2}` }, g);
  svgEl("circle", { cx: xIn, cy: y2, r: 6 }, g);
  return g;
}

/* Conector escalonado desde una palabra hacia un bloque lejano, abajo y a la
   derecha: baja hasta el carril yA, corre hasta xB, baja hasta el carril yC,
   corre hasta el centro del bloque y baja a su borde superior. Sirve para
   esquivar los bloques que quedan en medio. */
function connectSteps(fromEl, toBlock, yA, xB, yC) {
  const a = worldRect(fromEl);
  const pad = 4, r = 12;
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  const x1 = a.x + a.w / 2, y1 = a.y + a.h + pad;
  const xD = +toBlock.getAttribute("x") + +toBlock.getAttribute("width") / 2;
  const y2 = +toBlock.getAttribute("y");
  const s1 = Math.sign(xB - x1) || 1, s2 = Math.sign(xD - xB) || 1;
  svgEl("path", { d: `M ${x1} ${y1} V ${yA - r} Q ${x1} ${yA} ${x1 + s1*r} ${yA}
                     H ${xB - s1*r} Q ${xB} ${yA} ${xB} ${yA + r}
                     V ${yC - r} Q ${xB} ${yC} ${xB + s2*r} ${yC}
                     H ${xD - s2*r} Q ${xD} ${yC} ${xD} ${yC + r} V ${y2}` }, g);
  svgEl("circle", { cx: xD, cy: y2, r: 6 }, g);
  return g;
}

/* Conector entre dos bloques que están lado a lado: va del borde derecho del
   que está a la izquierda al borde izquierdo del otro. Si se solapan en altura,
   es una línea horizontal a media altura del solape; si no, una curva. */
function connectSide(aBlock, bBlock) {
  const box = b => ({ x: +b.getAttribute("x"), y: +b.getAttribute("y"),
                      w: +b.getAttribute("width"), h: +b.getAttribute("height") });
  let a = box(aBlock), b = box(bBlock);
  if (b.x < a.x) [a, b] = [b, a];
  const x1 = a.x + a.w, x2 = b.x;
  const arriba = Math.max(a.y, b.y), abajo = Math.min(a.y + a.h, b.y + b.h);
  let y1, y2;
  if (arriba < abajo) y1 = y2 = (arriba + abajo) / 2;
  else { y1 = a.y + a.h / 2; y2 = b.y + b.h / 2; }
  const mx = (x1 + x2) / 2;
  const g = nuevoConector(aBlock, bBlock);
  svgEl("path", { d: y1 === y2 ? `M ${x1} ${y1} H ${x2}`
                               : `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}` }, g);
  svgEl("circle", { cx: x1, cy: y1, r: 6 }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  return g;
}

/* Conector entre dos bloques lejanos que pasa por encima de todo:
   sube desde el centro del borde superior del primero hasta un carril
   horizontal (yLane, sobre todos los bloques), corre hasta el segundo y baja
   a su borde superior. Así no cruza el contenido de en medio. */
function connectOver(fromBlock, toBlock, yLane) {
  const box = b => ({ x: +b.getAttribute("x"), y: +b.getAttribute("y"),
                      w: +b.getAttribute("width") });
  const a = box(fromBlock), b = box(toBlock);
  const r = 12;
  const x1 = a.x + a.w / 2, y1 = a.y;
  const x2 = b.x + b.w / 2, y2 = b.y;
  const s = Math.sign(x2 - x1) || 1; // hacia dónde corre el carril
  const g = nuevoConector(fromBlock, toBlock);
  svgEl("path", { d: `M ${x1} ${y1} V ${yLane + r} Q ${x1} ${yLane} ${x1 + s*r} ${yLane}
                     H ${x2 - s*r} Q ${x2} ${yLane} ${x2} ${yLane + r} V ${y2}` }, g);
  svgEl("circle", { cx: x1, cy: y1, r: 6 }, g);
  svgEl("circle", { cx: x2, cy: y2, r: 6 }, g);
  return g;
}

/* Como connectOver, pero termina en una palabra dentro de un bloque: sube
   desde el bloque al carril superior (yLane), corre hasta xDown, baja hasta la
   altura de la palabra y entra a ella por la izquierda. Conviene que la palabra
   esté al comienzo de su línea, así la entrada no tacha texto. */
function connectOverTo(fromBlock, toEl, yLane, xDown) {
  const a = { x: +fromBlock.getAttribute("x"), y: +fromBlock.getAttribute("y"),
              w: +fromBlock.getAttribute("width") };
  const b = worldRect(toEl);
  const pad = 4, r = 12;
  const x1 = a.x + a.w / 2, y1 = a.y;
  const y2 = b.y + b.h / 2, x2 = b.x - pad;
  const s = Math.sign(xDown - x1) || 1;
  const g = nuevoConector(fromBlock, toEl);
  marco(b, g);
  svgEl("path", { d: `M ${x1} ${y1} V ${yLane + r} Q ${x1} ${yLane} ${x1 + s*r} ${yLane}
                     H ${xDown - s*r} Q ${xDown} ${yLane} ${xDown} ${yLane + r}
                     V ${y2 - r} Q ${xDown} ${y2} ${xDown + r} ${y2} H ${x2}` }, g);
  svgEl("circle", { cx: x1, cy: y1, r: 6 }, g);
  return g;
}

/* Conector entre dos palabras de bloques distintos: sale desde la esquina
   inferior izquierda de la primera, por el interlineado, hasta un carril
   vertical (xLane), sube o baja hasta un carril horizontal (yLane), corre
   hasta xIn y entra a la segunda palabra por arriba. Conviene que sobre la
   segunda no haya texto en xIn. */
function connectWords(fromEl, toEl, xLane, yLane, xIn) {
  const a = worldRect(fromEl), b = worldRect(toEl);
  const pad = 4, r = 12;
  const g = nuevoConector(fromEl, toEl);
  marco(a, g);
  marco(b, g);
  const x1 = a.x - pad, y1 = a.y + a.h + pad, y2 = b.y - pad;
  const s1 = Math.sign(xLane - x1) || -1, sv = Math.sign(yLane - y1) || -1;
  const s2 = Math.sign(xIn - xLane) || -1;
  svgEl("path", { d: `M ${x1} ${y1} H ${xLane - s1*r} Q ${xLane} ${y1} ${xLane} ${y1 + sv*r}
                     V ${yLane - sv*r} Q ${xLane} ${yLane} ${xLane + s2*r} ${yLane}
                     H ${xIn - s2*r} Q ${xIn} ${yLane} ${xIn} ${yLane + r} V ${y2}` }, g);
  svgEl("circle", { cx: xIn, cy: y2, r: 6 }, g);
  return g;
}

/* Conector entre dos palabras lejanas por un recorrido dado: sale desde la
   esquina inferior izquierda de la primera (por el interlineado), pasa por los
   puntos de «pts» (tramos alternados horizontal/vertical, el primero
   horizontal) y baja a la segunda palabra por arriba, en la x del último punto.
   Las esquinas van redondeadas. */
function connectRoute(fromEl, toEl, pts) {
  const a = worldRect(fromEl), b = worldRect(toEl);
  const pad = 4, r = 12;
  const g = nuevoConector(fromEl, toEl);
  marco(a, g);
  marco(b, g);
  const P = [[a.x - pad, a.y + a.h + pad], ...pts, [pts[pts.length - 1][0], b.y - pad]];
  P[1] = [P[1][0], P[0][1]]; // el primer tramo es horizontal, a la altura de la salida
  svgEl("path", { d: rutaRedondeada(P, r) }, g);
  const fin = P[P.length - 1];
  svgEl("circle", { cx: fin[0], cy: fin[1], r: 6 }, g);
  return g;
}

/* Conector entre dos elementos por un recorrido completo P (del primero al
   segundo, tramos alternados): recuadra el origen y el destino (salvo los que
   ya tienen recuadro propio, como .resalta, o si el destino es un bloque y se
   pasa null) y marca la llegada con un punto. «destino» (opcional) es el
   elemento al que llega, para destacarlo al hacer clic, cuando no se recuadra. */
function connectVia(fromEl, toEl, P, destino) {
  const pad = 4;
  const g = nuevoConector(fromEl, toEl, destino);
  for (const el of [fromEl, toEl]) {
    if (!el || el.classList.contains("resalta")) continue;
    const a = worldRect(el);
    marco(a, g);
  }
  svgEl("path", { d: rutaRedondeada(P) }, g);
  const fin = P[P.length - 1];
  svgEl("circle", { cx: fin[0], cy: fin[1], r: 6 }, g);
  return g;
}

/* Trazo ortogonal por los puntos P, con las esquinas redondeadas (radio r) */
function rutaRedondeada(P, r = 12) {
  const dir = (p, q) => [Math.sign(q[0] - p[0]), Math.sign(q[1] - p[1])];
  let d = `M ${P[0][0]} ${P[0][1]}`;
  for (let i = 1; i < P.length - 1; i++) {
    const [ix, iy] = dir(P[i - 1], P[i]), [ox, oy] = dir(P[i], P[i + 1]);
    const [x, y] = P[i];
    // en tramos cortos (p. ej. al entrar por un interlineado) la esquina se achica
    const largo = (p, q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]);
    const ri = Math.min(r, largo(P[i - 1], P[i]) / 2, largo(P[i], P[i + 1]) / 2);
    d += ` L ${x - ix*ri} ${y - iy*ri} Q ${x} ${y} ${x + ox*ri} ${y + oy*ri}`;
  }
  const fin = P[P.length - 1];
  return d + ` L ${fin[0]} ${fin[1]}`;
}

/* Conector desde una palabra hacia un bloque lejano por un recorrido dado:
   sale por arriba de la palabra, pasa por los puntos de «pts» (tramos
   alternados, el primero vertical) y baja al borde superior del bloque, en
   la x del último punto. */
function connectPath(fromEl, toBlock, pts) {
  const a = worldRect(fromEl);
  const pad = 4;
  const g = nuevoConector(fromEl, toBlock);
  marco(a, g);
  const P = [[a.x + a.w / 2, a.y - pad], ...pts, [pts[pts.length - 1][0], +toBlock.getAttribute("y")]];
  P[1] = [P[0][0], P[1][1]]; // el primer tramo es vertical, sobre la palabra
  svgEl("path", { d: rutaRedondeada(P) }, g);
  const fin = P[P.length - 1];
  svgEl("circle", { cx: fin[0], cy: fin[1], r: 6 }, g);
  return g;
}

/* ---------- Lienzo infinito: arrastrar y zoom ---------- */
let view = { x: 0, y: 0, k: 1 };

function apply() {
  world.setAttribute("transform", `translate(${view.x},${view.y}) scale(${view.k})`);
}

// encuadra en pantalla un rectángulo del lienzo {x, y, width, height}
function encuadrar(b, pad = 40, kMax = 1.5) {
  // en pantallas chicas el margen fijo se comía la pantalla: con innerHeight
  // menor que 2*pad la escala salía negativa y el lienzo se veía invertido.
  // El margen se limita a una fracción de la pantalla y la escala nunca baja de 0.02
  const px = Math.min(pad, innerWidth * 0.06), py = Math.min(pad, innerHeight * 0.06);
  const k = Math.max(0.02, Math.min(kMax, (innerWidth - 2*px) / b.width, (innerHeight - 2*py) / b.height));
  view = {
    k,
    x: innerWidth / 2 - (b.x + b.width / 2) * k,
    y: innerHeight / 2 - (b.y + b.height / 2) * k,
  };
  apply();
}

// encuadra todo el contenido en pantalla
function center() { encuadrar(world.getBBox()); }

// vista con la que parte la página (la define contenido.js); si no hay, todo
let vistaInicial = null;
function inicio() { (vistaInicial || center)(); }

/* ---------- Destacar conexiones al hacer clic ----------
   Clic en un conector, una tarjeta o una palabra con conector: se destacan
   sus conectores y lo que unen; el resto se atenúa. Clic en el fondo (o
   de nuevo en lo mismo) lo quita. */
let seleccion = null;

// bloque (foreignObject) que contiene a un elemento, o el elemento si ya lo es
const bloqueDe = el => el?.closest?.("foreignObject") || null;

function destacar(sel) {
  seleccion = sel;
  const conectores = [...world.querySelectorAll(".conector")];
  world.querySelectorAll(".destacado").forEach(el => el.classList.remove("destacado"));
  board.classList.toggle("con-seleccion", !!sel);
  if (!sel) return;
  let activos;
  if (sel.conector) activos = conectores.filter(g => g === sel.conector);
  else if (sel.palabra) activos = conectores.filter(g => g._extremos.includes(sel.palabra));
  else activos = conectores.filter(g => g._extremos.some(x => bloqueDe(x) === sel.bloque));
  const bloques = new Set(sel.bloque ? [sel.bloque] : []);
  for (const g of activos) {
    g.classList.add("destacado");
    for (const x of g._extremos) {
      bloques.add(bloqueDe(x));
      if (x.tagName !== "foreignObject") x.classList.add("destacado");
    }
  }
  if (sel.palabra) { sel.palabra.classList.add("destacado"); bloques.add(bloqueDe(sel.palabra)); }
  bloques.forEach(b => b?.classList.add("destacado"));
}

// tras dibujar los conectores: a cada trazo se le suma uno invisible y más
// ancho, para que sea fácil hacer clic en él; y se vuelve a aplicar lo destacado
function redestacar() {
  world.querySelectorAll(".conector path:not(.toque):not(.casco)").forEach(p => {
    const t = p.cloneNode();
    t.classList.add("toque");
    p.parentNode.appendChild(t);
    // contorno negro bajo el trazo blanco: así se ve también cuando cruza una
    // tarjeta (blanca) al entrar por un interlineado
    const c = p.cloneNode();
    c.classList.add("casco");
    p.parentNode.insertBefore(c, p);
  });
  if (!seleccion) return;
  if (seleccion.conector) return destacar(null); // ese conector ya no existe
  destacar(seleccion);
}

function clicEn(target) {
  if (target._el) target = target._el;
  // elementos con una acción propia al hacer clic («bibliografía», el interruptor)
  const accion = target.closest?.(".accion");
  if (accion?._accion) return accion._accion();
  const g = target.closest?.(".conector");
  let sel = null;
  if (g) sel = { conector: g };
  else {
    const extremos = new Set([...world.querySelectorAll(".conector")].flatMap(c => c._extremos));
    let palabra = null;
    for (let el = target; el && el !== world; el = el.parentNode)
      if (extremos.has(el) && el.tagName !== "foreignObject") { palabra = el; break; }
    const bloque = bloqueDe(target);
    if (palabra) sel = { palabra };
    else if (bloque) sel = { bloque };
  }
  const igual = sel && seleccion &&
    ["conector", "palabra", "bloque"].every(k => sel[k] === seleccion[k]);
  destacar(igual ? null : sel);
}

/* Arrastrar con un dedo (o el mouse) y pellizcar con dos para hacer zoom.
   Antes cada dedo movía el lienzo por su cuenta y la vista saltaba. */
const punteros = new Map(); // pointerId → {x, y}
let drag = null;   // un solo puntero
let pinza = null;  // dos punteros
let navegado = false; // el usuario ya movió la vista (ver «resize»)

function empezarArrastre(x, y, target) {
  drag = { x: x - view.x, y: y - view.y, x0: x, y0: y, target, movio: false };
}
function empezarPinza() {
  const [a, b] = [...punteros.values()];
  pinza = {
    d: Math.hypot(b.x - a.x, b.y - a.y) || 1,
    cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2,
    v: { ...view },
  };
}

board.addEventListener("pointerdown", e => {
  punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
  board.setPointerCapture(e.pointerId);
  board.classList.add("dragging");
  if (punteros.size === 1) empezarArrastre(e.clientX, e.clientY, e.target);
  else if (punteros.size === 2) { drag = null; empezarPinza(); }
});
board.addEventListener("pointermove", e => {
  if (!punteros.has(e.pointerId)) return;
  punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinza && punteros.size >= 2) {
    const [a, b] = [...punteros.values()];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const k = Math.min(20, Math.max(0.02, pinza.v.k * d / pinza.d));
    // el punto del lienzo que estaba bajo el centro de los dedos sigue bajo ellos
    view.k = k;
    view.x = cx - (pinza.cx - pinza.v.x) * (k / pinza.v.k);
    view.y = cy - (pinza.cy - pinza.v.y) * (k / pinza.v.k);
    navegado = true;
    apply();
  } else if (drag) {
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) >= 8) drag.movio = true;
    if (!drag.movio) return; // tolerancia: un toque con el dedo siempre se mueve un poco
    view.x = e.clientX - drag.x;
    view.y = e.clientY - drag.y;
    navegado = true;
    apply();
  }
});
function soltar(e) {
  if (!punteros.has(e.pointerId)) return;
  punteros.delete(e.pointerId);
  // si casi no se movió, es un clic (no después de una pinza)
  if (e.type === "pointerup" && drag && !drag.movio && !pinza) clicEn(drag.target);
  if (punteros.size === 1) {
    // queda un dedo tras pellizcar: sigue arrastrando desde donde está, sin clic
    pinza = null;
    const [p] = [...punteros.values()];
    empezarArrastre(p.x, p.y, null);
    drag.movio = true;
  } else if (punteros.size === 0) {
    drag = null; pinza = null;
    board.classList.remove("dragging");
  }
}
board.addEventListener("pointerup", soltar);
board.addEventListener("pointercancel", soltar);

board.addEventListener("wheel", e => {
  e.preventDefault();
  // deltaMode 1 = líneas (algunos ratones): pasar a píxeles
  const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
  // pellizco en trackpad (llega con ctrlKey) da deltas pequeños: más sensible
  const factor = Math.exp(-d * (e.ctrlKey ? 0.012 : 0.004));
  const k = Math.min(20, Math.max(0.05, view.k * factor));
  // zoom hacia el cursor
  view.x = e.clientX - (e.clientX - view.x) * (k / view.k);
  view.y = e.clientY - (e.clientY - view.y) * (k / view.k);
  view.k = k;
  navegado = true;
  apply();
}, { passive: false });

// tecla 0 = encuadrar todo; tecla 1 = volver a la vista inicial
addEventListener("keydown", e => {
  if (e.key === "0") { center(); navegado = true; }
  if (e.key === "1") { inicio(); navegado = false; }
});
/* En el teléfono «resize» llega cada vez que la barra del navegador aparece o
   se esconde (al arrastrar). Antes eso devolvía la vista al inicio en plena
   navegación. Ahora: si el usuario no ha navegado, se vuelve a encuadrar;
   si ya navegó, se mantiene el mismo punto del lienzo en el centro. */
let tamano = { w: innerWidth, h: innerHeight };
addEventListener("resize", () => {
  if (!navegado) inicio();
  else {
    view.x += (innerWidth - tamano.w) / 2;
    view.y += (innerHeight - tamano.h) / 2;
    apply();
  }
  tamano = { w: innerWidth, h: innerHeight };
});
