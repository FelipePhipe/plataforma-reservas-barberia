import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

type Campo = 'nombre' | 'telefono' | 'email' | 'password';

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
            <input id="nombre" name="nombre" type="text" [(ngModel)]="nombre" (input)="limpiarError('nombre')"
              placeholder="Ej. Mateo Tiwi" [class.invalido]="errores().nombre"
              [attr.aria-invalid]="!!errores().nombre" aria-describedby="error-nombre" />
            @if (errores().nombre) { <span id="error-nombre" class="error-campo">{{ errores().nombre }}</span> }
          </div>
          <div class="campo">
            <label for="telefono">Celular (10 dígitos)</label>
            <input id="telefono" name="telefono" type="tel" [(ngModel)]="telefono" (input)="limpiarError('telefono')"
              placeholder="0990000000" [class.invalido]="errores().telefono"
              [attr.aria-invalid]="!!errores().telefono" aria-describedby="error-telefono" />
            @if (errores().telefono) { <span id="error-telefono" class="error-campo">{{ errores().telefono }}</span> }
          </div>
        }

        <div class="campo">
          <label for="email">Correo electrónico</label>
          <input id="email" name="email" type="email" [(ngModel)]="email" (input)="limpiarError('email')"
            placeholder="cliente@ejemplo.com" [class.invalido]="errores().email"
            [attr.aria-invalid]="!!errores().email" aria-describedby="error-email" />
          @if (errores().email) { <span id="error-email" class="error-campo">{{ errores().email }}</span> }
        </div>

        <div class="campo">
          <label for="password">Contraseña (mínimo 6 caracteres)</label>
          <input id="password" name="password" type="password" [(ngModel)]="password" (input)="limpiarError('password')"
            [class.invalido]="errores().password"
            [attr.aria-invalid]="!!errores().password" aria-describedby="error-password" />
          @if (errores().password) { <span id="error-password" class="error-campo">{{ errores().password }}</span> }
        </div>

        <button type="submit" class="btn-submit" [disabled]="cargando()">
          {{ cargando() ? 'Procesando...' : modo() === 'login' ? 'Ingresar' : 'Registrarme' }}
        </button>
      </form>
    </div>
  `,
  styleUrl: './acceso.css',
})
export class AccesoComponent {
  modo = signal<'login' | 'registro'>('login');
  cargando = signal<boolean>(false);
  errorMsg = signal<string>('');
  errores = signal<Partial<Record<Campo, string>>>({});

  nombre = '';
  telefono = '';
  email = '';
  password = '';

  constructor(private authService: AuthService, private router: Router, private route: ActivatedRoute) {}

  cambiarModo(nuevo: 'login' | 'registro'): void {
    this.modo.set(nuevo);
    this.errorMsg.set('');
    this.errores.set({});
  }

  limpiarError(campo: Campo): void {
    if (this.errores()[campo]) {
      this.errores.update((e) => ({ ...e, [campo]: undefined }));
    }
  }

  private validar(): boolean {
    const e: Partial<Record<Campo, string>> = {};

    if (!this.email.trim()) {
      e.email = 'Ingresa tu correo electrónico.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      e.email = 'El correo no tiene un formato válido (ej. nombre@correo.com).';
    }

    if (!this.password) {
      e.password = 'Ingresa tu contraseña.';
    } else if (this.password.length < 6) {
      e.password = 'La contraseña debe tener al menos 6 caracteres.';
    }

    if (this.modo() === 'registro') {
      if (!this.nombre.trim()) {
        e.nombre = 'Ingresa tu nombre y apellido.';
      } else if (this.nombre.trim().length < 3) {
        e.nombre = 'El nombre debe tener al menos 3 letras.';
      }

      if (!this.telefono.trim()) {
        e.telefono = 'Ingresa tu número de celular.';
      } else if (!/^09\d{8}$/.test(this.telefono.trim())) {
        e.telefono = 'El celular debe tener 10 dígitos y empezar con 09.';
      }
    }

    this.errores.set(e);
    return Object.keys(e).length === 0;
  }

  async procesarFormulario(): Promise<void> {
    this.errorMsg.set('');
    if (!this.validar()) return;

    this.cargando.set(true);
    try {
      if (this.modo() === 'registro') {
        await this.authService.registrarCliente(this.nombre.trim(), this.telefono.trim(), this.email.trim(), this.password);
        this.irDespuesDeIngresar('/servicios');
      } else {
        const perfil = await this.authService.iniciarSesion(this.email.trim(), this.password);
        this.irDespuesDeIngresar(perfil?.rol === 'admin' ? '/admin/servicios' : '/servicios');
      }
    } catch (err: any) {
      this.errorMsg.set(this.mensajeDeFirebase(err?.code));
    } finally {
      this.cargando.set(false);
    }
  }

  private mensajeDeFirebase(codigo: string | undefined): string {
    switch (codigo) {
      case 'auth/email-already-in-use':
        return 'Ese correo ya está registrado. Inicia sesión.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Correo o contraseña incorrectos.';
      case 'auth/too-many-requests':
        return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';
      case 'auth/network-request-failed':
        return 'Sin conexión a internet. Revisa tu red.';
      default:
        return 'No se pudo completar la operación. Intenta de nuevo.';
    }
  }

  private irDespuesDeIngresar(rutaPorDefecto: string): void {
    const volver = this.route.snapshot.queryParamMap.get('volver');
    const esRutaInterna = !!volver && volver.startsWith('/') && !volver.startsWith('//');
    this.router.navigateByUrl(esRutaInterna ? volver! : rutaPorDefecto);
  }
}