import { Component, OnInit, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ServicioService } from '../../services/servicio.service';
import { Servicio, CATEGORIAS_SERVICIO } from '../../models/servicio.model';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div>
        <span class="badge-ubicacion">Macas · Morona Santiago</span>
        <h1>F16 HOUSE BARBER</h1>
        <p>Reserva tu turno en línea con Jonathan. Sin esperar respuesta por WhatsApp y con confirmación inmediata.</p>
        <div class="datos-rapidos">
          <span><strong>Lun - Sáb:</strong> 09:00 a 21:00</span>
          <span><strong>Domingos:</strong> 09:00 a 17:00</span>
          <span><strong>Pago:</strong> Efectivo o transferencia</span>
        </div>
        <a class="btn-dorado" routerLink="/reservar">Reservar turno ahora</a>
      </div>
    </section>

    <section class="catalogo">
      <div class="header-cat">
        <h2>Servicios y Precios</h2>
        <div class="filtros" role="group" aria-label="Filtrar por categoría">
          @for (cat of categorias; track cat) {
            <button
              type="button"
              [class.activo]="categoriaSeleccionada() === cat"
              [attr.aria-pressed]="categoriaSeleccionada() === cat"
              (click)="categoriaSeleccionada.set(cat)">
              {{ cat }}
            </button>
          }
        </div>
      </div>

      @if (cargando()) {
        <p class="estado">Cargando carta de servicios...</p>
      } @else if (error()) {
        <p class="estado error" role="alert">{{ error() }}</p>
      } @else if (serviciosFiltrados().length === 0) {
        <p class="estado">No hay servicios disponibles en esta categoría.</p>
      } @else {
        <div class="grid-servicios">
          @for (s of serviciosFiltrados(); track s.id) {
            <article class="card-servicio">
              <div class="top-card">
                <span class="tag-cat">{{ s.categoria }}</span>
                <span class="precio">{{ s.precioDesde ? 'desde ' : '' }}\${{ s.precio.toFixed(2) }}</span>
              </div>
              <h3>{{ s.nombre }}</h3>
              <p class="desc">{{ s.descripcion }}</p>
              <div class="footer-card">
                <span class="duracion">⏱ {{ s.duracionMin }} min</span>
                <a class="btn-reservar-sm" routerLink="/reservar" [queryParams]="{ servicio: s.id }"
                  [attr.aria-label]="'Elegir ' + s.nombre">Elegir</a>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styleUrl: './catalogo.css',
})
export class CatalogoComponent implements OnInit {
  servicios = signal<Servicio[]>([]);
  cargando = signal<boolean>(true);
  error = signal<string>('');
  categoriaSeleccionada = signal<string>('Todos');
  categorias = ['Todos', ...CATEGORIAS_SERVICIO];

  serviciosFiltrados = computed(() => {
    const cat = this.categoriaSeleccionada();
    return this.servicios().filter((s) => s.activo && (cat === 'Todos' || s.categoria === cat));
  });

  constructor(private servicioService: ServicioService) {}

  async ngOnInit(): Promise<void> {
    try {
      const lista = await this.servicioService.obtenerServicios();
      this.servicios.set(lista);
    } catch {
      this.error.set('No se pudo cargar la carta de servicios. Revisa tu conexión e intenta de nuevo.');
    } finally {
      this.cargando.set(false);
    }
  }
}