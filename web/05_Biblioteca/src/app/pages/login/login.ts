import { Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  authService = inject(AuthService);
  private router = inject(Router);

  returnUrl = input<string>();

  iniciarSesion() {
    this.authService.login();
    const destino = this.returnUrl() || '/admin';
    this.router.navigateByUrl(destino);
  }

  cerrarSesion() {
    this.authService.logout();
  }
}
