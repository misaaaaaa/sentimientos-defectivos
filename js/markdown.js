/* Lector mínimo de markdown para contenido.md.
   Devuelve { titulo, bloques: { nombre: html } } */

function mdInline(t) {
  return t
    // [texto](#ancla) → texto marcado con un id (origen de conectores)
    .replace(/\[([^\]]+)\]\(#([\w-]+)\)/g, '<span id="$2" class="ancla">$1</span>')
    .replace(/\*\*\*(.+?)\*\*\*/g, "<b><i>$1</i></b>")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/\*(.+?)\*/g, "<i>$1</i>");
}

function mdBlock(lines) {
  let html = "";
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (line.startsWith("### ")) {
      html += `<p class="titulo">${mdInline(line.slice(4))}</p>`;
      i++;
    } else if (/^\d+\.\s/.test(line)) {
      html += "<ol>";
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        const partes = [lines[i].replace(/^\d+\.\s+/, "")];
        i++;
        // líneas con sangría = líneas aparte dentro del mismo ítem
        while (i < lines.length && /^\s+\S/.test(lines[i])) partes.push(lines[i++].trim());
        html += "<li>" + partes.map((p, n) =>
          n === 0 ? mdInline(p) : `<span class="linea">${mdInline(p)}</span>`).join("") + "</li>";
      }
      html += "</ol>";
    } else if (line.startsWith(">")) {
      let texto = [], cita = "";
      while (i < lines.length && lines[i].startsWith(">")) {
        const l = lines[i++].replace(/^>\s?/, "");
        if (/^[—–-]\s/.test(l)) cita = l.replace(/^[—–-]\s/, "");
        else texto.push(l);
      }
      // una línea ">" vacía separa párrafos dentro de la cita
      const pars = texto.join("\n").split(/\n\s*\n/).map(p => mdInline(p.replace(/\n/g, " ")));
      const cuerpo = pars.length > 1 ? pars.map(p => `<p>${p}</p>`).join("") : pars[0];
      html += `<blockquote>${cuerpo}` +
              (cita ? `<cite>${mdInline(cita)}</cite>` : "") + "</blockquote>";
    } else {
      const par = [];
      while (i < lines.length && lines[i].trim() && !/^(###\s|\d+\.\s|>)/.test(lines[i])) par.push(lines[i++]);
      html += `<p>${mdInline(par.join(" "))}</p>`;
    }
  }
  return html;
}

function parseContenido(md) {
  md = md.replace(/<!--[\s\S]*?-->/g, ""); // fuera comentarios
  const out = { titulo: "", bloques: {} };
  let actual = null, buffer = [];
  const cerrar = () => { if (actual) out.bloques[actual] = mdBlock(buffer); buffer = []; };
  for (const line of md.split("\n")) {
    if (line.startsWith("# ")) out.titulo = line.slice(2).trim();
    else if (line.startsWith("## ")) { cerrar(); actual = line.slice(3).trim(); }
    else if (actual) buffer.push(line);
  }
  cerrar();
  return out;
}
