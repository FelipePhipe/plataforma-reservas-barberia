import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ServicioService } from '../../services/servicio.service';
import { Servicio, CategoriaServicio, CATEGORIAS_SERVICIO } from '../../models/servicio.model';

type CampoServicio = 'nombre' | 'descripcion' | 'duracionMin' | 'precio';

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
          <div class="alerta" [class.error]="esError()" [attr.role]="esError() ? 'alert' : 'status'">{{ mensaje() }}</div>
        }

        <form (ngSubmit)="guardar()" novalidate>
          <div class="campo">
            <label for="sNom">Nombre</label>
            <input id="sNom" name="nombre" [(ngModel)]="nombre" (input)="limpiarError('nombre')"
              placeholder="Ej. Corte degradado" [class.invalido]="errores().nombre"
              [attr.aria-invalid]="!!errores().nombre" aria-describedby="err-nombre" />
            @if (errores().nombre) { <span id="err-nombre" class="error-campo">{{ errores().nombre }}</span> }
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
            <label for="sDesc">Descripción (opcional)</label>
            <input id="sDesc" name="descripcion" [(ngModel)]="descripcion" (input)="limpiarError('descripcion')"
              [class.invalido]="errores().descripcion"
              [attr.aria-invalid]="!!errores().descripcion" aria-describedby="err-descripcion" />
            @if (errores().descripcion) { <span id="err-descripcion" class="error-campo">{{ errores().descripcion }}</span> }
          </div>

          <div class="doble">
            <div class="campo">
              <label for="sDur">Duración (min)</label>
              <input id="sDur" name="duracion" type="number" step="5" min="5" max="240" [(ngModel)]="duracionMin"
                (input)="limpiarError('duracionMin')" [class.invalido]="errores().duracionMin"
                [attr.aria-invalid]="!!errores().duracionMin" aria-describedby="err-duracion" />
              @if (errores().duracionMin) { <span id="err-duracion" class="error-campo">{{ errores().duracionMin }}</span> }
            </div>
            <div class="campo">
              <label for="sPre">Precio ($)</label>
              <input id="sPre" name="precio" type="number" step="0.5" min="0" max="200" [(ngModel)]="precio"
                (input)="limpiarError('precio')" [class.invalido]="errores().precio"
                [attr.aria-invalid]="!!errores().precio" aria-describedby="err-precio" />
              @if (errores().precio) { <span id="err-precio" class="error-campo">{{ errores().precio }}</span> }
            </div>
          </div>

          <div class="acciones">
            <button type="submit" class="btn-primario" [disabled]="guardando()">
              {{ guardando() ? 'Guardando...' : idEditando() ? 'Actualizar' : 'Guardar Servicio' }}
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
                  <td>{{ s.precioDesde ? 'desde ' : '' }}\${{ s.precio.toFixed(2) }}</td>
                  <td>
                    <span class="estado-pill" [class.oculto]="!s.activo">
                      {{ s.activo ? 'Visible' : 'Oculto' }}
                    </span>
                  </td>
                  <td class="btns">
                    <button type="button" class="btn-sm" (click)="editar(s)">Editar</button>
                    <button type="button" class="btn-sm" (click)="alternarEstado(s)" [disabled]="guardando()">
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
  styleUrl: './admin-servicios.css',
})
export class AdminServiciosComponent implements OnInit {
  servicios = signal<Servicio[]>([]);
  guardando = signal<boolean>(false);
  mensaje = signal<string>('');
  esError = signal<boolean>(false);
  idEditando = signal<string | null>(null);
  errores = signal<Partial<Record<CampoServicio, string>>>({});

  nombre = '';
  categorias = CATEGORIAS_SERVICIO;
  categoria: CategoriaServicio = 'Cortes';
  descripcion = '';
  duracionMin: number | null = 30;
  precio: number | null = 5;

  constructor(private servicioService: ServicioService) {}

  async ngOnInit(): Promise<void> {
    try {
      await this.cargar();
    } catch {
      this.avisar('No se pudo cargar el catálogo. Revisa tu conexión.', true);
    }
  }

  async cargar(): Promise<void> {
    this.servicios.set(await this.servicioService.obtenerServicios());
  }

  async cargarDatosBase(): Promise<void> {
    this.guardando.set(true);
    try {
      await this.servicioService.poblarCatalogoInicial();
      await this.cargar();
      this.avisar('Servicios base de F16 House Barber y perfil de Jonathan cargados en Firestore.');
    } catch {
      this.avisar('No se pudieron cargar los servicios base. Intenta de nuevo.', true);
    } finally {
      this.guardando.set(false);
    }
  }

  limpiarError(campo: CampoServicio): void {
    if (this.errores()[campo]) {
      this.errores.update((e) => ({ ...e, [campo]: undefined }));
    }
  }

  
  private validar(): boolean {
    const e: Partial<Record<CampoServicio, string>> = {};
    const nombre = this.nombre.trim();

    if (!nombre) {
      e.nombre = 'Ingresa el nombre del servicio.';
    } else if (nombre.length < 3 || nombre.length > 60) {
      e.nombre = 'El nombre debe tener entre 3 y 60 caracteres.';
    } else if (
      this.servicios().some(
        (s) => s.id !== this.idEditando() && s.nombre.trim().toLowerCase() === nombre.toLowerCase()
      )
    ) {
      e.nombre = 'Ya existe un servicio con ese nombre.';
    }

    if (this.descripcion.trim().length > 150) {
      e.descripcion = 'La descripción puede tener máximo 150 caracteres.';
    }

    const dur = this.duracionMin;
    if (dur === null || dur === undefined || String(dur) === '') {
      e.duracionMin = 'Ingresa la duración.';
    } else if (!Number.isInteger(Number(dur)) || dur < 5 || dur > 240 || dur % 5 !== 0) {
      e.duracionMin = 'Entre 5 y 240 minutos, en múltiplos de 5.';
    }

    const pre = this.precio;
    if (pre === null || pre === undefined || String(pre) === '') {
      e.precio = 'Ingresa el precio.';
    } else if (pre < 0 || pre > 200) {
      e.precio = 'El precio debe estar entre $0 y $200.';
    }

    this.errores.set(e);
    return Object.keys(e).length === 0;
  }

  async guardar(): Promise<void> {
    this.mensaje.set('');
    if (!this.validar()) return;

    this.guardando.set(true);
    try {
      const datos = {
        nombre: this.nombre.trim(),
        categoria: this.categoria,
        descripcion: this.descripcion.trim(),
        duracionMin: Number(this.duracionMin),
        precio: Number(this.precio),
      };

      const id = this.idEditando();
      if (id) {
        // Al editar NO se cambia "activo": un servicio oculto sigue oculto
        await this.servicioService.actualizarServicio(id, datos);
        this.avisar('Servicio actualizado. Las reservas previas conservan su duración original.');
      } else {
        await this.servicioService.crearServicio({ ...datos, activo: true });
        this.avisar('Servicio agregado al catálogo.');
      }
      this.limpiar();
      await this.cargar();
    } catch {
      this.avisar('No se pudo guardar el servicio. Revisa tu conexión e intenta de nuevo.', true);
    } finally {
      this.guardando.set(false);
    }
  }

  editar(s: Servicio): void {
    this.idEditando.set(s.id || null);
    this.errores.set({});
    this.mensaje.set('');
    this.nombre = s.nombre;
    this.categoria = s.categoria;
    this.descripcion = s.descripcion;
    this.duracionMin = s.duracionMin;
    this.precio = s.precio;
  }

  async alternarEstado(s: Servicio): Promise<void> {
    if (!s.id) return;
    this.guardando.set(true);
    try {
      await this.servicioService.actualizarServicio(s.id, { activo: !s.activo });
      this.avisar(s.activo ? 'Servicio oculto del catálogo (historial conservado).' : 'Servicio visible nuevamente.');
      await this.cargar();
    } catch {
      this.avisar('No se pudo cambiar el estado del servicio.', true);
    } finally {
      this.guardando.set(false);
    }
  }

  limpiar(): void {
    this.idEditando.set(null);
    this.errores.set({});
    this.nombre = '';
    this.categoria = 'Cortes';
    this.descripcion = '';
    this.duracionMin = 30;
    this.precio = 5;
  }

  private avisar(texto: string, error = false): void {
    this.mensaje.set(texto);
    this.esError.set(error);
  }
}