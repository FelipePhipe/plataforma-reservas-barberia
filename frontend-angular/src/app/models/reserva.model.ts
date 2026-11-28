export type EstadoReserva = 'CONFIRMADA' | 'CANCELADA' | 'ATENDIDA';

export interface Reserva {
  id?: string;
  clienteUid: string;
  clienteNombre: string;
  clienteTelefono: string;
  servicioId: string;
  servicioNombre: string;
  barberoId: string;
  barberoNombre: string;
  fecha: string;       // "YYYY-MM-DD"
  inicioISO: string;   // Timestamp ISO para validar solapamientos exactos
  finISO: string;      // inicio + duracionMin + 10 min de limpieza
  precio: number;
  estado: EstadoReserva;
}