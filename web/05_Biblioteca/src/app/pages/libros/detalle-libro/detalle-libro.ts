import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Libro, LibrosService } from '../../../services/libros.service';

@Component({
  selector: 'app-detalle-libro',
  imports: [RouterLink],
  templateUrl: './detalle-libro.html',
  styleUrl: './detalle-libro.css'
})
export class DetalleLibro {

  libro = input<Libro>();

  private librosService = inject(LibrosService);
  private router = inject(Router);

  siguienteLibro() {
    const actual = this.libro();
    if (!actual) return;

    const siguienteId = this.librosService.idSiguiente(actual.id);

    this.router.navigate(['/libros', siguienteId]);
  }

  irAMiCuenta() {
    this.router.navigateByUrl('/mi-cuenta');
  }
}
