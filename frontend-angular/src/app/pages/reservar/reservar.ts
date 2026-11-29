import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ServicioService } from '../../services/servicio.service';
import { BarberoService } from '../../services/barbero.service';
import { ReservasService } from '../../services/reservas.service';
import { AuthService } from '../../services/auth.service';
import { Servicio } from '../../models/servicio.model';
import { Barbero } from '../../models/barbero.model';
import {
  calcularFin, diasReservables, fechaGye, horaTexto, horariosDelDia, minutosDelDia,
} from '../../utils/disponibilidad.util';

interface Horario { inicio: Date; libre: boolean; }

@Component({
  selector: 'app-reservar',
  imports: [RouterLink],
  templateUrl: './reservar.html',
  styleUrl: './reservar.css',
})
export class ReservarComponent implements OnInit {
  
  servicios = signal<Servicio[]>([]);
  barberos = signal<Barbero[]>([]);
  dias = diasReservables();
  horarios = signal<Horario[]>([]);

  
  servicioSel = signal<Servicio | null>(null);
  barberoSel = signal<Barbero | null>(null);
  diaSel = signal<string | null>(null);
  horaSel = signal<Date | null>(null);

  
  cargando = signal(true);
  cargandoHorarios = signal(false);
  guardando = signal(false);
  mensajeError = signal('');
  reservaCreada = signal(false);

  
  barberosDisponibles = computed(() => {
    const s = this.servicioSel();
    return s ? this.barberos().filter((b) => b.serviciosIds.includes(s.id!)) : [];
  });

  
  grupos = computed(() => {
    const lista = this.horarios();
    return [
      { nombre: 'Mañana', horas: lista.filter((h) => minutosDelDia(h.inicio) < 12 * 60) },
      { nombre: 'Tarde', horas: lista.filter((h) => minutosDelDia(h.inicio) >= 12 * 60 && minutosDelDia(h.inicio) < 18 * 60) },
      { nombre: 'Noche', horas: lista.filter((h) => minutosDelDia(h.inicio) >= 18 * 60) },
    ].filter((g) => g.horas.length > 0);
  });

  puedeConfirmar = computed(() => !!(this.servicioSel() && this.barberoSel() && this.diaSel() && this.horaSel()));

  constructor(
    private servicioService: ServicioService,
    private barberoService: BarberoService,
    private reservasService: ReservasService,
    public authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      const [servicios, barberos] = await Promise.all([
        this.servicioService.obtenerServicios(),
        this.barberoService.obtenerBarberosActivos(),
      ]);
      this.servicios.set(servicios.filter((s) => s.activo));
      this.barberos.set(barberos);
      await this.restaurarSeleccion();
    } catch (error) {
      console.error('Error al cargar los datos de reserva:', error);
      this.mensajeError.set('No se pudieron cargar los servicios. Revisa tu conexión e intenta de nuevo.');
    } finally {
      this.cargando.set(false);
    }
  }

  
  private async restaurarSeleccion(): Promise<void> {
    const p = this.route.snapshot.queryParamMap;
    const servicio = this.servicios().find((s) => s.id === p.get('servicio'));
    if (!servicio) return;
    this.servicioSel.set(servicio);
    const barbero = this.barberosDisponibles().find((b) => b.id === p.get('barbero'))
      ?? (this.barberosDisponibles().length === 1 ? this.barberosDisponibles()[0] : undefined);
    if (!barbero) return;
    this.barberoSel.set(barbero);
    const dia = p.get('dia');
    if (!dia || !this.dias.includes(dia)) return;
    this.diaSel.set(dia);
    await this.cargarHorarios();
    const hora = Number(p.get('hora'));
    const elegido = this.horarios().find((h) => h.libre && h.inicio.getTime() === hora);
    if (elegido) this.horaSel.set(elegido.inicio);
  }

  
  elegirServicio(servicio: Servicio): void {
    this.servicioSel.set(servicio);
    this.horaSel.set(null);
    this.mensajeError.set('');
    const disponibles = this.barberosDisponibles();
    
    this.barberoSel.set(disponibles.length === 1 ? disponibles[0] : null);
    this.cargarHorarios();
  }

  
  elegirBarbero(barbero: Barbero): void {
    this.barberoSel.set(barbero);
    this.horaSel.set(null);
    this.cargarHorarios();
  }

  
  elegirDia(clave: string): void {
    this.diaSel.set(clave);
    this.horaSel.set(null);
    this.cargarHorarios();
  }

  
  elegirHora(horario: Horario): void {
    if (horario.libre) this.horaSel.set(horario.inicio);
  }

  
  async cargarHorarios(): Promise<void> {
    const servicio = this.servicioSel();
    const barbero = this.barberoSel();
    const dia = this.diaSel();
    if (!servicio || !barbero || !dia) {
      this.horarios.set([]);
      return;
    }
    this.cargandoHorarios.set(true);
    try {
      const [ocupadas, bloqueos] = await Promise.all([
        this.reservasService.ocupacionesDelDia(barbero.id!, dia),
        this.reservasService.bloqueosDelDia(barbero.id!, dia),
      ]);
      this.horarios.set(horariosDelDia(dia, servicio.duracionMin, barbero.franjas, ocupadas, bloqueos));
    } catch (error) {
      console.error('Error al cargar horarios:', error);
      this.mensajeError.set('No se pudieron cargar los horarios. Intenta de nuevo.');
    } finally {
      this.cargandoHorarios.set(false);
    }
  }

  
  async confirmar(): Promise<void> {
    this.mensajeError.set('');
    const servicio = this.servicioSel();
    const barbero = this.barberoSel();
    const inicio = this.horaSel();
    if (!servicio || !barbero || !inicio) {
      this.mensajeError.set('Completa todos los pasos antes de confirmar.');
      return;
    }

    
    const cliente = this.authService.usuarioActual();
    if (!cliente) {
      const volver = this.router.createUrlTree(['/reservar'], {
        queryParams: { servicio: servicio.id, barbero: barbero.id, dia: this.diaSel(), hora: inicio.getTime() },
      }).toString();
      this.router.navigate(['/acceso'], { queryParams: { volver } });
      return;
    }

    this.guardando.set(true);
    try {
      await this.reservasService.crearReserva(servicio, barbero, inicio, cliente);
      this.reservaCreada.set(true);
    } catch (error) {
      console.error('Error al reservar:', error);
      const mensaje = error instanceof Error && !error.message.includes('permission')
        ? error.message
        : 'No se pudo guardar la reserva. Intenta de nuevo.';
      this.mensajeError.set(mensaje);
      this.horaSel.set(null);
      await this.cargarHorarios(); // la hora pudo ser tomada por otra persona: se actualiza la lista
    } finally {
      this.guardando.set(false);
    }
  }

  nuevaReserva(): void {
    this.reservaCreada.set(false);
    this.servicioSel.set(null);
    this.barberoSel.set(null);
    this.diaSel.set(null);
    this.horaSel.set(null);
    this.horarios.set([]);
    this.router.navigate(['/reservar']);
  }

  // ---------- Textos para mostrar ----------
  textoDia(clave: string): string {
    return new Intl.DateTimeFormat('es-EC', {
      weekday: 'short', day: 'numeric', month: 'short', timeZone: 'America/Guayaquil',
    }).format(fechaGye(clave, 12 * 60));
  }

  textoDiaLargo(clave: string): string {
    return new Intl.DateTimeFormat('es-EC', {
      weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Guayaquil',
    }).format(fechaGye(clave, 12 * 60));
  }

  textoHora(fecha: Date): string {
    return horaTexto(fecha);
  }

  textoFin(): string {
    const inicio = this.horaSel();
    const servicio = this.servicioSel();
    return inicio && servicio ? horaTexto(calcularFin(inicio, servicio.duracionMin)) : '';
  }

  textoPrecio(servicio: Servicio): string {
    return `${servicio.precioDesde ? 'desde ' : ''}$${servicio.precio.toFixed(2)}`;
  }
}