import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { ApiService } from '../../services/api';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class LoginComponent {

  loginData = {
    email: '',
    password: ''
  };

  bloqueado: boolean = false;
  segundosRestantes: number = 0;
  intervaloReloj: any;

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  iniciarSesion() {

    if (this.bloqueado) return;

    const body = {

      email: this.loginData.email,

      contrasena: this.loginData.password

    };

    console.log(body);

    this.apiService.loginEmpresa(body)
      .subscribe({

        next: (resp: any) => {

          console.log(resp);

          alert('Login exitoso');

          localStorage.removeItem('usuario');
          localStorage.setItem(
            'empresa',
            JSON.stringify(resp)
          );

          this.router.navigate(['/dashboard']);

        },

        error: (err: any) => {

          console.error(err);

          if (err.status === 429 && err.error?.detail?.mensaje === 'Bloqueado') {
            this.bloqueado = true;
            this.segundosRestantes = err.error.detail.segundos_restantes || 60;
            this.iniciarReloj();
          } else {
            const mensaje = typeof err.error?.detail === 'string' ? err.error.detail : JSON.stringify(err.error);
            alert(mensaje);
          }

        }

      });

  }

  iniciarReloj() {
    if (this.intervaloReloj) {
      clearInterval(this.intervaloReloj);
    }
    this.intervaloReloj = setInterval(() => {
      this.segundosRestantes--;
      if (this.segundosRestantes <= 0) {
        this.bloqueado = false;
        clearInterval(this.intervaloReloj);
      }
    }, 1000);
  }

}