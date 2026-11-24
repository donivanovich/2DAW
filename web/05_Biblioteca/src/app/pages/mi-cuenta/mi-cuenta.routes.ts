import { Routes } from '@angular/router';

export const MI_CUENTA_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./mi-cuenta').then(m => m.MiCuenta),
    children: [
      { path: '', redirectTo: 'perfil', pathMatch: 'full' },
      {
        path: 'perfil',
        title: 'Mi perfil - Biblioteca',
        loadComponent: () => import('./perfil/perfil').then(m => m.Perfil)
      },
      {
        path: 'prestamos',
        title: 'Mis préstamos - Biblioteca',
        loadComponent: () => import('./prestamos/prestamos').then(m => m.Prestamos)
      }
    ]
  }
];
