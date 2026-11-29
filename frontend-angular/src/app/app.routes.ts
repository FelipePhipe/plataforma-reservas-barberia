import { Routes } from '@angular/router';
import { CatalogoComponent } from './pages/catalogo/catalogo';
import { AccesoComponent } from './pages/acceso/acceso';
import { AdminServiciosComponent } from './pages/admin-servicios/admin-servicios';
import { ReservarComponent } from './pages/reservar/reservar';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'servicios', pathMatch: 'full' },
  { path: 'servicios', component: CatalogoComponent },
  { path: 'reservar', component: ReservarComponent },
  { path: 'acceso', component: AccesoComponent },
  { path: 'admin/servicios', component: AdminServiciosComponent, canActivate: [adminGuard] },
  { path: '**', redirectTo: 'servicios' },
];