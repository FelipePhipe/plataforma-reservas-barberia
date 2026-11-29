# Revisión de Usabilidad y Mejoras Aplicadas — Fase I

## 1. Metodología de Evaluación
Se realizaron dos rondas de evaluación centradas en el usuario final y en el propietario de **F16 HOUSE BARBER** (Jonathan):
1. **Validación con prototipo navegable (`prototipo-html-js/v2-validado/`):** Revisión de pantallas de cliente y dueño mediante encuesta estructurada y comentarios por vista.
2. **Prueba funcional sobre la aplicación Angular:** Simulación de flujo completo desde dispositivo móvil y escritorio (consulta de catálogo, registro, reserva con verificación de choque de horario, cancelación y gestión en panel de administrador).

## 2. Hallazgos y Dificultades Detectadas

| Hallazgo / Dificultad | Impacto en el usuario | Solución aplicada en Angular |
| :--- | :--- | :--- |
| **Portada recargada en la primera versión** | El dueño solicitó un inicio más minimalista, con identidad visual oscura/dorada y menos bloques de texto. | Se rediseñó `/servicios` con banner principal limpio, logotipo de F16 House Barber, galería de cortes reales y acceso directo a precios y reservas. |
| **Visibilidad de cliente y hora en agenda** | Al revisar los turnos del día desde el celular, el dueño necesitaba identificar primero la hora y el nombre del cliente. | En `/admin/agenda` se priorizó la hora y el nombre del cliente en encabezados destacados dentro de tarjetas apilables en móvil. |
| **Privacidad del campo cédula** | En el prototipo inicial se solicitaba cédula en el registro, generando fricción innecesaria. | Se eliminó la cédula del formulario de registro (`/acceso`), solicitando únicamente nombre, celular (10 dígitos), correo y contraseña. |
| **Accesibilidad de formularios y teclado** | En validaciones genéricas costaba identificar qué campo tenía error al navegar con teclado. | Se implementaron mensajes de error específicos por campo vinculados con `aria-invalid` y `aria-describedby`, manteniendo contraste alto y foco visible (`:focus-visible`). |
| **Protección ante cambios de horario con citas activas** | Editar una franja o bloquear una hora podía dejar fuera reservas ya confirmadas. | Tanto `/admin/horario` como `/admin/bloqueos` validan reservas `CONFIRMADA` futuras y rechazan el cambio indicando los turnos que deben gestionarse primero. |