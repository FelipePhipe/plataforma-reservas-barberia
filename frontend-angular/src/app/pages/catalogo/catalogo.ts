import { Component, OnInit, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ServicioService } from '../../services/servicio.service';
import { Servicio, CATEGORIAS_SERVICIO } from '../../models/servicio.model';
import { GALERIA, NEGOCIO } from '../../negocio.config';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="hero" aria-labelledby="titulo-portada">
      <span class="badge-ubicacion">Macas · Morona Santiago</span>
      <h1 id="titulo-portada" class="titulo">
        <img class="logo" src="img/logo-f16.png" alt="F16" width="320" height="125" />
        <span class="nombre">HOUSE BARBER</span>
      </h1>
      <p class="lema">Precisión que impone estilo</p>
      <div class="acciones-hero">
        <a class="btn-dorado" routerLink="/reservar">Reservar turno</a>
        <a class="btn-borde" href="#precios" (click)="irAPrecios($event)">Ver precios</a>
      </div>
      <p class="datos-rapidos">
        <span><strong>Lun a sáb:</strong> 9:00–21:00</span>
        <span><strong>Dom:</strong> 9:00–17:00</span>
        <span><strong>Pago:</strong> efectivo o transferencia, al terminar</span>
      </p>
    </section>

    <section class="catalogo">
      <div class="header-cat">
        <h2 id="precios" tabindex="-1">Servicios y precios</h2>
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

    @if (galeria.length > 0) {
      <section class="galeria" aria-labelledby="titulo-galeria">
        <h2 id="titulo-galeria">Nuestros cortes</h2>
        <div class="grid-galeria">
          @for (foto of galeria; track foto.archivo) {
            <figure>
              <img [src]="foto.archivo" [alt]="foto.descripcion" loading="lazy" width="900" height="677" />
            </figure>
          }
        </div>
      </section>
    }

    <section class="como-llegar" aria-labelledby="titulo-llegar">
      <h2 id="titulo-llegar">Cómo llegar</h2>
      <p>{{ negocio.direccion }}</p>
      <div class="contactos">
        <a class="btn-borde" [href]="negocio.mapa" target="_blank" rel="noopener">Ver en Google Maps</a>
        @if (negocio.whatsapp) {
          <a class="btn-borde" [href]="negocio.whatsapp" target="_blank" rel="noopener">Escribir por WhatsApp</a>
        }
        <a class="btn-borde" [href]="negocio.instagram" target="_blank" rel="noopener">Instagram</a>
      </div>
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
  readonly negocio = NEGOCIO;
  readonly galeria = GALERIA;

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

  irAPrecios(evento: Event): void {
    evento.preventDefault();
    const titulo = document.getElementById('precios');
    titulo?.scrollIntoView({ behavior: 'smooth' });
    titulo?.focus({ preventScroll: true });
  }
}