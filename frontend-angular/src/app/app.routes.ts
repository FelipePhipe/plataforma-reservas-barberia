import { Routes } from '@angular/router';
import { CatalogoComponent } from './pages/catalogo/catalogo';
import { AccesoComponent } from './pages/acceso/acceso';
import { AdminServiciosComponent } from './pages/admin-servicios/admin-servicios';

export const routes: Routes = [
  { path: '', redirectTo: 'servicios', pathMatch: 'full' },
  { path: 'servicios', component: CatalogoComponent },
  { path: 'acceso', component: AccesoComponent },
  { path: 'admin/servicios', component: AdminServiciosComponent },
  { path: '**', redirectTo: 'servicios' }
];