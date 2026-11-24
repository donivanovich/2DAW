import { Component, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Libro, LibrosService } from '../../../services/libros.service';

@Component({
  selector: 'app-editar-libro',
  imports: [FormsModule, RouterLink],
  templateUrl: './editar-libro.html',
  styleUrl: './editar-libro.css'
})
export class EditarLibro {

  libro = input<Libro>();

  private librosService = inject(LibrosService);
  private router = inject(Router);

  tituloEditado = linkedSignal(() => this.libro()?.titulo ?? '');

  tieneCambiosSinGuardar(): boolean {
    const actual = this.libro();
    return !!actual && this.tituloEditado().trim() !== actual.titulo;
  }

  guardar() {
    const actual = this.libro();
    const nuevoTitulo = this.tituloEditado().trim();

    if (!actual || !nuevoTitulo) return;

    this.librosService.actualizarTitulo(actual.id, nuevoTitulo);
    this.tituloEditado.set(nuevoTitulo);
    this.router.navigate(['/libros', actual.id]);
  }
}
