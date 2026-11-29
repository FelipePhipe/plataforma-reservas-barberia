import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BloqueoService } from '../../services/bloqueo.service';
import { Bloqueo } from '../../models/bloqueo.model';
import { claveDia, fechaGye, minutosDelDia } from '../../utils/disponibilidad.util';

type CampoBloqueo = 'fecha' | 'desde' | 'hasta' | 'motivo';

@Component({
  selector: 'app-admin-bloqueos',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-bloqueos.html',
  styleUrl: './admin-bloqueos.css',
})
export class AdminBloqueosComponent {
  private bloqueoService = inject(BloqueoService);
  private destroyRef = inject(DestroyRef);

  bloqueos = signal<Bloqueo[]>([]);
  cargando = signal(true);
  guardando = signal(false);
  mensajeExito = signal('');
  mensajeError = signal('');
  errores = signal<Partial<Record<CampoBloqueo, string>>>({});
  eliminandoId = signal<string | null>(null);
  confirmandoId = signal<string | null>(null);

  readonly hoy = claveDia(new Date());
  tipo: 'horas' | 'dia' = 'horas';
  fecha = '';
  desde = '13:00';
  hasta = '14:00';
  motivo = '';

  constructor() {
    this.bloqueoService
      .bloqueosVigentes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => {
          this.bloqueos.set(lista);
          this.cargando.set(false);
        },
        error: () => {
          this.mensajeError.set('No se pudieron cargar los bloqueos. Revisa tu conexión.');
          this.cargando.set(false);
        },
      });
  }

  limpiarError(campo: CampoBloqueo): void {
    if (this.errores()[campo]) {
      this.errores.update((e) => ({ ...e, [campo]: undefined }));
    }
  }

  private validar(): boolean {
    const e: Partial<Record<CampoBloqueo, string>> = {};

    if (!this.fecha) {
      e.fecha = 'Elige el día que quieres bloquear.';
    } else if (this.fecha < this.hoy) {
      e.fecha = 'No se puede bloquear un día que ya pasó.';
    }

    if (this.tipo === 'horas') {
      if (!this.desde) e.desde = 'Indica desde qué hora.';
      if (!this.hasta) {
        e.hasta = 'Indica hasta qué hora.';
      } else if (this.desde && this.hasta <= this.desde) {
        e.hasta = 'La hora "hasta" debe ser posterior a "desde".';
      }
    }

    const motivo = this.motivo.trim();
    if (!motivo) {
      e.motivo = 'Escribe el motivo (ej. Almuerzo, Feriado).';
    } else if (motivo.length < 3 || motivo.length > 60) {
      e.motivo = 'El motivo debe tener entre 3 y 60 caracteres.';
    }

    this.errores.set(e);
    return Object.keys(e).length === 0;
  }

  async guardar(): Promise<void> {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    if (!this.validar()) return;

    const [inicioMin, finMin] =
      this.tipo === 'dia' ? [0, 24 * 60] : [this.aMinutos(this.desde), this.aMinutos(this.hasta)];

    this.guardando.set(true);
    try {
      await this.bloqueoService.crearBloqueo({
        barberoId: 'todos',
        inicio: fechaGye(this.fecha, inicioMin),
        fin: fechaGye(this.fecha, finMin),
        motivo: this.motivo,
      });
      this.mensajeExito.set('Bloqueo guardado. Esas horas ya no se pueden reservar.');
      this.motivo = '';
      this.errores.set({});
    } catch (err: any) {
      this.mensajeError.set(err?.message ?? 'No se pudo guardar el bloqueo.');
    } finally {
      this.guardando.set(false);
    }
  }

  pedirEliminar(id: string | undefined): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.confirmandoId.set(id ?? null);
  }

  async eliminar(b: Bloqueo): Promise<void> {
    if (!b.id) return;
    this.eliminandoId.set(b.id);
    try {
      await this.bloqueoService.eliminarBloqueo(b.id);
      this.mensajeExito.set('Bloqueo eliminado. Esas horas vuelven a estar disponibles.');
    } catch {
      this.mensajeError.set('No se pudo eliminar el bloqueo.');
    } finally {
      this.eliminandoId.set(null);
      this.confirmandoId.set(null);
    }
  }

  textoFecha(b: Bloqueo): string {
    return new Intl.DateTimeFormat('es-EC', {
      weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil',
    }).format(b.inicio);
  }

  textoHoras(b: Bloqueo): string {
    const todoElDia = minutosDelDia(b.inicio) === 0 && b.fin.getTime() - b.inicio.getTime() >= 24 * 60 * 60_000;
    if (todoElDia) return 'Todo el día';
    const hora = (f: Date) =>
      new Intl.DateTimeFormat('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil' }).format(f);
    return `${hora(b.inicio)} a ${hora(b.fin)}`;
  }

  private aMinutos(hhmm: string): number {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  }
}