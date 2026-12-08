/* Contenido del diagrama. Los textos vienen de contenido.md;
   aquí solo se decide dónde va cada bloque. (0,0) es el centro del lienzo. */

async function montar() {
  let md;
  try {
    md = await (await fetch("contenido.md", { cache: "no-store" })).text();
  } catch (e) {
    makeHTMLBlock(`<div class="nota">No se pudo leer <b>contenido.md</b>.
      Abre la página con un servidor local (ver README).</div>`, -250, -60, 500);
    center();
    return;
  }
  const { titulo, bloques } = parseContenido(md);

  /* ---------- Palabra central ---------- */
  makeDisplayWord(titulo, 0, 0);

  /* ---------- Definición de la RAE ---------- */
  const definicion = makeHTMLBlock(`<div class="def">${bloques["definicion"]}</div>`, -470, 120, 940);

  /* ---------- Nota: ¿quién usó «energía» primero? ---------- */
  const notaYoung = makeHTMLBlock(`<div class="nota">${bloques["young-bernoulli"]}</div>`, 620, 20, 440);

  /* ---------- Cita de Faure: a la izquierda de la palabra central ---------- */
  const notaFaure = makeHTMLBlock(`<div class="nota">${bloques["faure"]}</div>`, -840, 0, 440);

  /* ---------- Cita de Giannini sobre la disponibilidad: sobre la de Faure ---------- */
  const notaDisp = makeHTMLBlock(`<div class="nota">${bloques["disponibilidad"]}</div>`, -840, 0, 440);

  /* ---------- Soto, fragmento 48: sobre la de disponibilidad ---------- */
  const notaSoto = makeHTMLBlock(`<div class="nota">${bloques["soto"]}</div>`, -840, 0, 440);

  /* ---------- Etimología de «trabajo» (Corominas): bajo la definición ---------- */
  const imgTrabajo = makeHTMLBlock(`<div class="nota"><img src="trabajo-etimologia.png"
    alt="Corominas, entrada TRABAJAR"></div>`, -350, 0, 700);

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
  const burbujas = origenes.map(([n]) =>
    makeHTMLBlock(`<div class="nota">${bloques[n]}</div>`, 620, 0, 440));

  // los conectores se dibujan cuando las fuentes ya cargaron (para medir bien)
  await document.fonts.ready;
  await imgTrabajo.querySelector("img").decode().catch(() => {});
  center(); // vista válida antes de medir
  world.querySelectorAll("foreignObject").forEach(fitHeight);

  // centrar verticalmente la cita de Faure respecto de la palabra,
  // pero sin bajar hasta la definición (que empieza en y = 120)
  const hFaure = +notaFaure.getAttribute("height");
  const yFaure = Math.min(-hFaure / 2, 120 - 40 - hFaure);
  notaFaure.setAttribute("y", yFaure);
  // la de disponibilidad va justo encima
  notaDisp.setAttribute("y", yFaure - 40 - notaDisp.getAttribute("height"));
  // y la de Soto encima de esa
  notaSoto.setAttribute("y", +notaDisp.getAttribute("y") - 40 - notaSoto.getAttribute("height"));

  // apilar las burbujas debajo de la nota de Young
  let y = +notaYoung.getAttribute("y") + +notaYoung.getAttribute("height") + 40;
  for (const b of burbujas) {
    b.setAttribute("y", y);
    y += +b.getAttribute("height") + 40;
  }

  // la imagen va debajo de la definición, con espacio para el carril de «Capacidad»
  const bajoDef = +definicion.getAttribute("y") + +definicion.getAttribute("height");
  imgTrabajo.setAttribute("y", bajoDef + 80);

  connect(document.getElementById("griego"), notaYoung);
  connectBelow(document.getElementById("a-trabajo"), imgTrabajo);
  // «Capacidad» → disponibilidad: pasa por debajo de la definición
  const bajoDefinicion = +definicion.getAttribute("y") + +definicion.getAttribute("height") + 20;
  connectLeft(document.getElementById("a-capacidad"), notaDisp, bajoDefinicion);
  // la palabra más a la izquierda usa el carril más alto, así las líneas no se cruzan;
  // las burbujas de una misma palabra comparten carril
  const anclas = [...new Set(origenes.map(([, a]) => a))];
  origenes.forEach(([, ancla], i) =>
    connectAbove(document.getElementById(ancla), burbujas[i], 5 * (anclas.length - anclas.indexOf(ancla))));
  center();
}

montar();
