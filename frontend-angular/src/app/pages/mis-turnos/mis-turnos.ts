import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ReservasService } from '../../services/reservas.service';
import { Reserva, EstadoReserva } from '../../models/reserva.model';
import { puedeCancelar } from '../../utils/disponibilidad.util';

@Component({
  selector: 'app-mis-turnos',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './mis-turnos.html',
  styleUrl: './mis-turnos.css',
})
export class MisTurnosComponent implements OnInit {
  private authService = inject(AuthService);
  private reservasService = inject(ReservasService);
  private destroyRef = inject(DestroyRef);

  reservas = signal<Reserva[]>([]);
  cargando = signal(true);
  mensajeError = signal('');
  mensajeExito = signal('');
  confirmandoId = signal<string | null>(null);
  cancelandoId = signal<string | null>(null);
  private ahora = signal(new Date());

  proximos = computed(() =>
    this.reservas()
      .filter((r) => r.estado === 'CONFIRMADA' && r.fin > this.ahora())
      .sort((a, b) => a.inicio.getTime() - b.inicio.getTime())
  );

  
  historial = computed(() =>
    this.reservas().filter((r) => !(r.estado === 'CONFIRMADA' && r.fin > this.ahora()))
  );

  ngOnInit(): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      this.cargando.set(false);
      return;
    }
    
    this.reservasService
      .misReservas(usuario.uid)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => {
          this.ahora.set(new Date());
          this.reservas.set(lista);
          this.cargando.set(false);
        },
        error: () => {
          this.mensajeError.set('No se pudieron cargar tus turnos. Intenta de nuevo.');
          this.cargando.set(false);
        },
      });
  }

  sePuedeCancelar(reserva: Reserva): boolean {
    return puedeCancelar(reserva.estado, reserva.inicio, false, new Date());
  }

  pedirConfirmacion(id: string | undefined): void {
    this.mensajeError.set('');
    this.mensajeExito.set('');
    this.confirmandoId.set(id ?? null);
  }

  noCancelar(): void {
    this.confirmandoId.set(null);
  }

  async cancelar(reserva: Reserva): Promise<void> {
    if (!reserva.id) return;
    this.cancelandoId.set(reserva.id);
    this.mensajeError.set('');
    try {
      await this.reservasService.cancelarReserva(reserva);
      this.mensajeExito.set('Turno cancelado. El horario quedó libre.');
    } catch (err: any) {
      this.mensajeError.set(err?.message ?? 'No se pudo cancelar el turno.');
    } finally {
      this.cancelandoId.set(null);
      this.confirmandoId.set(null);
    }
  }

  textoFecha(fecha: Date): string {
    return new Intl.DateTimeFormat('es-EC', {
      weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil',
    }).format(fecha);
  }

  textoHora(fecha: Date): string {
    return new Intl.DateTimeFormat('es-EC', {
      hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Guayaquil',
    }).format(fecha);
  }

  textoEstado(estado: EstadoReserva): string {
    const textos: Record<EstadoReserva, string> = {
      CONFIRMADA: 'Confirmada',
      CANCELADA: 'Cancelada',
      ATENDIDA: 'Atendida',
    };
    return textos[estado];
  }
}