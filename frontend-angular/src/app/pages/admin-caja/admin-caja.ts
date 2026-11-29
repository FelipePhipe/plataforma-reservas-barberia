import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReservasService } from '../../services/reservas.service';
import { Reserva } from '../../models/reserva.model';
import { periodosCaja } from '../../utils/disponibilidad.util';

type Periodo = 'hoy' | 'semana' | 'mes';

@Component({
  selector: 'app-admin-caja',
  standalone: true,
  templateUrl: './admin-caja.html',
  styleUrl: './admin-caja.css',
})
export class AdminCajaComponent {
  private reservasService = inject(ReservasService);
  private destroyRef = inject(DestroyRef);

  readonly periodos = periodosCaja();
  readonly opciones: { valor: Periodo; texto: string }[] = [
    { valor: 'hoy', texto: 'Hoy' },
    { valor: 'semana', texto: 'Esta semana' },
    { valor: 'mes', texto: 'Este mes' },
  ];

  atendidas = signal<Reserva[]>([]);
  periodo = signal<Periodo>('hoy');
  cargando = signal(true);
  mensajeError = signal('');

  delPeriodo = computed(() => {
    const { inicio, fin } = this.periodos[this.periodo()];
    return this.atendidas()
      .filter((r) => r.inicio >= inicio && r.inicio < fin)
      .sort((a, b) => b.inicio.getTime() - a.inicio.getTime());
  });

  porServicio = computed(() => {
    const grupos = new Map<string, { nombre: string; cantidad: number; total: number }>();
    for (const r of this.delPeriodo()) {
      const g = grupos.get(r.servicioNombre) ?? { nombre: r.servicioNombre, cantidad: 0, total: 0 };
      g.cantidad++;
      g.total += r.precio;
      grupos.set(r.servicioNombre, g);
    }
    return [...grupos.values()].sort((a, b) => b.total - a.total);
  });

  constructor() {
    const desde = new Date(Math.min(this.periodos.semana.inicio.getTime(), this.periodos.mes.inicio.getTime()));
    const hasta = new Date(Math.max(this.periodos.semana.fin.getTime(), this.periodos.mes.fin.getTime()));
    this.reservasService
      .atendidasEntre(desde, hasta)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lista) => {
          this.atendidas.set(lista);
          this.cargando.set(false);
        },
        error: () => {
          this.mensajeError.set('No se pudo cargar la caja. Revisa tu conexión.');
          this.cargando.set(false);
        },
      });
  }

  total(periodo: Periodo): number {
    const { inicio, fin } = this.periodos[periodo];
    return this.atendidas()
      .filter((r) => r.inicio >= inicio && r.inicio < fin)
      .reduce((suma, r) => suma + r.precio, 0);
  }

  cantidad(periodo: Periodo): number {
    const { inicio, fin } = this.periodos[periodo];
    return this.atendidas().filter((r) => r.inicio >= inicio && r.inicio < fin).length;
  }

  textoFechaHora(fecha: Date): string {
    return new Intl.DateTimeFormat('es-EC', {
      weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
      timeZone: 'America/Guayaquil',
    }).format(fecha);
  }
}