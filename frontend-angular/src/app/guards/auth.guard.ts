import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';


export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.sesionLista;

  if (authService.usuarioActual()) {
    return true;
  }
  return router.createUrlTree(['/acceso'], { queryParams: { volver: state.url } });
};