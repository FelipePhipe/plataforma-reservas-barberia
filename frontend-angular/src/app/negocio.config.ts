import { environment } from '../environments/environment';

export const NEGOCIO = {
  nombre: 'F16 HOUSE BARBER',
  direccion: 'Al lado de la choza de Alex, Macas (Morona Santiago)',
  mapa: 'https://www.google.com/maps/place/F16+HOUSE+BARBER,+140101,+Macas/@-2.3099813,-78.121471,17z',
  instagram: 'https://www.instagram.com/j7nnt._ix7',
  // El número real se configura como variable de entorno (NEGOCIO_WHATSAPP), no en el código público
  whatsapp: environment.whatsapp ? `https://wa.me/${environment.whatsapp}` : '',
};

export const GALERIA: { archivo: string; descripcion: string }[] = [
  { archivo: 'img/cortes/corte-degradado-nino.jpg', descripcion: 'Corte de niño con degradado bajo, vista lateral' },
  { archivo: 'img/cortes/corte-texturizado.jpg', descripcion: 'Corte texturizado con degradado medio, vista lateral' },
  { archivo: 'img/cortes/corte-texturizado-lateral.jpg', descripcion: 'Corte texturizado con degradado medio, vista lateral derecha' },
  { archivo: 'img/cortes/corte-textura-perfil.jpg', descripcion: 'Corte texturizado con degradado medio, vista de perfil' },
];