import { Routes } from '@angular/router';
import { cambiosSinGuardarGuard } from '../../guards/cambios-sin-guardar.guard';
import { libroResolver } from '../../resolvers/libro.resolver';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./admin').then(m => m.Admin),
    children: [
      { path: '', redirectTo: 'libros', pathMatch: 'full' },
      {
        path: 'libros',
        title: 'Admin: Gestión de libros - Biblioteca',
        loadComponent: () =>
          import('./gestion-libros/gestion-libros').then(m => m.GestionLibros)
      },
      {
        path: 'editar/:id',
        title: 'Admin: Editar libro - Biblioteca',
        resolve: { libro: libroResolver },
        canDeactivate: [cambiosSinGuardarGuard],
        loadComponent: () =>
          import('./editar-libro/editar-libro').then(m => m.EditarLibro)
      }
    ]
  }
];
