import { Routes } from '@angular/router';

import { Inicio } from './pages/inicio/inicio';
import { NoEncontrado } from './pages/no-encontrado/no-encontrado';
import { authGuard } from './guards/auth.guard';
import { libroResolver, tituloLibroResolver } from './resolvers/libro.resolver';

export const routes: Routes = [

  {
    path: 'inicio',
    title: 'Inicio - Biblioteca',
    component: Inicio
  },

  {
    path: 'autores',
    title: 'Autores - Biblioteca',
    loadComponent: () =>
      import('./pages/autores/autores').then(m => m.Autores)
  },

  {
    path: 'libros',
    title: 'Catálogo de libros - Biblioteca',
    loadComponent: () =>
      import('./pages/libros/libros').then(m => m.Libros)
  },

  {
    path: 'libros/:id',
    title: tituloLibroResolver,
    resolve: { libro: libroResolver },
    loadComponent: () =>
      import('./pages/libros/detalle-libro/detalle-libro').then(m => m.DetalleLibro)
  },

  {
    path: 'mi-cuenta',
    loadChildren: () =>
      import('./pages/mi-cuenta/mi-cuenta.routes').then(m => m.MI_CUENTA_ROUTES)
  },

  {
    path: 'login',
    title: 'Login - Biblioteca',
    loadComponent: () =>
      import('./pages/login/login').then(m => m.Login)
  },

  {
    path: 'admin',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./pages/admin/admin.routes').then(m => m.ADMIN_ROUTES)
  },

  { path: '', redirectTo: 'inicio', pathMatch: 'full' },

  {
    path: '**',
    title: 'Página no encontrada - Biblioteca',
    component: NoEncontrado
  }

];
