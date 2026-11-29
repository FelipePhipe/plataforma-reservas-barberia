import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ServicioService } from '../../services/servicio.service';
import { Servicio, CategoriaServicio, CATEGORIAS_SERVICIO } from '../../models/servicio.model';

@Component({
  selector: 'app-admin-servicios',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="header-admin">
      <h1>Gestión de Servicios (Dueño)</h1>
      @if (servicios().length === 0) {
        <button type="button" class="btn-semilla" (click)="cargarDatosBase()" [disabled]="guardando()">
          Cargar servicios base de F16 House Barber
        </button>
      }
    </div>

    <div class="layout-admin">
      <section class="card">
        <h2>{{ idEditando() ? 'Editar Servicio' : 'Nuevo Servicio' }}</h2>

        @if (mensaje()) {
          <div class="alerta">{{ mensaje() }}</div>
        }

        <form (ngSubmit)="guardar()" novalidate>
          <div class="campo">
            <label for="sNom">Nombre</label>
            <input id="sNom" name="nombre" [(ngModel)]="nombre" placeholder="Ej. Corte degradado" />
          </div>

          <div class="campo">
            <label for="sCat">Categoría</label>
            <select id="sCat" name="categoria" [(ngModel)]="categoria">
              @for (cat of categorias; track cat) {
                <option [value]="cat">{{ cat }}</option>
              }
            </select>
          </div>

          <div class="campo">
            <label for="sDesc">Descripción</label>
            <input id="sDesc" name="descripcion" [(ngModel)]="descripcion" />
          </div>

          <div class="doble">
            <div class="campo">
              <label for="sDur">Duración (min)</label>
              <input id="sDur" name="duracion" type="number" step="5" min="5" [(ngModel)]="duracionMin" />
            </div>
            <div class="campo">
              <label for="sPre">Precio ($)</label>
              <input id="sPre" name="precio" type="number" step="0.5" min="0" [(ngModel)]="precio" />
            </div>
          </div>

          <div class="acciones">
            <button type="submit" class="btn-primario" [disabled]="guardando()">
              {{ idEditando() ? 'Actualizar' : 'Guardar Servicio' }}
            </button>
            @if (idEditando()) {
              <button type="button" class="btn-sec" (click)="limpiar()">Cancelar</button>
            }
          </div>
        </form>
      </section>

      <section class="card">
        <h2>Catálogo Registrado ({{ servicios().length }})</h2>
        <div class="tabla-wrap">
          <table>
            <thead>
              <tr>
                <th>Servicio</th>
                <th>Duración</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (s of servicios(); track s.id) {
                <tr>
                  <td><strong>{{ s.nombre }}</strong><br><small>{{ s.categoria }}</small></td>
                  <td>{{ s.duracionMin }} min</td>
                  <td>\${{ s.precio.toFixed(2) }}</td>
                  <td>
                    <span class="estado-pill" [class.oculto]="!s.activo">
                      {{ s.activo ? 'Visible' : 'Oculto' }}
                    </span>
                  </td>
                  <td class="btns">
                    <button type="button" class="btn-sm" (click)="editar(s)">Editar</button>
                    <button type="button" class="btn-sm" (click)="alternarEstado(s)">
                      {{ s.activo ? 'Ocultar' : 'Mostrar' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .header-admin { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
    .btn-semilla { background: #1f4e9c; color: #fff; border: none; padding: 10px 16px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .layout-admin { display: grid; grid-template-columns: 340px 1fr; gap: 20px; align-items: start; }
    @media (max-width: 850px) { .layout-admin { grid-template-columns: 1fr; } }
    .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px; background: #fff; }
    .campo { display: flex; flex-direction: column; margin-bottom: 12px; min-width: 0; }
    .campo label { font-weight: 600; font-size: 0.88rem; margin-bottom: 4px; }
    .campo input, .campo select { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1.5px solid #cbd5e1; border-radius: 6px; }
    .doble { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .acciones { display: flex; gap: 8px; }
    .btn-primario { flex: 1; background: #151515; color: #fff; border: none; padding: 10px; border-radius: 6px; font-weight: 600; cursor: pointer; }
    .btn-sec { background: #64748b; color: #fff; border: none; padding: 10px; border-radius: 6px; cursor: pointer; }
    .alerta { background: #f1f5f9; border-left: 4px solid #1f4e9c; padding: 10px; margin-bottom: 12px; font-size: 0.88rem; }
    .tabla-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #e2e8f0; }
    .estado-pill { background: #dcfce7; color: #166534; padding: 3px 8px; border-radius: 999px; font-size: 0.78rem; font-weight: 600; }
    .estado-pill.oculto { background: #f1f5f9; color: #64748b; }
    .btns { display: flex; gap: 6px; }
    .btn-sm { padding: 5px 10px; border: 1px solid #cbd5e1; background: #fff; border-radius: 6px; cursor: pointer; font-size: 0.82rem; }
  `]
})
export class AdminServiciosComponent implements OnInit {
  servicios = signal<Servicio[]>([]);
  guardando = signal<boolean>(false);
  mensaje = signal<string>('');
  idEditando = signal<string | null>(null);

  nombre = '';
  categorias = CATEGORIAS_SERVICIO;
  categoria: CategoriaServicio = 'Cortes';
  descripcion = '';
  duracionMin: number | null = 30;
  precio: number | null = 5;

  constructor(private servicioService: ServicioService) {}

  async ngOnInit(): Promise<void> {
    await this.cargar();
  }

  async cargar(): Promise<void> {
    this.servicios.set(await this.servicioService.obtenerServicios());
  }

  async cargarDatosBase(): Promise<void> {
    this.guardando.set(true);
    try {
      await this.servicioService.poblarCatalogoInicial();
      await this.cargar();
      this.mensaje.set('Servicios base de F16 House Barber y perfil de Jonathan cargados en Firestore.');
    } finally {
      this.guardando.set(false);
    }
  }

  async guardar(): Promise<void> {
    if (!this.nombre.trim() || !this.duracionMin || this.duracionMin < 5 || this.precio === null || this.precio < 0) {
      this.mensaje.set('Verifica que el nombre, duración (>= 5 min) y precio (>= 0) sean válidos.');
      return;
    }

    this.guardando.set(true);
    try {
      const datos: Omit<Servicio, 'id'> = {
        nombre: this.nombre.trim(),
        categoria: this.categoria,
        descripcion: this.descripcion.trim(),
        duracionMin: Number(this.duracionMin),
        precio: Number(this.precio),
        activo: true
      };

      const id = this.idEditando();
      if (id) {
        await this.servicioService.actualizarServicio(id, datos);
        this.mensaje.set('Servicio actualizado. Las reservas previas conservan su duración original.');
      } else {
        await this.servicioService.crearServicio(datos);
        this.mensaje.set('Servicio agregado al catálogo.');
      }
      this.limpiar();
      await this.cargar();
    } finally {
      this.guardando.set(false);
    }
  }

  editar(s: Servicio): void {
    this.idEditando.set(s.id || null);
    this.nombre = s.nombre;
    this.categoria = s.categoria;
    this.descripcion = s.descripcion;
    this.duracionMin = s.duracionMin;
    this.precio = s.precio;
  }

  async alternarEstado(s: Servicio): Promise<void> {
    if (!s.id) return;
    await this.servicioService.actualizarServicio(s.id, { activo: !s.activo });
    this.mensaje.set(s.activo ? 'Servicio oculto del catálogo (historial conservado).' : 'Servicio visible nuevamente.');
    await this.cargar();
  }

  limpiar(): void {
    this.idEditando.set(null);
    this.nombre = '';
    this.categoria = 'Cortes';
    this.descripcion = '';
    this.duracionMin = 30;
    this.precio = 5;
  }
}