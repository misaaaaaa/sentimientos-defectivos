# sentimientos-defectivos
entrega curso rosemary bruna

## Cómo verlo

Los textos están en `contenido.md` y la página los lee al abrirse, así que hay que servirla con un servidor local (abrir `index.html` con doble clic no funciona):

```bash
python3 -m http.server 8080
```

y abrir <http://localhost:8080>.

- `contenido.md`: textos del diagrama (editar aquí).
- `js/contenido.js`: dónde va cada bloque y qué se conecta con qué.
- `img/`: imágenes del diagrama.
- `fuentes/`: documentos de origen (PDF).
- Navegación: arrastrar para mover, rueda para zoom, tecla `0` para encuadrar todo.

## Editor de disposición

```bash
python3 editor.py
```

Abre <http://127.0.0.1:8766/editor.html>, donde se arrastran los bloques del diagrama para distribuirlos. **Guardar** (⌘S) escribe las posiciones en un comentario `<!-- posiciones: {...} -->` al final de `contenido.md`; la página normal (`index.html`) las usa al abrirse. Los bloques que no aparecen en ese comentario (por ejemplo, uno nuevo) quedan en su lugar automático. **Disposición automática** borra el comentario.
