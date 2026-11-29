import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { ReservasService } from '../../services/reservas.service';
import { EstadoReserva, Reserva } from '../../models/reserva.model';
import { claveDia, fechaGye, puedeMarcarAtendida, sumarDias } from '../../utils/disponibilidad.util';

type Filtro = 'TODAS' | EstadoReserva;

@Component({
  selector: 'app-admin-agenda',
  standalone: true,
  templateUrl: './admin-agenda.html',
  styleUrl: './admin-agenda.css',
})
export class AdminAgendaComponent {
  private reservasService = inject(ReservasService);
  private destroyRef = inject(DestroyRef);

  readonly filtros: { valor: Filtro; texto: string }[] = [
    { valor: 'TODAS', texto: 'Todas' },
    { valor: 'CONFIRMADA', texto: 'Confirmadas' },
    { valor: 'ATENDIDA', texto: 'Atendidas' },
    { valor: 'CANCELADA', texto: 'Canceladas' },
  ];

  dia = signal(claveDia(new Date()));
  filtro = signal<Filtro>('TODAS');
  reservas = signal<Reserva[]>([]);
  cargando = signal(true);
  mensajeExito = signal('');
  mensajeError = signal('');
  confirmandoId = signal<string | null>(null);
  procesandoId = signal<string | null>(null);
  ahora = signal(new Date());

  esHoy = computed(() => this.dia() === claveDia(this.ahora()));
  visibles = computed(() => {
    const f = this.filtro();
    return f === 'TODAS' ? this.reservas() : this.reservas().filter((r) => r.estado === f);
  });
  confirmadas = computed(() => this.reservas().filter((r) => r.estado === 'CONFIRMADA'));
  cobrado = computed(() => this.suma(this.reservas().filter((r) => r.estado === 'ATENDIDA')));
  porCobrar = computed(() => this.suma(this.confirmadas()));
  siguiente = computed(() => this.confirmadas().find((r) => r.inicio > this.ahora()) ?? null);

  constructor() {
    toObservable(this.dia)
      .pipe(
        switchMap((clave) => {
          this.cargando.set(true);
          return this.reservasService.reservasDelDia(clave);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (lista) => {
          this.reservas.set(lista);
          this.cargando.set(false);
        },
        error: () => {
          this.mensajeError.set('No se pudo cargar la agenda. Revisa tu conexión.');
          this.cargando.set(false);
        },
      });

    const reloj = setInterval(() => this.ahora.set(new Date()), 60_000);
    this.destroyRef.onDestroy(() => clearInterval(reloj));
  }

  moverDia(dias: number): void {
    this.cambiarDia(sumarDias(this.dia(), dias));
  }

  irAHoy(): void {
    this.cambiarDia(claveDia(new Date()));
  }

  elegirFecha(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) this.cambiarDia(valor);
  }

  private cambiarDia(clave: string): void {
    this.limpiarAvisos();
    this.confirmandoId.set(null);
    this.dia.set(clave);
  }

  puedeAtender(r: Reserva): boolean {
    return puedeMarcarAtendida(r.estado, r.fin, this.ahora());
  }

  async marcarAtendida(r: Reserva): Promise<void> {
    this.limpiarAvisos();
    this.procesandoId.set(r.id ?? null);
    try {
      await this.reservasService.marcarAtendida(r);
      this.mensajeExito.set(`Turno de ${r.clienteNombre} marcado como atendido.`);
    } catch (err: any) {
      this.mensajeError.set(err?.message ?? 'No se pudo marcar como atendido.');
    } finally {
      this.procesandoId.set(null);
    }
  }

  pedirCancelar(r: Reserva): void {
    this.limpiarAvisos();
    this.confirmandoId.set(r.id ?? null);
  }

  noCancelar(): void {
    this.confirmandoId.set(null);
  }

  async cancelar(r: Reserva): Promise<void> {
    this.limpiarAvisos();
    this.procesandoId.set(r.id ?? null);
    try {
      await this.reservasService.cancelarReserva(r, true);
      this.mensajeExito.set(`Turno de ${r.clienteNombre} cancelado. El horario quedó libre.`);
    } catch (err: any) {
      this.mensajeError.set(err?.message ?? 'No se pudo cancelar el turno.');
    } finally {
      this.procesandoId.set(null);
      this.confirmandoId.set(null);
    }
  }

  textoDiaLargo(): string {
    return new Intl.DateTimeFormat('es-EC', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Guayaquil',
    }).format(fechaGye(this.dia(), 12 * 60));
  }

  textoHora(fecha: Date): string {
    return new Intl.DateTimeFormat('es-EC', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil',
    }).format(fecha);
  }

  textoEstado(estado: EstadoReserva): string {
    return { CONFIRMADA: 'Confirmada', ATENDIDA: 'Atendida', CANCELADA: 'Cancelada' }[estado];
  }

  private suma(lista: Reserva[]): number {
    return lista.reduce((total, r) => total + (r.precio ?? 0), 0);
  }

  private limpiarAvisos(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
  }
}