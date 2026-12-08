/* Editor de disposición: mover los bloques del diagrama y guardar las
   posiciones en contenido.md (a través de editor.py). */
(async () => {
  const d = await window.diagrama;
  if (!d) return;
  const { items, conectar } = d;

  const $ = id => document.getElementById(id);
  const estado = $("estado"), etiqueta = $("etiqueta");
  const GRILLA = 24; // la misma cuadrícula de puntos del fondo
  const nombreDe = new Map(Object.entries(items).map(([n, fo]) => [fo, n]));

  const posicion = fo => [+fo.getAttribute("x"), +fo.getAttribute("y")];
  const instantanea = () =>
    Object.fromEntries(Object.entries(items).map(([n, fo]) => [n, posicion(fo)]));
  let guardado = JSON.stringify(instantanea());
  const historial = []; // para deshacer: instantáneas anteriores

  function aplicar(pos) {
    for (const [n, [x, y]] of Object.entries(pos)) {
      items[n].setAttribute("x", x);
      items[n].setAttribute("y", y);
    }
    conectar();
    actualizar();
  }

  function actualizar(texto, error = false) {
    const sucio = JSON.stringify(instantanea()) !== guardado;
    $("guardar").disabled = !sucio;
    $("deshacer").disabled = !historial.length;
    estado.textContent = texto ?? (sucio ? "cambios sin guardar" : "");
    estado.classList.toggle("error", error);
  }

  /* ---------- Arrastrar bloques ---------- */
  let mov = null, pendiente = false;
  const aMundo = e => ({ x: (e.clientX - view.x) / view.k, y: (e.clientY - view.y) / view.k });

  world.addEventListener("pointerdown", e => {
    const fo = e.target.closest("foreignObject");
    if (!fo || !nombreDe.has(fo) || e.button !== 0) return;
    e.stopPropagation(); // que el lienzo no se desplace
    e.preventDefault();
    const p = aMundo(e), [x, y] = posicion(fo);
    mov = { fo, dx: p.x - x, dy: p.y - y, antes: instantanea(), movido: false };
    world.appendChild(fo); // al frente
    fo.classList.add("moviendo");
  });

  addEventListener("pointermove", e => {
    if (mov) {
      const p = aMundo(e);
      let x = p.x - mov.dx, y = p.y - mov.dy;
      if ($("iman").checked && !e.altKey) {
        x = Math.round(x / GRILLA) * GRILLA;
        y = Math.round(y / GRILLA) * GRILLA;
      }
      mov.fo.setAttribute("x", Math.round(x));
      mov.fo.setAttribute("y", Math.round(y));
      mov.movido = true;
      if (!pendiente) { // redibujar conectores a lo más una vez por cuadro
        pendiente = true;
        requestAnimationFrame(() => { pendiente = false; conectar(); });
      }
    }
    // etiqueta con el nombre del bloque bajo el cursor
    const fo = mov?.fo || e.target.closest?.("foreignObject");
    if (fo && nombreDe.has(fo)) {
      const [x, y] = posicion(fo);
      etiqueta.textContent = `${nombreDe.get(fo)}  ${x}, ${y}`;
      etiqueta.style.left = e.clientX + 14 + "px";
      etiqueta.style.top = e.clientY + 14 + "px";
      etiqueta.style.display = "block";
    } else etiqueta.style.display = "none";
  });

  addEventListener("pointerup", () => {
    if (!mov) return;
    mov.fo.classList.remove("moviendo");
    if (mov.movido) { historial.push(mov.antes); conectar(); actualizar(); }
    mov = null;
  });

  /* ---------- Guardar, deshacer, disposición automática ---------- */
  async function enviar(pos) {
    const r = await fetch("api/posiciones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pos),
    });
    const datos = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(datos.error || r.status);
  }

  async function guardar() {
    const pos = instantanea();
    try {
      await enviar(pos);
      guardado = JSON.stringify(pos);
      actualizar("guardado en contenido.md");
      setTimeout(() => actualizar(), 2000);
    } catch (err) {
      actualizar("no se pudo guardar: " + err.message + " (¿está corriendo editor.py?)", true);
    }
  }

  function deshacer() {
    if (historial.length) aplicar(historial.pop());
  }

  async function automatica() {
    if (!confirm("Esto borra las posiciones guardadas y vuelve a la disposición automática. ¿Seguir?")) return;
    try {
      await enviar({});
      guardado = null;
      location.reload();
    } catch (err) {
      actualizar("no se pudo: " + err.message, true);
    }
  }

  $("guardar").onclick = guardar;
  $("deshacer").onclick = deshacer;
  $("automatica").onclick = automatica;
  addEventListener("keydown", e => {
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.key === "s") { e.preventDefault(); guardar(); }
    if (e.key === "z") { e.preventDefault(); deshacer(); }
  });
  addEventListener("beforeunload", e => {
    if (guardado !== null && JSON.stringify(instantanea()) !== guardado) e.preventDefault();
  });

  actualizar();
})();
