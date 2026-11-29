import { describe, it, expect } from 'vitest';
import {
  diasReservables, fechaGye, horaTexto, horariosDelDia,
  validarReserva, puedeCancelar, puedeMarcarAtendida, sumarDias, turnosFueraDeHorario, periodosCaja, claveDia, Franja,
} from './disponibilidad.util';


const ahora = new Date('2026-12-01T15:00:00Z');
const franjas: Franja[] = [1, 2, 3, 4, 5, 6]
  .map((dia) => ({ dia, inicio: '09:00', fin: '21:00' }))
  .concat([{ dia: 0, inicio: '09:00', fin: '17:00' }]);
const manana = '2026-12-02';
const reservaExistente = { inicio: fechaGye(manana, 10 * 60), fin: fechaGye(manana, 10 * 60 + 30) }; // 10:00-10:30

const base = {
  duracionMin: 30, franjas, ocupadas: [reservaExistente], bloqueos: [],
  servicioActivo: true, barberoActivo: true, barberoHaceServicio: true, ahora,
};

describe('Reglas de disponibilidad de F16 HOUSE BARBER', () => {
  it('permite reservar desde mañana y hasta 14 días adelante', () => {
    const dias = diasReservables(ahora);
    expect(dias[0]).toBe('2026-12-02');
    expect(dias.length).toBe(14);
  });

  it('acepta una reserva válida (10:40, después de 10 min de limpieza)', () => {
    expect(validarReserva({ ...base, inicio: fechaGye(manana, 10 * 60 + 40) })).toBeNull();
  });

  it('rechaza un horario que se cruza con otra reserva (10:15)', () => {
    expect(validarReserva({ ...base, inicio: fechaGye(manana, 10 * 60 + 15) })).toBe('Ese horario ya está ocupado. Elige otro.');
  });

  it('rechaza un horario sin los 10 minutos de limpieza (10:35)', () => {
    expect(validarReserva({ ...base, inicio: fechaGye(manana, 10 * 60 + 35) })).not.toBeNull();
  });

  it('rechaza reservar para el mismo día', () => {
    expect(validarReserva({ ...base, inicio: fechaGye('2026-12-01', 15 * 60) })).not.toBeNull();
  });

  it('rechaza un servicio que termina después del cierre (domingo 16:45)', () => {
    expect(validarReserva({ ...base, ocupadas: [], inicio: fechaGye('2026-12-06', 16 * 60 + 45) })).not.toBeNull();
    const horarios = horariosDelDia('2026-12-06', 30, franjas, [], []);
    expect(horaTexto(horarios[horarios.length - 1].inicio)).toBe('16:30');
  });

  it('el cliente cancela solo con más de 1 hora de anticipación; el admin siempre', () => {
    const en61min = new Date(ahora.getTime() + 61 * 60_000);
    const en59min = new Date(ahora.getTime() + 59 * 60_000);
    expect(puedeCancelar('CONFIRMADA', en61min, false, ahora)).toBe(true);
    expect(puedeCancelar('CONFIRMADA', en59min, false, ahora)).toBe(false);
    expect(puedeCancelar('CONFIRMADA', en59min, true, ahora)).toBe(true);
    expect(puedeCancelar('CANCELADA', en61min, true, ahora)).toBe(false);
  });

  it('solo se marca ATENDIDA cuando la cita ya terminó', () => {
    expect(puedeMarcarAtendida('CONFIRMADA', new Date(ahora.getTime() + 60_000), ahora)).toBe(false);
    expect(puedeMarcarAtendida('CONFIRMADA', new Date(ahora.getTime() - 60_000), ahora)).toBe(true);
  });

  it('sumarDias avanza y retrocede días, también entre meses', () => {
    expect(sumarDias('2026-11-30', 1)).toBe('2026-12-01');
    expect(sumarDias('2026-12-01', -1)).toBe('2026-11-30');
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('detecta turnos que quedarían fuera si se acorta el horario', () => {
    const turno = { inicio: fechaGye(manana, 20 * 60), fin: fechaGye(manana, 20 * 60 + 30) }; // miércoles 20:00-20:30
    const hasta20 = franjas.map((f) => (f.dia === 3 ? { ...f, fin: '20:00' } : f));
    expect(turnosFueraDeHorario([turno, reservaExistente], hasta20)).toEqual([turno]);
    expect(turnosFueraDeHorario([turno], franjas)).toEqual([]);
  });

  it('la caja agrupa por hoy, semana (lunes a domingo) y mes', () => {
    const p = periodosCaja(ahora); // martes 1 de diciembre de 2026, 10:00 en Guayaquil
    expect(claveDia(p.hoy.inicio)).toBe('2026-12-01');
    expect(claveDia(p.semana.inicio)).toBe('2026-11-30'); // lunes
    expect(claveDia(p.semana.fin)).toBe('2026-12-07');
    expect(claveDia(p.mes.inicio)).toBe('2026-12-01');
    expect(claveDia(p.mes.fin)).toBe('2027-01-01');
  });
});