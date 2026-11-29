# Plataforma Web de Reservas — F16 HOUSE BARBER

Aplicación web responsiva para la gestión de citas y servicios de la barbería **F16 HOUSE BARBER** (Macas, Morona Santiago, Ecuador), desarrollada como proyecto integrador de **Programación y Plataformas Web** (Fase I) en la **Universidad Politécnica Salesiana (UPS)**.

## Integrantes
* **Luis Felipe Parra Granda** (`FelipePhipe`)
* **Carlos Andrés Cajas** (`andres-cajas-14`)

## Despliegue en Producción
* **URL publicada en Vercel:** `https://frontend-angular-tau-one.vercel.app`

## Stack Tecnológico y Versiones
* **Frontend:** Angular `^22.2.0` (`@angular/core`, `@angular/router`, `@angular/forms`) con arquitectura *standalone* y Signals.
* **Lenguaje y Estilos:** TypeScript `~6.0.2`, HTML5 semántico y CSS3 adaptable (*mobile-first*).
* **Backend como Servicio (BaaS):** Firebase `^13.4.0` (Authentication con correo/contraseña y Cloud Firestore).
* **Pruebas Unitarias:** Vitest `^5.0.0` (pruebas de lógica pura de disponibilidad y no solapamiento).
* **Entorno de Ejecución:** Node.js 22 LTS / `npm@11.20.0`, Angular CLI `^22.2.7`.
* **Despliegue:** Vercel (SPA con reescritura de rutas en `vercel.json`).

## Estructura del Repositorio
```text
plataforma-reservas-barberia/
├── docs/
│   ├── diseno.md                  # Definición de solución, roles, reglas de negocio y modelo de datos
│   ├── evolucion-prototipo.md     # Trazabilidad de la evolución HTML/CSS/JS hacia Angular
│   └── usabilidad.md              # Evidencias de pruebas de usabilidad y mejoras aplicadas
├── prototipo-html-js/
│   ├── index.html                 # Prototipo inicial v1 (HTML semántico)
│   ├── styles.css                 # Hojas de estilo v1
│   ├── app.js                     # Lógica de simulación v1
│   └── v2-validado/index.html     # Prototipo v2 validado con el propietario
├── frontend-angular/
│   ├── public/img/                # Recursos visuales y galería de cortes
│   ├── scripts/set-env.mjs        # Generador de environment.ts en despliegue
│   ├── src/app/
│   │   ├── guards/                # authGuard y adminGuard (esperan hidratación de sesión)
│   │   ├── models/                # Interfaces de dominio (Usuario, Servicio, Barbero, Reserva, Ocupacion, Bloqueo)
│   │   ├── pages/                 # Vistas públicas, cliente y panel administrativo
│   │   ├── services/              # Servicios desacoplados para Firebase Auth y Firestore
│   │   └── utils/                 # Cálculo de disponibilidad y pruebas unitarias (.spec.ts)
│   ├── src/environments/
│   │   └── environment.example.ts # Plantilla pública de variables de entorno
│   └── vercel.json                # Configuración de rutas SPA para recarga directa
├── firestore.rules                # Reglas de seguridad de Firestore por rol y propiedad
└── README.md
```

## Instalación y Ejecución Local

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/FelipePhipe/plataforma-reservas-barberia.git](https://github.com/FelipePhipe/plataforma-reservas-barberia.git)
   cd plataforma-reservas-barberia/frontend-angular
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno de Firebase:**
   Copia la plantilla y completa tus credenciales de proyecto Firebase (el archivo `environment.ts` está excluido en `.gitignore`):
   ```bash
   cp src/environments/environment.example.ts src/environments/environment.ts
   ```

4. **Ejecutar en desarrollo:**
   ```bash
   npm start
   ```
   La aplicación quedará disponible en `http://localhost:4200`.

5. **Ejecutar pruebas unitarias:**
   ```bash
   npm test
   ```

## Configuración de Firebase y Asignación de Rol Administrador
1. En **Firebase Console**, habilitar **Authentication > Correo electrónico/contraseña** y crear la base de datos **Cloud Firestore**.
2. Publicar el contenido del archivo `firestore.rules` en **Firestore Database > Reglas**.
3. **Asignación controlada de administrador:** Por seguridad, todo registro público desde `/acceso` crea un documento en `usuarios/{uid}` con `rol: "cliente"`, y las reglas de Firestore impiden que un usuario modifique su propio rol. Para habilitar la cuenta del dueño:
   * Registrar la cuenta desde la aplicación.
   * Abrir **Firebase Console > Firestore Database > colección `usuarios`** y editar manualmente el campo `rol` de `"cliente"` a `"admin"`.
   * Al iniciar sesión como administrador, en `/admin/servicios` se puede inicializar el catálogo base de **F16 HOUSE BARBER**.

## Reglas de Negocio Implementadas
* **Sin solapamiento:** Un barbero no puede tener dos citas activas superpuestas.
* **Margen de limpieza:** Se reservan 10 minutos automáticos posteriores a cada servicio para desinfección de herramientas.
* **Cancelación controlada:** Los clientes pueden cancelar únicamente sus propios turnos confirmados con al menos **1 hora de anticipación**; el horario vuelve a quedar disponible de inmediato.
* **Trazabilidad:** Las citas y servicios no se eliminan físicamente; cambian de estado (`CONFIRMADA`, `CANCELADA`, `ATENDIDA` o `activo: false`).

## Aportes por Integrante
* **Luis Felipe Parra Granda:** Levantamiento de requisitos y entrevista con el dueño de F16 HOUSE BARBER; estructuración inicial del repositorio y prototipo v1; configuración base del proyecto Angular y Firebase; implementación de `AuthService`, `ServicioService`, modelos iniciales, vista de catálogo y gestión administrativa de servicios; despliegue en Vercel y documentación de diseño y usabilidad.
* **Carlos Andrés Cajas:** Evolución de prototipo v2; arquitectura de seguridad (`firestore.rules`, `authGuard`, `adminGuard` con espera de sesión); separación de colecciones `reservas` y `ocupaciones` mediante transacciones atómicas (`writeBatch`); motor puro de disponibilidad (`disponibilidad.util.ts`) con pruebas unitarias; vistas de reserva (`/reservar`), historial de cliente (`/mis-turnos`) y módulos administrativos de agenda, horarios, bloqueos y caja.

## Limitaciones Conocidas y Alcance Fase II
* **Alcance Fase I:** La aplicación opera directamente desde Angular contra Firebase (sin servidor backend intermedio) y contempla pagos presenciales en el local (efectivo o transferencia).
* **Proyección Fase II:** Migración de interfaz móvil con Ionic Framework, implementación de API REST en Spring Boot y ampliación a múltiples barberos o notificaciones automáticas.

## Declaración de Uso de Inteligencia Artificial
Durante el desarrollo de esta Fase I se utilizaron herramientas de inteligencia artificial generativa (Gemini / asistentes de código) como apoyo para:
* Estructuración de componentes Angular *standalone*, tipado en TypeScript y redacción de pruebas unitarias de disponibilidad.
* Revisión de reglas de seguridad de Cloud Firestore (`firestore.rules`) para garantizar aislamiento de datos entre clientes y administrador.
* Organización y redacción técnica de la documentación del proyecto.

Todo el código generado fue revisado, adaptado a las reglas reales del negocio **F16 HOUSE BARBER** y probado funcionalmente por ambos integrantes del equipo.