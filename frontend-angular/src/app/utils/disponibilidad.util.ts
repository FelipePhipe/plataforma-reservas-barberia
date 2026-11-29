

export const LIMPIEZA_MIN = 10;        
export const DIAS_MIN_ANTICIPACION = 1; 
export const DIAS_MAX_ADELANTE = 14;     
export const CANCELAR_HASTA_MIN = 60;    
export const PASO_HORARIOS_MIN = 15;     

const DESFASE_GYE_MIN = -5 * 60;         

export interface Franja { dia: number; inicio: string; fin: string; } // dia: 0=domingo … 6=sábado
export interface Intervalo { inicio: Date; fin: Date; }


const aMinutos = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const dosDigitos = (n: number) => String(n).padStart(2, '0');


function partesGye(fecha: Date) {
  const g = new Date(fecha.getTime() + DESFASE_GYE_MIN * 60_000);
  return {
    anio: g.getUTCFullYear(), mes: g.getUTCMonth(), dia: g.getUTCDate(),
    diaSemana: g.getUTCDay(), minutos: g.getUTCHours() * 60 + g.getUTCMinutes(),
  };
}


export function claveDia(fecha: Date): string {
  const p = partesGye(fecha);
  return `${p.anio}-${dosDigitos(p.mes + 1)}-${dosDigitos(p.dia)}`;
}


export function fechaGye(clave: string, minutos = 0): Date {
  const [anio, mes, dia] = clave.split('-').map(Number);
  return new Date(Date.UTC(anio, mes - 1, dia, 0, minutos) - DESFASE_GYE_MIN * 60_000);
}

export const diaSemana = (clave: string) => partesGye(fechaGye(clave)).diaSemana;
export const minutosDelDia = (fecha: Date) => partesGye(fecha).minutos;
export const horaTexto = (fecha: Date) => { const m = minutosDelDia(fecha); return `${dosDigitos(Math.floor(m / 60))}:${dosDigitos(m % 60)}`; };
export const sumarMinutos = (fecha: Date, minutos: number) => new Date(fecha.getTime() + minutos * 60_000);
export const calcularFin = (inicio: Date, duracionMin: number) => sumarMinutos(inicio, duracionMin);


export function diasReservables(ahora = new Date()): string[] {
  const hoy = claveDia(ahora);
  const dias: string[] = [];
  for (let i = DIAS_MIN_ANTICIPACION; i < DIAS_MIN_ANTICIPACION + DIAS_MAX_ADELANTE; i++) {
    dias.push(claveDia(sumarMinutos(fechaGye(hoy), i * 24 * 60)));
  }
  return dias;
}

export function chocaConReserva(nueva: Intervalo, existente: Intervalo, limpieza = LIMPIEZA_MIN): boolean {
  return nueva.inicio < sumarMinutos(existente.fin, limpieza) && sumarMinutos(nueva.fin, limpieza) > existente.inicio;
}

export function chocaConBloqueo(nueva: Intervalo, bloqueo: Intervalo): boolean {
  return nueva.inicio < bloqueo.fin && nueva.fin > bloqueo.inicio;
}

export function dentroDeFranja(iv: Intervalo, franjas: Franja[]): boolean {
  if (claveDia(iv.inicio) !== claveDia(sumarMinutos(iv.fin, -1))) return false;
  const dia = partesGye(iv.inicio).diaSemana;
  const i = minutosDelDia(iv.inicio);
  const f = i + Math.round((iv.fin.getTime() - iv.inicio.getTime()) / 60_000);
  return franjas.some((fr) => fr.dia === dia && i >= aMinutos(fr.inicio) && f <= aMinutos(fr.fin));
}

export function validarReserva(p: {
  inicio: Date; duracionMin: number; franjas: Franja[];
  ocupadas: Intervalo[]; bloqueos: Intervalo[];
  servicioActivo: boolean; barberoActivo: boolean; barberoHaceServicio: boolean;
  ahora?: Date;
}): string | null {
  const ahora = p.ahora ?? new Date();
  if (!p.servicioActivo || !p.barberoActivo) return 'El servicio o el barbero ya no está disponible.';
  if (!p.barberoHaceServicio) return 'Este barbero no realiza ese servicio.';
  if (!diasReservables(ahora).includes(claveDia(p.inicio))) {
    return `Los turnos se reservan desde mañana y hasta ${DIAS_MAX_ADELANTE} días adelante.`;
  }
  const nueva = { inicio: p.inicio, fin: calcularFin(p.inicio, p.duracionMin) };
  if (!dentroDeFranja(nueva, p.franjas)) return 'Ese horario está fuera de la atención del local.';
  if (p.bloqueos.some((b) => chocaConBloqueo(nueva, b))) return 'El local no atiende en ese horario.';
  if (p.ocupadas.some((r) => chocaConReserva(nueva, r))) return 'Ese horario ya está ocupado. Elige otro.';
  return null;
}
export function turnosFueraDeHorario<T extends Intervalo>(turnos: T[], franjas: Franja[]): T[] {
  return turnos.filter((t) => !dentroDeFranja(t, franjas));
}

export function horariosDelDia(
  clave: string, duracionMin: number, franjas: Franja[], ocupadas: Intervalo[], bloqueos: Intervalo[],
): { inicio: Date; libre: boolean }[] {
  const lista: { inicio: Date; libre: boolean }[] = [];
  for (const fr of franjas.filter((f) => f.dia === diaSemana(clave))) {
    for (let m = aMinutos(fr.inicio); m + duracionMin <= aMinutos(fr.fin); m += PASO_HORARIOS_MIN) {
      const inicio = fechaGye(clave, m);
      const iv = { inicio, fin: calcularFin(inicio, duracionMin) };
      const libre = !ocupadas.some((r) => chocaConReserva(iv, r)) && !bloqueos.some((b) => chocaConBloqueo(iv, b));
      lista.push({ inicio, libre });
    }
  }
  return lista;
}

export function puedeCancelar(estado: string, inicio: Date, esAdmin: boolean, ahora = new Date()): boolean {
  if (estado !== 'CONFIRMADA') return false;
  return esAdmin || inicio.getTime() - ahora.getTime() > CANCELAR_HASTA_MIN * 60_000;
}


export function periodosCaja(ahora = new Date()) {
  const hoy = claveDia(ahora);
  const lunes = sumarDias(hoy, -((diaSemana(hoy) + 6) % 7));
  const primeroMes = hoy.slice(0, 8) + '01';
  const [anio, mes] = hoy.split('-').map(Number);
  const primeroSiguiente = mes === 12 ? `${anio + 1}-01-01` : `${anio}-${String(mes + 1).padStart(2, '0')}-01`;
  return {
    hoy: { inicio: fechaGye(hoy), fin: fechaGye(sumarDias(hoy, 1)) },
    semana: { inicio: fechaGye(lunes), fin: fechaGye(sumarDias(lunes, 7)) },
    mes: { inicio: fechaGye(primeroMes), fin: fechaGye(primeroSiguiente) },
  };
}

export const puedeMarcarAtendida = (estado: string, fin: Date, ahora = new Date()) => estado === 'CONFIRMADA' && fin <= ahora;


export const sumarDias = (clave: string, dias: number) => claveDia(sumarMinutos(fechaGye(clave, 12 * 60), dias * 24 * 60));