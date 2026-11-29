
export const CATEGORIAS_SERVICIO = ['Cortes', 'Barba y cejas', 'Facial', 'Color'] as const;
export type CategoriaServicio = (typeof CATEGORIAS_SERVICIO)[number];


export interface Servicio {
  id?: string;
  nombre: string;
  categoria: CategoriaServicio;
  descripcion: string;
  duracionMin: number;        
  precio: number;             
  precioDesde?: boolean;      
  cuentaFidelidad?: boolean;  
  activo: boolean;            
}