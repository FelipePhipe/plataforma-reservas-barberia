import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';


export const adminGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  await authService.sesionLista;

  if (authService.usuarioActual()?.rol === 'admin') {
    return true;
  }
  return router.createUrlTree(['/servicios']);
};