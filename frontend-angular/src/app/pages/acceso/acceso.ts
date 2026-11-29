import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-acceso',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="auth-box">
      <div class="tabs">
        <button type="button" [class.activo]="modo() === 'login'" (click)="cambiarModo('login')">Iniciar Sesión</button>
        <button type="button" [class.activo]="modo() === 'registro'" (click)="cambiarModo('registro')">Crear Cuenta</button>
      </div>

      <h2>{{ modo() === 'login' ? 'Bienvenido a F16 House Barber' : 'Registro de Cliente' }}</h2>

      @if (errorMsg()) {
        <div class="alerta-error" role="alert">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="procesarFormulario()" novalidate>
        @if (modo() === 'registro') {
          <div class="campo">
            <label for="nombre">Nombre y apellido</label>
            <input id="nombre" name="nombre" type="text" [(ngModel)]="nombre" placeholder="Ej. Mateo Tiwi" />
          </div>
          <div class="campo">
            <label for="telefono">Celular (10 dígitos)</label>
            <input id="telefono" name="telefono" type="tel" [(ngModel)]="telefono" placeholder="0990000000" />
          </div>
        }

        <div class="campo">
          <label for="email">Correo electrónico</label>
          <input id="email" name="email" type="email" [(ngModel)]="email" placeholder="cliente@ejemplo.com" />
        </div>

        <div class="campo">
          <label for="password">Contraseña (mínimo 6 caracteres)</label>
          <input id="password" name="password" type="password" [(ngModel)]="password" />
        </div>

        <button type="submit" class="btn-submit" [disabled]="cargando()">
          {{ cargando() ? 'Procesando...' : modo() === 'login' ? 'Ingresar' : 'Registrarme' }}
        </button>
      </form>
    </div>
  `,
  styles: [`
    .auth-box { max-width: 420px; margin: 20px auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff; }
    .tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 20px; }
    .tabs button { padding: 10px; border: 1.5px solid #e2e8f0; background: #f8fafc; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .tabs button.activo { background: #151515; color: #fff; border-color: #151515; }
    .campo { display: flex; flex-direction: column; margin-bottom: 14px; }
    .campo label { font-weight: 600; font-size: 0.9rem; margin-bottom: 4px; }
    .campo input { padding: 10px 12px; border: 1.5px solid #cbd5e1; border-radius: 8px; font-size: 1rem; }
    .btn-submit { width: 100%; padding: 12px; background: #c8102e; color: #fff; border: none; border-radius: 8px; font-weight: 600; font-size: 1rem; cursor: pointer; margin-top: 6px; }
    .btn-submit:disabled { opacity: 0.6; }
    .alerta-error { background: #fee2e2; color: #991b1b; padding: 10px 12px; border-radius: 8px; margin-bottom: 14px; font-size: 0.9rem; }
  `]
})
export class AccesoComponent {
  modo = signal<'login' | 'registro'>('login');
  cargando = signal<boolean>(false);
  errorMsg = signal<string>('');

  nombre = '';
  telefono = '';
  email = '';
  password = '';

  constructor(private authService: AuthService, private router: Router, private route: ActivatedRoute) {}

  cambiarModo(nuevo: 'login' | 'registro'): void {
    this.modo.set(nuevo);
    this.errorMsg.set('');
  }

  async procesarFormulario(): Promise<void> {
    this.errorMsg.set('');

    if (!this.email.trim() || !this.email.includes('@')) {
      this.errorMsg.set('Ingresa un correo electrónico válido.');
      return;
    }
    if (this.password.length < 6) {
      this.errorMsg.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (this.modo() === 'registro') {
      if (this.nombre.trim().length < 3) {
        this.errorMsg.set('Ingresa tu nombre y apellido.');
        return;
      }
      if (!/^09\d{8}$/.test(this.telefono.trim())) {
        this.errorMsg.set('El celular debe tener 10 dígitos y empezar con 09.');
        return;
      }
    }

    this.cargando.set(true);
    try {
      if (this.modo() === 'registro') {
        await this.authService.registrarCliente(this.nombre, this.telefono, this.email, this.password);
        this.irDespuesDeIngresar('/servicios');
      } else {
        const perfil = await this.authService.iniciarSesion(this.email, this.password);
        this.irDespuesDeIngresar(perfil?.rol === 'admin' ? '/admin/servicios' : '/servicios');
      }
    } catch (err: any) {
      this.errorMsg.set('Credenciales incorrectas o correo ya registrado.');
    } finally {
      this.cargando.set(false);
    }
  }

  
  private irDespuesDeIngresar(rutaPorDefecto: string): void {
    const volver = this.route.snapshot.queryParamMap.get('volver');
    const esRutaInterna = !!volver && volver.startsWith('/') && !volver.startsWith('//');
    this.router.navigateByUrl(esRutaInterna ? volver! : rutaPorDefecto);
  }
}