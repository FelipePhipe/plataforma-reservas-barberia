# Evolución del prototipo HTML/CSS/JS a Angular

## 1. Las dos versiones del prototipo

| Versión | Carpeta | Qué es |
|---|---|---|
| **v1** | [`prototipo-html-js/`](../prototipo-html-js/) | Primera versión del prototipo navegable, separada en `index.html`, `style.css` y `app.js`, con la encuesta para recoger la opinión del dueño |
| **v2 validado** | [`prototipo-html-js/v2-validado/`](../prototipo-html-js/v2-validado/) | Prototipo navegable de **todas las pantallas** (visitante, cliente y dueño) que Jonathan revisó en la entrevista. Fue la base del diseño negro y dorado de la app |

Para verlos basta abrir el `index.html` en el navegador; no necesitan servidor. El número de WhatsApp real del v2 se reemplazó por `09XXXXXXXX` antes de subirlo.

## 2. Fundamentos que evidencia el prototipo

| Fundamento | Cómo se ve en el prototipo |
|---|---|
| **HTML semántico** | `header`, `nav`, `main`, `section`, `footer`, `form`, `dialog`; `label` en cada campo; títulos en orden |
| **CSS adaptable** | Variables de color (`--bg`, `--gold`, `--silver`…), `grid` y `flex`, `@media (max-width: 600px)` para celular, foco visible |
| **Interacción con JavaScript** | Navegación por `location.hash` (`router()`), validación de formularios (`validar()`), cálculo de horas libres con limpieza de 10 minutos (`horarios()`), reservas guardadas en `localStorage`, mensajes (`toast()`) |

## 3. De dónde viene cada parte de la app

| En el prototipo (JavaScript) | En Angular | Qué mejoró |
|---|---|---|
| Un solo archivo con todas las vistas en la variable `V` | Un **componente por pantalla** en `src/app/pages/` | Cada pantalla tiene su `.ts`, su plantilla y su `.css`; se entiende y se prueba por separado |
| `router()` leía `location.hash` | **Angular Router** en `app.routes.ts` | URLs reales (`/reservar`), recarga directa y guards |
| `if (S.rol !== 'admin')` dentro de `router()` | **`authGuard` y `adminGuard`** | La navegación se protege antes de entrar a la pantalla |
| Roles simulados con el selector “Ver como…” | **Firebase Authentication** + campo `rol` en `usuarios` | Sesión real; el rol se asigna de forma controlada |
| `localStorage` (`guardar()`, `semilla()`) | **Cloud Firestore** a través de servicios (`ReservasService`, `ServicioService`…) | Los datos se comparten entre dispositivos y no se pierden |
| Ningún control de permisos real | **`firestore.rules`** | El servidor rechaza leer reservas ajenas o cambiar roles |
| `horarios()` calculaba horas libres | `horariosDelDia()` y `validarReserva()` en `utils/disponibilidad.util.ts` | Funciones puras con **pruebas unitarias** |
| `validar()` mostraba un mensaje general | Mensajes **por campo** con `aria-invalid` y `aria-describedby` | Más claro y accesible |
| `pintarAgenda()` volvía a dibujar al cambiar datos | `collectionData` (Observable) + **signals** | La agenda y mis turnos se actualizan solos, en tiempo real |
| Variables CSS del prototipo | Las **mismas variables** en `src/styles.css` | Mismo aspecto que el dueño aprobó |

## 4. Lo que cambió respecto del prototipo y por qué

| Cambio | Motivo |
|---|---|
| El registro **no pide cédula** (el prototipo la validaba) | Decisión del equipo: es un dato sensible que la app no necesita (ver [diseno.md](diseno.md)) |
| Logo sin el texto “HOUSE BARBE” | El logo original tenía la palabra mal escrita; “HOUSE BARBER” se escribe en la página |
| **Productos** y **Datos del local** no se pasaron a Angular | Mejoras opcionales fuera del alcance obligatorio de la Fase I |
| “Horario y equipo” quedó como **Horario** | El negocio tiene un solo barbero; el modelo ya admite más |
| El cuadro de **opiniones** del prototipo no se pasó | Sirvió solo para recoger comentarios del dueño durante la revisión |
