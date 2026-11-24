import { CanDeactivateFn } from '@angular/router';
import { EditarLibro } from '../pages/admin/editar-libro/editar-libro';

export const cambiosSinGuardarGuard: CanDeactivateFn<EditarLibro> = (component) => {
  if (component.tieneCambiosSinGuardar()) {
    return confirm('Tienes cambios sin guardar. ¿Seguro que quieres salir?');
  }

  return true;
};
