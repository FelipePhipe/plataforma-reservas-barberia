export type RolUsuario = 'cliente' | 'admin';

export interface Usuario {
  uid: string;
  nombre: string;
  telefono: string;
  email: string;
  rol: RolUsuario;
}