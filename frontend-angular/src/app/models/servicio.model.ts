export interface Servicio {
  id?: string;
  nombre: string;
  categoria: 'Cortes' | 'Barba' | 'Extras';
  descripcion: string;
  duracionMin: number; // Ej: 30, 45, 60
  precio: number;      // Ej: 5, 7, 3, 1
  activo: boolean;     // Permite ocultar sin borrar historial (Regla de negocio)
}