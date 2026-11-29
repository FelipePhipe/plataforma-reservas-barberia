import { Routes } from '@angular/router';
import { CatalogoComponent } from './pages/catalogo/catalogo';
import { AccesoComponent } from './pages/acceso/acceso';
import { AdminServiciosComponent } from './pages/admin-servicios/admin-servicios';
import { ReservarComponent } from './pages/reservar/reservar';
import { MisTurnosComponent } from './pages/mis-turnos/mis-turnos';
import { AdminAgendaComponent } from './pages/admin-agenda/admin-agenda';
import { AdminBloqueosComponent } from './pages/admin-bloqueos/admin-bloqueos';
import { AdminHorarioComponent } from './pages/admin-horario/admin-horario';
import { AdminCajaComponent } from './pages/admin-caja/admin-caja';
import { adminGuard } from './guards/admin.guard';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'servicios', pathMatch: 'full' },
  { path: 'servicios', component: CatalogoComponent },
  { path: 'reservar', component: ReservarComponent },
  { path: 'mis-turnos', component: MisTurnosComponent, canActivate: [authGuard] },
  { path: 'acceso', component: AccesoComponent },
  { path: 'admin/agenda', component: AdminAgendaComponent, canActivate: [adminGuard] },
  { path: 'admin/caja', component: AdminCajaComponent, canActivate: [adminGuard] },
  { path: 'admin/bloqueos', component: AdminBloqueosComponent, canActivate: [adminGuard] },
  { path: 'admin/horario', component: AdminHorarioComponent, canActivate: [adminGuard] },
  { path: 'admin/servicios', component: AdminServiciosComponent, canActivate: [adminGuard] },
  { path: '**', redirectTo: 'servicios' },
];