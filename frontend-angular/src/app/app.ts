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
  styles: [`
    .franja-barberia { height: 8px; background: repeating-linear-gradient(-45deg, #c8102e 0 14px, #fff 14px 28px, #1f4e9c 28px 42px, #fff 42px 56px); }
    .navbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 24px; border-bottom: 1px solid #e2e8f0; background: #fff; }
    .marca { font-weight: 800; font-size: 1.25rem; color: #151515; text-decoration: none; letter-spacing: -0.02em; }
    nav { display: flex; gap: 8px; }
    nav a { padding: 8px 14px; border-radius: 6px; text-decoration: none; color: #334155; font-weight: 600; }
    nav a.activo { background: #151515; color: #fff; }
    .usuario-box { display: flex; align-items: center; gap: 10px; font-size: 0.9rem; }
    .btn-ingresar { background: #c8102e; color: #fff; padding: 8px 14px; border-radius: 6px; text-decoration: none; font-weight: 600; }
    .btn-salir { background: #e2e8f0; border: none; padding: 6px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; }
    .contenedor { max-width: 1050px; margin: 24px auto; padding: 0 16px 40px; }
  `]
})
export class App {
  constructor(public authService: AuthService, private router: Router) {}

  async salir(): Promise<void> {
    await this.authService.cerrarSesion();
    this.router.navigate(['/servicios']);
  }
}