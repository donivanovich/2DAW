import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  estaAutenticado = signal(false);

  login() {
    this.estaAutenticado.set(true);
  }

  logout() {
    this.estaAutenticado.set(false);
  }
}
