/* Contenido del diagrama. Los textos vienen de contenido.md;
   aquí solo se decide dónde va cada bloque. (0,0) es el centro del lienzo.

   Cada bloque tiene un nombre (la clave de «items»). Si contenido.md trae un
   comentario <!-- posiciones: {"nombre":[x,y], ...} --> (lo escribe editor.py),
   esas posiciones reemplazan a las automáticas de abajo. */

// leer las posiciones guardadas desde el editor
function leerPosiciones(md) {
  const m = md.match(/<!--\s*posiciones:\s*([\s\S]*?)-->/);
  if (!m) return {};
  try { return JSON.parse(m[1]); } catch { return {}; }
}

/* Zonas, marcas y recuadros sobre una imagen: vienen con left/top/width/height
   en % de la imagen, pero Safari dibuja fuera de lugar lo que va con position
   dentro del lienzo. Se apilan en una grilla (ver .marco en style.css) y aquí
   se pasan a márgenes y tamaños en píxeles. El ancho de la tarjeta no cambia
   con el zoom, así que los píxeles valen siempre. */
function sinPosicion() {
  for (const marco of world.querySelectorAll(".marco")) {
    const img = marco.querySelector("img");
    const W = img.offsetWidth, H = img.offsetHeight;
    for (const s of marco.querySelectorAll(":scope > span")) {
      const pct = v => (parseFloat(v) || 0) / 100;
      const { left, top, width, height } = s.style;
      s.style.cssText = `margin-left:${pct(left) * W}px; margin-top:${pct(top) * H}px;` +
                        `width:${pct(width) * W}px; height:${pct(height) * H}px`;
    }
  }
}

async function montar() {
  let md;
  try {
    md = await (await fetch("contenido.md", { cache: "no-store" })).text();
  } catch (e) {
    makeHTMLBlock(`<div class="nota">No se pudo leer <b>contenido.md</b>.
      Abre la página con un servidor local (ver README).</div>`, -250, -60, 500);
    center();
    return null;
  }
  const { titulo, bloques } = parseContenido(md);
  const posiciones = leerPosiciones(md);
  const items = {}; // nombre → foreignObject

  const nota = (nombre, x, y, w, clase = "nota") =>
    (items[nombre] = makeHTMLBlock(`<div class="${clase}">${bloques[nombre]}</div>`, x, y, w));

  /* ---------- Palabra central ---------- */
  const palabra = makeDisplayWord(titulo, 0, 0);

  /* ---------- Definición de la RAE ---------- */
  const definicion = nota("definicion", -470, 120, 940, "def");
  definicion.classList.add("siempre");

  /* ---------- Interruptor a la derecha de la palabra ----------
     Al abrir la página solo se ven la palabra y la definición; «on» muestra
     las líneas y las fichas (ver #board.apagado en style.css) */
  const interruptor = makeHTMLBlock(
    `<div class="interruptor accion" role="switch" aria-checked="false" aria-label="Mostrar líneas y fichas">` +
    `<span class="perilla"></span><span class="etq"></span></div>`, 0, 0, 140);
  interruptor.classList.add("siempre");
  // en el editor el lienzo parte encendido (sin la clase «apagado»)
  interruptor.querySelector(".interruptor").setAttribute("aria-checked", !board.classList.contains("apagado"));
  interruptor.querySelector(".interruptor")._accion = () => {
    const encendido = board.classList.toggle("apagado") === false;
    interruptor.querySelector(".interruptor").setAttribute("aria-checked", encendido);
    if (!encendido) destacar(null); // apagado, nada queda destacado
  };
  // en el teléfono no hay interruptor: todo se ve desde el comienzo
  if (esMovil) {
    board.classList.remove("apagado");
    interruptor.remove();
  }

  /* ---------- Nota: ¿quién usó «energía» primero? ---------- */
  const notaYoung = nota("young-bernoulli", 620, 20, 440);

  /* ---------- Columna izquierda, de abajo hacia arriba (Han al final) ---------- */
  const columna = ["faure", "disponibilidad", "soto", "hermsen", "han", "han-potencia", "han-rabia", "han-laborans"]
    .map(n => nota(n, -840, 0, 440));
  const notaDisp = items["disponibilidad"];
  // Giannini, el domingo en el alma: va a la derecha de «potencia de no hacer» (Han)
  const notaDomingo = nota("giannini-domingo", 0, 0, 440);
  // Turkle, el caso de Diane: va a la derecha de «autoexplotación» (Han)
  const notaDiane = nota("turkle-diane", 0, 0, 440);

  /* ---------- Columna bajo la definición: imágenes con número → «fuentes» ---------- */
  // «sobre»: zonas o marcas que van encima de la imagen (en % de la imagen)
  const imagen = (nombre, src, alt, n, extra = "", x = -350, w = 700, titulo = "", sobre = "") =>
    (items[nombre] = makeHTMLBlock(
      (n ? `<div class="nota con-num"><span class="num">${n}</span>` : `<div class="nota">`) +
      (titulo ? `<p class="titulo">${titulo}</p>` : "") +
      (sobre ? `<div class="marco"><img src="${src}" alt="${alt}">${sobre}</div>` : `<img src="${src}" alt="${alt}">`) +
      `${extra}</div>`,
      x, 0, w));
  const imgTrabajo = imagen("img-trabajo", "img/trabajo-etimologia.png", "Corominas, entrada TRABAJAR", 0);
  imagen("img-lehrman", "img/energy-lehrman.png", "Lehrman, Energy Is Not The Ability To Do Work, p. 15", 0);
  imagen("img-thomson", "img/thomson-1851.png", "Thomson, On the Dynamical Theory of Heat, § 9", 0,
    `<p class="pie">William Thomson, leído ante la Royal Society of Edinburgh el 17 de marzo de <span id="a-1851-thomson" class="ancla"><b>1851</b></span></p>`,
    -350, 700, "leyes de la termodinámica",
    // la zona marca «(Joule)» en la Prop. I, destino del conector desde «julios»
    `<span id="a-joule" class="zona" style="left:16.3%; top:21.2%; width:7.4%; height:7%"></span>`);
  imagen("img-tren", "img/estacion-copiapo.jpg", "Estación de ferrocarril de Copiapó", 1,
    `<p class="pie">Estación de ferrocarril de <b>Copiapó</b> (construida en 1854). Fotografía publicada en E. Poirier, <i>Chile en 1910</i> (<b>1910</b>)</p>` +
    bloques["tren"]);
  nota("virilio", -350, 0, 700);
  // nota de Sucesos: la zona marca «Salitrera Santa Luisa» (1.ª línea) para el
  // conector que viene de «sodium nitrate» en el pantallazo de Britannica
  items["img-taltal"] = makeHTMLBlock(
    `<div class="nota con-num"><span class="num">2</span>` +
    `<div class="marco"><img src="img/accidente-taltal.png" alt="Sucesos n.º 768, De Santa Luisa, Taltal">` +
    `<span id="a-santa-luisa" class="zona" style="left:30%; top:9.6%; width:17.3%; height:2.6%"></span></div></div>`,
    -350, 0, 700);
  imagen("img-accidentes", "img/accidentes-wikipedia.png", "Wikipedia, Anexo:Accidentes ferroviarios en Chile", 3);
  // «fuentes» no va en el lienzo: queda solo la palabra «bibliografía» en la
  // esquina inferior derecha (ver conectar()) y al hacer clic se abre encima
  const biblio = makeHTMLBlock(`<span class="biblio accion">bibliografía</span>`, 0, 0, 400);
  const overlay = document.createElement("div");
  overlay.id = "overlay-biblio";
  overlay.hidden = true;
  overlay.innerHTML = `<div class="nota fuentes"><button class="cerrar" aria-label="Cerrar">×</button>` +
    `${bloques["fuentes-trabajo"]}</div>`;
  document.body.appendChild(overlay);
  const cerrarOverlay = () => { overlay.hidden = true; };
  biblio.querySelector(".biblio")._accion = () => { overlay.hidden = false; overlay.scrollTop = 0; };
  overlay.addEventListener("click", e => {
    if (e.target === overlay || e.target.closest(".cerrar")) cerrarOverlay();
  });
  addEventListener("keydown", e => { if (e.key === "Escape") cerrarOverlay(); });
  // portada de El capital: a la derecha de lo ferroviario en Chile
  // (el año 1867 de la portada va destacado con un recuadro; ver .resalta en style.css)
  const imgCapital = items["img-capital"] = makeHTMLBlock(
    `<div class="nota con-num"><span class="num">5</span>` +
    `<div class="marco"><img src="img/capital.jpg" alt="Marx, Das Kapital, portada de la primera edición (1867)">` +
    `<span id="a-1867-capital" class="resalta" style="left:43.6%; top:77.4%; width:8.4%; height:3.2%"></span></div></div>`,
    0, 0, 440);
  // la dinamita según Britannica (pantallazo); las zonas marcan «1867» (→ El
  // capital), «dynamis» (→ poder) y «sodium nitrate» (→ Salitrera Santa Luisa)
  const imgBritannica = items["img-britannica"] = makeHTMLBlock(
    `<div class="nota con-num"><span class="num">6</span>` +
    `<div class="marco"><img src="img/britannica-dinamita.png" alt="Britannica, Explosive: Dynamite">` +
    `<span id="a-1867-brit" class="zona" style="left:65.9%; top:33.8%; width:4.7%; height:2.4%"></span>` +
    `<span id="a-salitre" class="zona" style="left:18.2%; top:68.2%; width:14.0%; height:2.6%"></span>` +
    `<span id="a-dynamis-brit" class="zona" style="left:10.9%; top:37.7%; width:8.1%; height:2.6%"></span></div></div>`,
    0, 0, 700);
  // manifiesto de Juan Downey (1968): bajo «melancolía y literatura» (Soto);
  // la primera frase va destacada con resaltador amarillo (ver .marca)
  const imgDowney = items["img-downey"] = makeHTMLBlock(
    `<div class="nota">` +
    `<div class="marco"><img src="img/downey-manifiesto.png" alt="Juan Downey, Esculturas audio-cinéticas operadas electrónicamente, 1968">` +
    `<span class="marca" style="left:3%; top:46%; width:46.6%; height:3.7%"></span>` +
    `<span class="marca" style="left:3%; top:49.9%; width:14%; height:3.7%"></span></div></div>`,
    0, 0, 700);
  const bajo = ["img-trabajo", "img-lehrman", "img-thomson", "img-tren", "virilio", "img-taltal", "img-accidentes"]
    .map(n => items[n]);

  /* ---------- Burbujas de la acepción 1: cada una sale de su palabra ----------
     (bloque de contenido.md → ancla en la definición), en el orden del texto */
  const origenes = [
    ["eficiente", "a-eficacia"],
    ["poder",     "a-poder"],
    ["virtud",    "a-virtud"],
    ["ergon",     "a-obrar"],
    ["praxis",    "a-obrar"],
    ["poiesis",   "a-obrar"],
  ];
  const burbujas = origenes.map(([n]) => nota(n, 620, 0, 440));
  // acto (enérgeia): al lado de poder (dýnamis), como contraste
  const notaActo = nota("energeia-acto", 0, 0, 440);
  /* ---------- Busto de Aristóteles: al final de la columna derecha ---------- */
  imagen("img-aristoteles", "img/aristoteles.png", "Busto de Aristóteles (Ludovisi), Palazzo Altemps, Roma", 4, "", 620, 440);
  const derecha = [...burbujas, items["img-aristoteles"]];

  // medir cuando las fuentes e imágenes ya cargaron
  await document.fonts.ready;
  await Promise.all([...world.querySelectorAll("img")].map(i => i.decode().catch(() => {})));
  sinPosicion();
  center(); // vista válida antes de medir
  world.querySelectorAll("foreignObject").forEach(fitHeight);
  biblio.setAttribute("width", biblio.querySelector(".biblio").offsetWidth + 4);
  {
    // a la derecha de la palabra, pasados los carriles verticales de «Física»
    // y «ἐνέργεια» (que suben justo a su derecha), centrado en su altura
    const p = palabra.getBBox();
    interruptor.setAttribute("x", p.x + p.width + 100);
    interruptor.setAttribute("y", p.y + p.height / 2 - +interruptor.getAttribute("height") / 2);
  }

  /* ---------- Disposición automática ---------- */
  const y = el => +el.getAttribute("y");
  const h = el => +el.getAttribute("height");
  const apilarSobre = (lista) => { // cada uno encima del anterior
    for (let i = 1; i < lista.length; i++) lista[i].setAttribute("y", y(lista[i - 1]) - 40 - h(lista[i]));
  };
  const apilarBajo = (lista, y0) => { // cada uno debajo del anterior
    let yy = y0;
    for (const b of lista) { b.setAttribute("y", yy); yy += h(b) + 40; }
  };

  // Faure centrada respecto de la palabra, sin bajar hasta la definición (y = 120);
  // el resto de la columna se apila encima
  columna[0].setAttribute("y", Math.min(-h(columna[0]) / 2, 120 - 40 - h(columna[0])));
  apilarSobre(columna);
  apilarBajo(derecha, y(notaYoung) + h(notaYoung) + 40);
  // bajo la definición, con espacio para el carril de «Capacidad»
  apilarBajo(bajo, y(definicion) + h(definicion) + 80);

  /* ---------- Posiciones guardadas desde el editor ---------- */
  const nombreDe = fo => Object.keys(items).find(n => items[n] === fo);
  for (const [nombre, [px, py]] of Object.entries(posiciones)) {
    if (!items[nombre]) continue;
    items[nombre].setAttribute("x", px);
    items[nombre].setAttribute("y", py);
  }
  // en las columnas que se apilan hacia abajo, un bloque nuevo (sin posición
  // guardada) va bajo el anterior y empuja hacia abajo a los que lo siguen
  if (Object.keys(posiciones).length) {
    for (const lista of [bajo, derecha]) {
      for (let i = 1; i < lista.length; i++) {
        const b = lista[i], prev = lista[i - 1];
        if (nombreDe(b) in posiciones) continue;
        const yb = y(prev) + h(prev) + 40;
        b.setAttribute("x", prev.getAttribute("x"));
        b.setAttribute("y", yb);
        for (const sig of lista.slice(i + 1))
          if (y(sig) >= yb) sig.setAttribute("y", y(sig) + h(b) + 40);
      }
    }
    // en la columna izquierda (que se apila hacia arriba), un bloque nuevo va
    // encima del anterior
    for (let i = 1; i < columna.length; i++) {
      const b = columna[i], prev = columna[i - 1];
      if (nombreDe(b) in posiciones) continue;
      b.setAttribute("x", prev.getAttribute("x"));
      b.setAttribute("y", y(prev) - 40 - h(b));
    }
  }

  // si no tiene posición guardada, la cita del domingo va a la derecha de
  // «potencia de no hacer», alineada arriba con ella
  if (!("giannini-domingo" in posiciones)) {
    const hp = items["han-potencia"];
    notaDomingo.setAttribute("x", +hp.getAttribute("x") + +hp.getAttribute("width") + 40);
    notaDomingo.setAttribute("y", y(hp));
  }
  // igual con la cita de Diane, a la derecha de «autoexplotación»
  if (!("turkle-diane" in posiciones)) {
    const ha = items["han"];
    notaDiane.setAttribute("x", +ha.getAttribute("x") + +ha.getAttribute("width") + 40);
    notaDiane.setAttribute("y", y(ha));
  }
  // la portada de El capital, a la derecha de la estación de Copiapó
  if (!("img-capital" in posiciones)) {
    const tr = items["img-tren"];
    imgCapital.setAttribute("x", +tr.getAttribute("x") + +tr.getAttribute("width") + 40);
    imgCapital.setAttribute("y", y(tr));
  }
  // el manifiesto de Downey, debajo de «melancolía y literatura» (Soto)
  if (!("img-downey" in posiciones)) {
    const so = items["soto"];
    imgDowney.setAttribute("x", so.getAttribute("x"));
    imgDowney.setAttribute("y", y(so) + h(so) + 40);
  }
  // acto (enérgeia), a la derecha de poder (dýnamis), alineada arriba con ella
  if (!("energeia-acto" in posiciones)) {
    const pod = items["poder"];
    notaActo.setAttribute("x", +pod.getAttribute("x") + +pod.getAttribute("width") + 40);
    notaActo.setAttribute("y", y(pod));
  }
  // el pantallazo de Britannica, a la derecha de El capital (ambos de 1867),
  // con un hueco ancho entre ellos para los carriles de los conectores
  if (!("img-britannica" in posiciones)) {
    imgBritannica.setAttribute("x", +imgCapital.getAttribute("x") + +imgCapital.getAttribute("width") + 128);
    imgBritannica.setAttribute("y", y(imgCapital) + 72);
  }

  /* ---------- Conectores (se pueden redibujar si se mueven los bloques) ---------- */
  function conectar() {
    world.querySelectorAll(".conector").forEach(g => g.remove());
    // «bibliografía» en la esquina: su borde derecho no pasa del de la tarjeta
    // de Britannica (dinamita) ni su borde inferior del de los accidentes
    // ferroviarios en Chile
    {
      const brit = imgBritannica, acc = items["img-accidentes"];
      biblio.setAttribute("x", +brit.getAttribute("x") + +brit.getAttribute("width") - +biblio.getAttribute("width"));
      biblio.setAttribute("y", y(acc) + h(acc) - h(biblio));
    }
    // «ἐνέργεια» (definición) → «ἐνέργεια» en la nota de Young: entra a la
    // palabra por la izquierda (está al comienzo de su línea), así no comparte
    // la entrada del título con la línea que viene de «Física»
    // Trazo ortogonal: sale a la derecha, sube por un carril paralelo al de
    // «Física» (un poco más a la derecha, así no se cruzan) y entra a la palabra.
    const p = palabra.getBBox();
    {
      const gr = document.getElementById("griego"), en = document.getElementById("a-energeia-young");
      const a = worldRect(gr), b = worldRect(en), pad = 4;
      const xSube = p.x + p.width + 20 + 32;   // 32 a la derecha del carril de «Física»
      const yIn = b.y + b.h / 2;
      connectVia(gr, null, [[a.x + a.w + pad, a.y + a.h / 2], [xSube, a.y + a.h / 2],
        [xSube, yIn], [b.x - pad, yIn]], en);
    }
    // «Física» (acepción 2) → la misma nota: rodea la definición por la izquierda,
    // pasa entre la palabra central y la definición y entra al título por arriba
    const defY = y(definicion);
    const fisica = worldRect(document.getElementById("a-fisica"));
    {
      const yGap = fisica.y - 18;                       // hueco entre las acepciones 1 y 2
      const xLeft = +definicion.getAttribute("x") - 20; // a la izquierda de la definición
      const yTop = (p.y + p.height + defY) / 2;         // entre la palabra y la definición
      const xRise = p.x + p.width + 20;                 // ya pasada la palabra, sube recto
      const yTit = y(notaYoung) + 36;                   // altura del título
      connectVia(document.getElementById("a-fisica"), null, [[fisica.x + 14, fisica.y - 4],
        [fisica.x + 14, yGap], [xLeft, yGap], [xLeft, yTop], [xRise, yTop],
        [xRise, yTit], [+notaYoung.getAttribute("x"), yTit]], notaYoung);
    }
    // física de la revolución industrial → leyes de la termodinámica (Thomson)
    connectBlocks(notaYoung, items["img-thomson"]);
    connectBelow(document.getElementById("a-trabajo"), imgTrabajo);
    // «trabajo» → animal laborans (Han); la etimología de trabajo → autoexplotación (Han)
    connectBelow(document.getElementById("a-trabajo"), items["han-laborans"]);
    connectBlocks(imgTrabajo, items["han"]);
    // autoexplotación (Han) ↔ el caso de Diane (Turkle)
    connectSide(items["han"], notaDiane);
    // «autoexplotación» (Han) → tarjeta de Britannica: sube al hueco entre la
    // etimología de «trabajo» y Han, corre a la derecha sobre Turkle hasta el
    // hueco antes de Thomson, sube al pasillo bajo las burbujas de la derecha
    // (sobre la estación de Copiapó y El capital) y baja a la tarjeta
    {
      const bloque = n => { const b = items[n];
        return { x: +b.getAttribute("x"), y: +b.getAttribute("y"),
                 r: +b.getAttribute("x") + +b.getAttribute("width"),
                 b: +b.getAttribute("y") + +b.getAttribute("height") }; };
      const trab = bloque("img-trabajo"), han = bloque("han"), diane = bloque("turkle-diane");
      const thom = bloque("img-thomson"), tren = bloque("img-tren"), brit = bloque("img-britannica");
      const yHueco = (trab.b + han.y) / 2;
      const xSube = (diane.r + thom.x) / 2;
      const yPasillo = Math.min(tren.y, thom.y) - 190;
      const xBaja = brit.x + (brit.r - brit.x) / 2;
      connectPath(document.getElementById("a-autoexplotacion"), imgBritannica,
        [[0, yHueco], [xSube, yHueco], [xSube, yPasillo], [xBaja, yPasillo]]);
    }
    // «sistema» → El capital: baja bajo la definición (entre los carriles de
    // «Capacidad» y «julios»), corre a la derecha hasta el hueco entre la nota
    // de Young y las burbujas, baja hasta justo encima de la estación de
    // Copiapó y entra a la portada por arriba
    const tren = items["img-tren"];
    connectSteps(document.getElementById("a-sistema"), imgCapital,
      y(definicion) + h(definicion) + 40,
      +tren.getAttribute("x") + 108,
      y(tren) - 72);
    // termodinámica (1851) ↔ estación de tren en Chile (1851); ambas → Virilio;
    // Virilio → accidentes ferroviarios y nota de prensa, que se conectan entre sí
    // «julios» → leyes de la termodinámica: baja bajo la definición (un carril
    // más abajo que el de «Capacidad»), corre a la derecha y entra por arriba,
    // a la izquierda de la línea que llega desde la nota de Young
    // «julios» → «(Joule)» en la Prop. I de Thomson: baja bajo la definición,
    // corre a la izquierda de la tarjeta, baja por fuera y entra por el
    // interlineado entre la 2.ª y la 3.ª línea del texto escaneado
    const thomson = items["img-thomson"];
    {
      const ju = document.getElementById("a-julios"), jo = document.getElementById("a-joule");
      const a = worldRect(ju), b = worldRect(jo), pad = 4;
      const imgH = b.h / 0.07;                       // la zona mide 7 % del alto de la imagen
      const yInt = b.y - imgH * 0.015;               // a mitad del interlineado sobre «(Joule)»
      const xIzq = +thomson.getAttribute("x") - 28;
      const xMed = a.x + a.w / 2, xJo = b.x + b.w / 2;
      connectVia(ju, jo, [[xMed, a.y + a.h + pad], [xMed, y(definicion) + h(definicion) + 60],
        [xIzq, y(definicion) + h(definicion) + 60], [xIzq, yInt], [xJo, yInt], [xJo, b.y - pad]]);
    }
    // 1851 (lectura de Thomson) → 1851 (primera locomotora, cita de Marín
    // Vicuña): sale a la derecha, cruza al hueco entre las tarjetas, va al
    // espacio entre el pie de la foto y la cita y baja a la palabra
    {
      const t = document.getElementById("a-1851-thomson"), c = document.getElementById("a-1851-tren");
      const a = worldRect(t), b = worldRect(c), pad = 4;
      const tr = items["img-tren"];
      const pie = worldRect(tr.querySelector(".pie"));
      const cita = worldRect(tr.querySelector("blockquote"));
      const yHueco = (pie.y + pie.h + cita.y) / 2;
      const xHueco = (+thomson.getAttribute("x") + +thomson.getAttribute("width") + +tr.getAttribute("x")) / 2;
      const xC = b.x + b.w / 2;
      connectVia(t, c, [[a.x + a.w + pad, a.y + a.h / 2], [xHueco, a.y + a.h / 2],
        [xHueco, yHueco], [xC, yHueco], [xC, b.y - pad]]);
    }
    connectBlocks(items["img-thomson"], items["virilio"]);
    connectBlocks(items["img-tren"], items["virilio"]);
    connectBlocks(items["virilio"], items["img-accidentes"]);
    connectBlocks(items["virilio"], items["img-taltal"]);
    connectSide(items["img-accidentes"], items["img-taltal"]);
    // «ἐνέργεια» (nota de Young) → acto (enérgeia): sale a la derecha por el
    // interlineado, baja por fuera de la nota hasta un carril sobre las
    // tarjetas (por encima del de «dynamis»), corre a la derecha y baja a
    // «acto» por arriba
    {
      const de = document.getElementById("a-energeia-young"), r = worldRect(de), pad = 4;
      const acto = items["energeia-acto"], pod = items["poder"];
      const xR = +notaYoung.getAttribute("x") + +notaYoung.getAttribute("width") + 40;
      const ySale = r.y + r.h + pad;
      const yCarril = Math.min(y(pod), y(acto)) - 76;
      const xIn = +acto.getAttribute("x") + 220;
      connectVia(de, null, [[r.x + r.w + pad, ySale], [xR, ySale], [xR, yCarril],
        [xIn, yCarril], [xIn, y(acto)]], acto);
    }
    // dýnamis (título de poder) → acto (enérgeia)
    connect(document.getElementById("a-dynamis"), notaActo);
    // «dynamis» (Britannica, el origen del nombre «dinamita») → «δύναμις
    // dýnamis» en la tarjeta «poder»: sale a la izquierda por el interlineado,
    // sube por el hueco a la izquierda de la tarjeta de Britannica, cruza a la
    // derecha bajo las burbujas, sube por fuera a la derecha de ellas y de
    // «acto», pasa sobre las tarjetas y baja a la palabra por arriba
    {
      const bloque = n => { const b = items[n];
        return { x: +b.getAttribute("x"), y: +b.getAttribute("y"),
                 r: +b.getAttribute("x") + +b.getAttribute("width"),
                 b: +b.getAttribute("y") + +b.getAttribute("height") }; };
      const brit = bloque("img-britannica"), poi = bloque("poiesis"), pod = bloque("poder");
      const acto = bloque("energeia-acto");
      const destino = document.getElementById("a-dynamis");
      const xIzq = brit.x - 40;
      const yMedio = (poi.b + brit.y) / 2;
      const xDer = acto.r + 56; // por fuera, a la derecha de «acto»
      const yArriba = Math.min(pod.y, acto.y) - 40;
      const xIn = worldRect(destino).x + 30;
      connectRoute(document.getElementById("a-dynamis-brit"), destino,
        [[xIzq, 0], [xIzq, yMedio], [xDer, yMedio], [xDer, yArriba], [xIn, yArriba]]);
    }
    // «1867» (Britannica, la dinamita) → «1867» (portada de El capital): sale
    // por encima de la línea, corre a la izquierda hasta el carril más cercano
    // a El capital, baja hasta el año de la portada y entra por la derecha
    {
      const de = document.getElementById("a-1867-brit"), a = document.getElementById("a-1867-capital");
      const r1 = worldRect(de), r2 = worldRect(a), pad = 4;
      const xCarril = (+imgCapital.getAttribute("x") + +imgCapital.getAttribute("width") + +imgBritannica.getAttribute("x")) / 2 - 36;
      const ySale = r1.y - pad - 12, yEntra = r2.y + r2.h / 2;
      connectVia(de, a, [[r1.x + r1.w / 2, r1.y - pad], [r1.x + r1.w / 2, ySale],
        [xCarril, ySale], [xCarril, yEntra], [r2.x + r2.w + pad, yEntra]]);
    }
    // «sodium nitrate» (Britannica) → «Salitrera Santa Luisa» (nota 5): sale
    // por el interlineado bajo la palabra hacia la izquierda, sube por el hueco
    // entre bloques hasta justo encima de la nota de Sucesos y baja a la palabra
    // por su lado izquierdo (sin tocar el título de la nota)
    const taltal = items["img-taltal"], luisa = document.getElementById("a-santa-luisa");
    connectWords(document.getElementById("a-salitre"), luisa,
      +imgBritannica.getAttribute("x") - 80, // carril más afuera que el de «dynamis», así no se cruzan
      y(taltal) - 30,
      worldRect(luisa).x + 10);
    // «Capacidad» → disponibilidad: pasa por debajo de la definición
    connectLeft(document.getElementById("a-capacidad"), notaDisp, y(definicion) + h(definicion) + 20);
    // disponibilidad → potencia de no hacer (Han): están en extremos opuestos,
    // así que la línea pasa por encima de todos los bloques
    const tope = Math.min(...[...world.querySelectorAll("foreignObject")].map(y));
    connectOver(notaDisp, items["han-potencia"], tope - 60);
    // une dos bloques según cómo queden dispuestos: si se solapan en
    // horizontal (uno sobre otro), línea vertical; si no, línea lateral
    const unir = (a, b) => {
      const ax = +a.getAttribute("x"), aw = +a.getAttribute("width");
      const bx = +b.getAttribute("x"), bw = +b.getAttribute("width");
      if (Math.max(ax, bx) < Math.min(ax + aw, bx + bw))
        return y(a) <= y(b) ? connectBlocks(a, b) : connectBlocks(b, a);
      return connectSide(a, b);
    };
    // melancolía y literatura (Soto) ↔ manifiesto de Downey
    unir(items["soto"], imgDowney);
    // potencia de no hacer (Han) ↔ Lehrman
    unir(items["han-potencia"], items["img-lehrman"]);
    // potencia de no hacer (Han) ↔ la energía de la rabia (Han)
    unir(items["han-potencia"], items["han-rabia"]);
    // siempre conectados (Turkle) ↔ accidente (Virilio)
    unir(notaDiane, items["virilio"]);
    // afectos defectivos (Faure) ↔ melancolía y literatura (Soto)
    connectSide(items["faure"], items["soto"]);
    // «depresión» (en la cita de Hermsen) → afectos defectivos (Faure), que
    // está justo encima: sale a la izquierda por el interlineado, sube por
    // fuera de la tarjeta de Hermsen y entra a Faure por su borde inferior
    {
      const dep = document.getElementById("a-depresion"), r = worldRect(dep), pad = 4;
      const her = items["hermsen"], fau = items["faure"];
      const xL = +her.getAttribute("x") - 24;
      const fauB = y(fau) + h(fau);
      const yMid = (fauB + y(her)) / 2;
      const xIn = +fau.getAttribute("x") + 120;
      const ySale = r.y + r.h + pad;
      connectVia(dep, null, [[r.x - pad, ySale], [xL, ySale], [xL, yMid], [xIn, yMid], [xIn, fauB]], fau);
    }
    // potencia de no hacer (Han) ↔ el domingo en el alma (Giannini)
    connectSide(items["han-potencia"], notaDomingo);
    // disponibilidad → «da en otro» (poder, Metafísica V 12): comparte el
    // tronco superior con la línea anterior y baja por el hueco entre
    // «eficiente» y «poder», entrando a la frase por la izquierda
    const efi = items["eficiente"], pod = items["poder"];
    const hueco = (+efi.getAttribute("x") + +efi.getAttribute("width") + +pod.getAttribute("x")) / 2;
    connectOverTo(notaDisp, document.getElementById("p-da-en-otro"), tope - 60, hueco);
    /* Acepción 1 y «enérgeia» → fichas de Aristóteles, en trazos ortogonales.
       Cerca de las palabras: eficacia y poder corren por el hueco sobre la
       acepción 1 y virtud y obrar por el hueco bajo ella (la palabra de más a
       la izquierda, más lejos del texto, así no se cruzan). Pasada la
       definición los cinco carriles se separan parejos; de arriba abajo:
       eficiente, poder, busto, obrar, virtud. Las fichas de arriba (eficiente,
       poder) se entran por abajo, el busto por arriba, virtud por la izquierda,
       y «obrar» baja entre virtud y el busto por un tronco común que se
       reparte entre prâxis, érgon y poíēsis. «enérgeia» sale por la derecha
       (junto a la línea a la nota de Young) y baja a su carril cruzando solo
       los de eficiente y poder. */
    {
      const caja = n => { const b = items[n];
        return { x: +b.getAttribute("x"), y: +b.getAttribute("y"),
                 r: +b.getAttribute("x") + +b.getAttribute("width"),
                 b: +b.getAttribute("y") + +b.getAttribute("height"), el: b }; };
      const el = id => document.getElementById(id);
      const pad = 4;
      const efi = caja("eficiente"), pod = caja("poder"), vir = caja("virtud");
      const erg = caja("ergon"), pra = caja("praxis"), poi = caja("poiesis");
      const bus = caja("img-aristoteles"), def = caja("definicion");
      const rE = worldRect(el("a-eficacia")), rP = worldRect(el("a-poder")),
            rV = worldRect(el("a-virtud")), rO = worldRect(el("a-obrar"));
      const y1 = rE.y - pad, y2 = rE.y + rE.h + pad; // bordes de los recuadros
      // carriles finales, parejos entre el de eficiente y el de virtud
      const yE = y1 - 16, yV = y2 + 16, s = (yV - yE) / 4;
      const yP = yE + s, yG = yE + 2 * s, yO = yE + 3 * s;
      const XF = def.r + 30; // donde se separan
      const cx = r => r.x + r.w / 2;
      // eficiente y poder: por abajo
      connectVia(el("a-eficacia"), null, [[cx(rE), y1], [cx(rE), yE],
        [efi.x + 40, yE], [efi.x + 40, efi.b]], efi.el);
      connectVia(el("a-poder"), null, [[cx(rP), y1], [cx(rP), y1 - 8], [XF, y1 - 8],
        [XF, yP], [pod.x + 40, yP], [pod.x + 40, pod.b]], pod.el);
      // virtud: por la izquierda, a la altura del título
      connectVia(el("a-virtud"), null, [[cx(rV), y2], [cx(rV), yV],
        [vir.x - 30, yV], [vir.x - 30, vir.y + 36], [vir.x, vir.y + 36]], vir.el);
      // obrar: baja entre virtud y el busto hasta el hueco sobre prâxis y se reparte
      const xTronco = (vir.r + bus.x) / 2;
      const yReparto = (Math.max(bus.b, vir.b) + pra.y) / 2;
      const xBifurca = (bus.r + erg.x) / 2; // entre el busto y érgon/poíēsis
      const tronco = [[cx(rO), y2], [cx(rO), y2 + 8], [XF, y2 + 8], [XF, yO],
        [xTronco, yO], [xTronco, yReparto]];
      connectVia(el("a-obrar"), null, [...tronco, [pra.x - 40, yReparto],
        [pra.x - 40, pra.y + 36], [pra.x, pra.y + 36]], pra.el);
      connectVia(el("a-obrar"), null, [...tronco, [xBifurca, yReparto],
        [xBifurca, erg.y + 36], [erg.x, erg.y + 36]], erg.el);
      connectVia(el("a-obrar"), null, [...tronco, [xBifurca, yReparto],
        [xBifurca, poi.y + 36], [poi.x, poi.y + 36]], poi.el);
      // «enérgeia» → busto: entra por arriba
      const g = worldRect(el("griego")), yMed = g.y + g.h / 2;
      connectVia(el("griego"), null, [[g.x + g.w + pad, yMed], [XF + 40, yMed],
        [XF + 40, yG], [bus.x + 60, yG], [bus.x + 60, bus.y]], bus.el);
    }
    redestacar();
  }

  conectar();
  // al cargar: zoom en el título y la definición (sirve en cualquier
  // proporción de pantalla, también 4:3)
  center(); // vista válida para medir
  const a = worldRect(palabra), d = worldRect(definicion);
  const x0 = Math.min(a.x, d.x), y0 = Math.min(a.y, d.y);
  const marco = { x: x0, y: y0,
    width: Math.max(a.x + a.w, d.x + d.w) - x0, height: Math.max(a.y + a.h, d.y + d.h) - y0 };
  vistaInicial = () => encuadrar(marco, 140, 20);
  inicio();
  return { items, conectar };
}

// el editor espera a que el diagrama esté montado
window.diagrama = montar();
