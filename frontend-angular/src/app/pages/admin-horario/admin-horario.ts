import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BarberoService } from '../../services/barbero.service';
import { ReservasService } from '../../services/reservas.service';
import { Barbero, FranjaAtencion } from '../../models/barbero.model';
import { Reserva } from '../../models/reserva.model';
import { turnosFueraDeHorario } from '../../utils/disponibilidad.util';

interface FilaHorario { dia: number; nombre: string; abierto: boolean; inicio: string; fin: string; }

const DIAS = [
  { dia: 1, nombre: 'Lunes' }, { dia: 2, nombre: 'Martes' }, { dia: 3, nombre: 'Miércoles' },
  { dia: 4, nombre: 'Jueves' }, { dia: 5, nombre: 'Viernes' }, { dia: 6, nombre: 'Sábado' }, { dia: 0, nombre: 'Domingo' },
];

@Component({
  selector: 'app-admin-horario',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-horario.html',
  styleUrl: './admin-horario.css',
})
export class AdminHorarioComponent implements OnInit {
  private barberoService = inject(BarberoService);
  private reservasService = inject(ReservasService);

  barbero = signal<Barbero | null>(null);
  filas: FilaHorario[] = [];
  errores = signal<Record<number, string>>({});
  cargando = signal(true);
  guardando = signal(false);
  mensajeExito = signal('');
  mensajeError = signal('');
  turnosAfectados = signal<Reserva[]>([]);

  async ngOnInit(): Promise<void> {
    try {
      const barberos = await this.barberoService.obtenerBarberos();
      const b = barberos[0] ?? null;
      this.barbero.set(b);
      if (b) this.filas = this.aFilas(b.franjas);
    } catch {
      this.mensajeError.set('No se pudo cargar el horario. Revisa tu conexión.');
    } finally {
      this.cargando.set(false);
    }
  }

  limpiarError(dia: number): void {
    if (this.errores()[dia]) {
      const { [dia]: _, ...resto } = this.errores();
      this.errores.set(resto);
    }
  }

  private validar(): boolean {
    const e: Record<number, string> = {};
    for (const f of this.filas) {
      if (!f.abierto) continue;
      if (!f.inicio || !f.fin) e[f.dia] = 'Indica la hora de apertura y de cierre.';
      else if (f.fin <= f.inicio) e[f.dia] = 'La hora de cierre debe ser posterior a la de apertura.';
    }
    this.errores.set(e);
    if (!this.filas.some((f) => f.abierto)) {
      this.mensajeError.set('Debe quedar al menos un día abierto.');
      return false;
    }
    return Object.keys(e).length === 0;
  }

  async guardar(): Promise<void> {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.turnosAfectados.set([]);
    const b = this.barbero();
    if (!b?.id || !this.validar()) return;

    const franjas: FranjaAtencion[] = this.filas
      .filter((f) => f.abierto)
      .map((f) => ({ dia: f.dia, inicio: f.inicio, fin: f.fin }));

    this.guardando.set(true);
    try {
      const futuras = await this.reservasService.confirmadasFuturas(b.id);
      const fuera = turnosFueraDeHorario(futuras, franjas);
      if (fuera.length > 0) {
        this.turnosAfectados.set(fuera);
        this.mensajeError.set(
          `No se guardó: ${fuera.length} turno(s) confirmado(s) quedarían fuera del nuevo horario. Cancélalos primero desde la Agenda o ajusta el horario.`,
        );
        return;
      }
      await this.barberoService.actualizarFranjas(b.id, franjas);
      this.barbero.set({ ...b, franjas });
      this.mensajeExito.set('Horario guardado. Los clientes ya ven las nuevas horas disponibles.');
    } catch {
      this.mensajeError.set('No se pudo guardar el horario. Revisa tu conexión e intenta de nuevo.');
    } finally {
      this.guardando.set(false);
    }
  }

  textoTurno(r: Reserva): string {
    const formato = new Intl.DateTimeFormat('es-EC', {
      weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false,
      timeZone: 'America/Guayaquil',
    });
    return `${formato.format(r.inicio)} · ${r.clienteNombre} (${r.servicioNombre})`;
  }

  private aFilas(franjas: FranjaAtencion[]): FilaHorario[] {
    return DIAS.map(({ dia, nombre }) => {
      const f = franjas.find((x) => x.dia === dia);
      return { dia, nombre, abierto: !!f, inicio: f?.inicio ?? '09:00', fin: f?.fin ?? '18:00' };
    });
  }
}