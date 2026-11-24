import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibrosService } from '../../../services/libros.service';

@Component({
  selector: 'app-gestion-libros',
  imports: [RouterLink],
  templateUrl: './gestion-libros.html',
  styleUrl: './gestion-libros.css'
})
export class GestionLibros {

  private librosService = inject(LibrosService);

  libros = this.librosService.obtenerTodos();
}
