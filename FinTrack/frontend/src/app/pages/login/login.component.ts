import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrls: [
    './login.component.css',
    './login-responsive.css',
  ],
})
export class LoginComponent implements OnInit {
  name = '';
  email = '';
  password = '';
  remember = false;
  showPassword = false;
  isRegister = false;
  loading = false;
  error = '';

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.isRegister = this.router.url === '/register';
    if (this.auth.accessToken) {
      void this.router.navigateByUrl('/search');
    }
  }

  toggleMode(): void {
    this.isRegister = !this.isRegister;
    this.error = '';
  }

  submit(): void {
    this.loading = true;
    this.error = '';
    const request = this.isRegister
      ? this.auth.register(this.name.trim(), this.email.trim(), this.password)
      : this.auth.login(this.email.trim(), this.password);
    request.subscribe({
      next: () => this.router.navigateByUrl('/search'),
      error: (error: unknown) => {
        this.loading = false;
        this.error = error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
          ? error.error.message
          : this.isRegister ? 'Não foi possível criar a conta.' : 'Não foi possível entrar.';
      },
    });
  }

  continueWithGoogle(): void {
    this.loading = true;
    this.error = '';
    this.auth.startGoogleAuth();
  }
}
