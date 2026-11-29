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
        <span class="badge-abierto">Macas · Morona Santiago</span>
        <h1>F16 HOUSE BARBER</h1>
        <p>Reserva tu turno en línea con Jonathan. Sin esperar respuesta por WhatsApp y con confirmación inmediata.</p>
        <div class="datos-rapidos">
          <span><strong>Lun - Sáb:</strong> 09:00 a 21:00</span>
          <span><strong>Domingos:</strong> 09:00 a 17:00</span>
          <span><strong>Pago:</strong> Efectivo o transferencia</span>
        </div>
        <a class="btn-rojo" routerLink="/reservar">Reservar turno ahora</a>
      </div>
    </section>

    <section class="catalogo">
      <div class="header-cat">
        <h2>Servicios y Precios</h2>
        <div class="filtros">
          @for (cat of categorias; track cat) {
            <button
              type="button"
              [class.activo]="categoriaSeleccionada() === cat"
              (click)="categoriaSeleccionada.set(cat)">
              {{ cat }}
            </button>
          }
        </div>
      </div>

      @if (cargando()) {
        <p class="estado">Cargando carta de servicios...</p>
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
                <a class="btn-reservar-sm" routerLink="/reservar" [queryParams]="{ servicio: s.id }">Elegir</a>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    .hero { background: #16171a; color: #f3f1ec; padding: 36px 28px; border-radius: 14px; margin-bottom: 32px; }
    .hero h1 { font-size: 2.4rem; margin: 10px 0; color: #fff; }
    .hero p { color: #d8d5cd; max-width: 600px; margin-bottom: 16px; }
    .badge-abierto { background: #1b7442; color: #fff; padding: 4px 12px; border-radius: 999px; font-size: 0.82rem; font-weight: 600; }
    .datos-rapidos { display: flex; flex-wrap: wrap; gap: 16px; font-size: 0.9rem; margin-bottom: 20px; color: #e2e8f0; }
    .btn-rojo { display: inline-block; background: #c8102e; color: #fff; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: 600; }
    .header-cat { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 20px; }
    .filtros { display: flex; gap: 8px; flex-wrap: wrap; }
    .filtros button { padding: 8px 14px; border: 1.5px solid #cbd5e1; background: #fff; border-radius: 8px; cursor: pointer; font-weight: 600; }
    .filtros button.activo { background: #151515; color: #fff; border-color: #151515; }
    .grid-servicios { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
    .card-servicio { border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; display: flex; flex-direction: column; justify-content: space-between; background: #fff; }
    .top-card { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .tag-cat { background: #f1f5f9; color: #334155; padding: 3px 10px; border-radius: 6px; font-size: 0.78rem; font-weight: 600; }
    .precio { font-size: 1.35rem; font-weight: 700; color: #c8102e; }
    .card-servicio h3 { margin: 4px 0 6px; font-size: 1.15rem; }
    .desc { color: #64748b; font-size: 0.9rem; margin-bottom: 14px; }
    .footer-card { display: flex; justify-content: space-between; align-items: center; border-top: 1px dashed #e2e8f0; padding-top: 10px; }
    .duracion { font-size: 0.85rem; color: #475569; font-weight: 500; }
    .btn-reservar-sm { background: #151515; color: #fff; padding: 6px 14px; border-radius: 6px; text-decoration: none; font-size: 0.85rem; font-weight: 600; }
    .estado { text-align: center; padding: 32px; color: #64748b; border: 1.5px dashed #cbd5e1; border-radius: 10px; }
  `]
})
export class CatalogoComponent implements OnInit {
  servicios = signal<Servicio[]>([]);
  cargando = signal<boolean>(true);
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
    } finally {
      this.cargando.set(false);
    }
  }
}