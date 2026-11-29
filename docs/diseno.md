# Documento de Diseño — F16 HOUSE BARBER (Fase I)

## 1. Contexto y Problemática del Negocio
**F16 HOUSE BARBER** es una barbería real ubicada en **Macas (Morona Santiago, Ecuador)**, atendida por su propietario y único barbero, **Jonathan**. A partir del levantamiento de información con el dueño, se identificaron los siguientes problemas operativos:
* **Agenda manual:** Los turnos se coordinaban por WhatsApp/Instagram y se anotaban en un cuaderno físico, generando baja trazabilidad.
* **Carga operativa:** El barbero destinaba hasta 1 hora diaria respondiendo mensajes para confirmar disponibilidad.
* **Demanda mixta:** Aproximadamente 4 de cada 10 clientes solicitan turno previo y 6 llegan sin cita, requiriendo claridad en las franjas libres y reglas de tolerancia.

## 2. Alcance, Roles y Requisitos Funcionales
La plataforma web centraliza el catálogo de servicios y la reserva de citas en línea bajo tres perfiles de acceso:

| Rol | Capacidades en la plataforma |
| :--- | :--- |
| **Visitante** | Consulta servicios activos, precios, duraciones, galería de cortes, ubicación y franjas disponibles. |
| **Cliente** | Crea su cuenta, reserva turnos en horarios libres, consulta su historial y cancela citas confirmadas con al menos **1 hora de anticipación**. |
| **Administrador (Dueño)** | Visualiza la agenda diaria (cliente, hora, servicio), marca citas como **ATENDIDA** tras finalizar, cancela turnos, gestiona el catálogo (crear, editar, ocultar sin borrar historial), edita horarios de atención, registra bloqueos operativos y consulta resumen de caja. |

## 3. Reglas de Negocio Implementadas
1. **No solapamiento por recurso:** Jonathan no puede tener dos citas activas que se crucen (`nuevoInicio < finExistente && nuevoFin > inicioExistente`).
2. **Margen de desinfección:** Cada reserva añade automáticamente **10 minutos** de limpieza al finalizar el servicio antes de habilitar el siguiente turno.
3. **Horario laboral validado:** Lunes a sábado de `09:00` a `21:00` y domingos de `09:00` a `17:00`, respetando bloqueos puntuales (almuerzo, feriados o ausencias).
4. **Política de cancelación y tolerancia:** El cliente puede cancelar hasta **1 hora antes** del inicio; existe una tolerancia de espera de **10 minutos** en el local.
5. **Integridad histórica:** Ningún servicio ni reserva se elimina físicamente; los servicios se ocultan (`activo: false`) y las reservas cambian a `CANCELADA` o `ATENDIDA`.

## 4. Arquitectura y Mapa de Navegación
```text
/servicios (Pública) ──► Catálogo, precios, galería e información del local
/reservar  (Pública / Cliente) ──► Selección de servicio, fecha y franja libre
/acceso    (Pública) ──► Inicio de sesión y registro de clientes
/mis-turnos (authGuard) ──► Próximas citas, historial y cancelación
/admin/agenda    (adminGuard) ──► Turnos del día y control de atención
/admin/servicios (adminGuard) ──► Gestión CRUD y visibilidad del catálogo
/admin/horario   (adminGuard) ──► Edición de franjas semanales
/admin/bloqueos  (adminGuard) ──► Bloqueo de horas o días completos
/admin/caja      (adminGuard) ──► Resumen de ingresos por citas atendidas
```

## 5. Modelo de Datos en Cloud Firestore
* **`usuarios/{uid}`**: `uid`, `nombre`, `telefono`, `email`, `rol` (`"cliente" | "admin"`), `creadoEn`.
* **`servicios/{id}`**: `nombre`, `categoria` (`"Cortes" | "Barba y cejas" | "Facial" | "Color"`), `descripcion`, `duracionMin`, `precio`, `activo`.
* **`barberos/{id}`**: `nombre`, `rol`, `activo`, `serviciosIds[]`, `franjas[]` (`dia`, `inicio`, `fin`).
* **`reservas/{id}`**: `clienteId`, `clienteNombre`, `clienteTelefono`, `servicioId`, `servicioNombre`, `barberoId`, `barberoNombre`, `fecha`, `inicio` (Timestamp), `fin` (Timestamp), `precio`, `estado` (`"CONFIRMADA" | "CANCELADA" | "ATENDIDA"`).
* **`ocupaciones/{id}`**: Colección pública desacoplada de datos personales (`barberoId`, `inicio`, `fin`) sincronizada atómicamente mediante `writeBatch` con `reservas/{id}` para calcular disponibilidad sin exponer información privada de clientes.
* **`bloqueos/{id}`**: `barberoId`, `inicio` (Timestamp), `fin` (Timestamp), `motivo`.