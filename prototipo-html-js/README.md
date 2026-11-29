# Prototipo HTML, CSS y JavaScript

Primera interfaz del proyecto, antes de pasar a Angular. No necesita servidor: basta abrir el `index.html` en el navegador.

| Versión | Archivo | Descripción |
|---|---|---|
| **v1** | [`index.html`](index.html) + [`style.css`](style.css) + [`app.js`](app.js) | Primera versión del prototipo navegable, con los archivos separados |
| **v2 validado** | [`v2-validado/index.html`](v2-validado/index.html) | Versión que el dueño revisó en la entrevista (preguntas 39 a 41). Tiene todas las pantallas de visitante, cliente y dueño, y es la base del diseño de la app en Angular |

- Con el selector **“Ver como”** de la parte superior se cambia entre cliente sin cuenta, cliente con cuenta y dueño.
- Los datos se guardan en `localStorage` del navegador: es solo una simulación. La app real usa Firebase.
- El WhatsApp real del local se reemplazó por `09XXXXXXXX`.

Cómo se pasó cada parte a Angular: [docs/evolucion-prototipo.md](../docs/evolucion-prototipo.md).
