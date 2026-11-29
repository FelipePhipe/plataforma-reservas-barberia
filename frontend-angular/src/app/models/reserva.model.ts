export type EstadoReserva = 'CONFIRMADA' | 'CANCELADA' | 'ATENDIDA';


export interface Reserva {
  id?: string;
  clienteId: string;          
  clienteNombre: string;
  clienteTelefono: string;
  servicioId: string;
  servicioNombre: string;     
  duracionMin: number;
  precio: number;
  barberoId: string;
  barberoNombre: string;
  inicio: Date;
  fin: Date;                  
  estado: EstadoReserva;
  creadoEn?: Date;
  actualizadoEn?: Date;
}