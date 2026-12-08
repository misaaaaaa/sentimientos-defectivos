#!/usr/bin/env python3
"""Servidor local para editor.html: sirve el diagrama y guarda las posiciones.

    python3 editor.py          -> abre http://127.0.0.1:8766/editor.html

Solo toca una línea de contenido.md: el comentario
<!-- posiciones: {"nombre":[x,y], ...} -->, que se reemplaza (o se agrega al
final si no existe). El resto del archivo queda igual.
"""
import json
import re
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

BASE = Path(__file__).resolve().parent
PUERTO = 8766
CONTENIDO = BASE / "contenido.md"
COMENTARIO = re.compile(r"^<!--\s*posiciones:[\s\S]*?-->[ \t]*\n?", re.M)
NOMBRE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def escribir_posiciones(md, pos):
    """Reemplaza (o agrega, o con pos vacío borra) el comentario de posiciones."""
    md = COMENTARIO.sub("", md).rstrip("\n") + "\n"
    if pos:
        md += "\n<!-- posiciones: " + json.dumps(pos, ensure_ascii=False, separators=(",", ":")) + " -->\n"
    return md


def validar(datos):
    if not isinstance(datos, dict):
        raise ValueError("se esperaba un objeto {nombre: [x, y]}")
    pos = {}
    for nombre, xy in datos.items():
        if not NOMBRE.match(nombre):
            raise ValueError(f"nombre inválido: {nombre}")
        if not (isinstance(xy, list) and len(xy) == 2 and all(isinstance(v, (int, float)) for v in xy)):
            raise ValueError(f"posición inválida para {nombre}")
        pos[nombre] = [round(xy[0]), round(xy[1])]
    return pos


class Manejador(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(BASE), **k)

    def log_message(self, formato, *args):
        pass  # solo se imprime lo que se guarda

    def copyfile(self, origen, destino):
        try:
            super().copyfile(origen, destino)
        except OSError:
            pass  # el navegador cortó la descarga; la volverá a pedir

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def responder(self, codigo, datos):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_POST(self):
        if urlparse(self.path).path != "/api/posiciones":
            return self.responder(404, {"error": "no existe"})
        largo = int(self.headers.get("Content-Length", 0))
        try:
            pos = validar(json.loads(self.rfile.read(largo).decode("utf-8")))
        except (ValueError, json.JSONDecodeError) as e:
            return self.responder(400, {"error": str(e)})
        md = escribir_posiciones(CONTENIDO.read_text(encoding="utf-8"), pos)
        CONTENIDO.write_text(md, encoding="utf-8")
        print(f"posiciones guardadas: {len(pos)} bloques" if pos else "posiciones borradas (disposición automática)")
        return self.responder(200, {"ok": True, "bloques": len(pos)})


if __name__ == "__main__":
    servidor = ThreadingHTTPServer(("127.0.0.1", PUERTO), Manejador)
    url = f"http://127.0.0.1:{PUERTO}/editor.html"
    print(f"editor en {url}  (ctrl+c para salir)")
    if "--sin-navegador" not in sys.argv:
        webbrowser.open(url)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
