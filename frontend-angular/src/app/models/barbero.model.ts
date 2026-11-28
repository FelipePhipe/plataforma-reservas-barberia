export interface FranjaAtencion {
  dia: number;    // 0 = Domingo, 1 = Lunes ... 6 = Sábado
  inicio: string; // Formato "09:00"
  fin: string;    // Formato "21:00"
}

export interface Barbero {
  id?: string;
  nombre: string;
  rol: string;
  activo: boolean;
  serviciosIds: string[];
  franjas: FranjaAtencion[];
}