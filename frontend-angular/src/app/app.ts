import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="franja-barberia" aria-hidden="true"></div>
    <header class="navbar">
      <a class="marca" routerLink="/servicios">F16 HOUSE BARBER</a>
      <nav aria-label="Navegación principal">
        <a routerLink="/servicios" routerLinkActive="activo">Servicios</a>
        <a routerLink="/reservar" routerLinkActive="activo">Reservar</a>
        @if (authService.usuarioActual()?.rol === 'cliente') {
          <a routerLink="/mis-turnos" routerLinkActive="activo">Mis turnos</a>
        }
        @if (authService.usuarioActual()?.rol === 'admin') {
          <a routerLink="/admin/servicios" routerLinkActive="activo">Administrar Servicios</a>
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
  `,
  styleUrl: './app.css',
})
export class App {
  constructor(public authService: AuthService, private router: Router) {}

  async salir(): Promise<void> {
    await this.authService.cerrarSesion();
    this.router.navigate(['/servicios']);
  }
}