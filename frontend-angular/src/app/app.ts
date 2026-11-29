import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import { NEGOCIO } from './negocio.config';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="franja-barberia" aria-hidden="true"></div>
    <header class="navbar">
      <a class="marca" routerLink="/">
        <img src="img/logo-f16.png" alt="F16" width="82" height="32" />
        <span>HOUSE BARBER</span>
      </a>
      <nav aria-label="Navegación principal">
        <a routerLink="/servicios" routerLinkActive="activo">Servicios</a>
        @if (authService.usuarioActual()?.rol !== 'admin') {
          <a routerLink="/reservar" routerLinkActive="activo">Reservar</a>
        }
        @if (authService.usuarioActual()?.rol === 'cliente') {
          <a routerLink="/mis-turnos" routerLinkActive="activo">Mis turnos</a>
        }
        @if (authService.usuarioActual()?.rol === 'admin') {
          <a routerLink="/admin/agenda" routerLinkActive="activo">Agenda</a>
          <a routerLink="/admin/caja" routerLinkActive="activo">Caja</a>
          <a routerLink="/admin/bloqueos" routerLinkActive="activo">Bloqueos</a>
          <a routerLink="/admin/horario" routerLinkActive="activo">Horario</a>
          <a routerLink="/admin/servicios" routerLinkActive="activo">Catálogo</a>
        }
      </nav>
      <div class="usuario-box">
        @if (authService.usuarioActual(); as user) {
          <span>{{ user.nombre }} ({{ user.rol }})</span>
          <button type="button" class="btn-salir" (click)="salir()">Salir</button>
        } @else {
          <a class="btn-ingresar" routerLink="/acceso">Ingresar / Registro</a>
        }
      </div>
    </header>

    <main class="contenedor">
      <router-outlet />
    </main>

    <footer class="pie">
      <p><strong>F16 HOUSE BARBER</strong> · Precisión que impone estilo</p>
      <p>Macas, Morona Santiago · Lun a sáb 9:00–21:00 · Dom 9:00–17:00</p>
      <p>Pagas al terminar, en efectivo o por transferencia.</p>
      <p class="redes">
        <a [href]="negocio.mapa" target="_blank" rel="noopener">Cómo llegar</a>
        <a [href]="negocio.instagram" target="_blank" rel="noopener">Instagram</a>
        @if (negocio.whatsapp) {
          <a [href]="negocio.whatsapp" target="_blank" rel="noopener">WhatsApp</a>
        }
      </p>
    </footer>
  `,
  styleUrl: './app.css',
})
export class App {
  readonly negocio = NEGOCIO;

  constructor(public authService: AuthService, private router: Router) {}

  async salir(): Promise<void> {
    await this.authService.cerrarSesion();
    this.router.navigate(['/servicios']);
  }
}