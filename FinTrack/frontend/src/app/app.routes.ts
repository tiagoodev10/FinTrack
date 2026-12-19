import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './services/auth.service';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { GoogleCallbackComponent } from './pages/login/google-callback.component';

const authenticatedOnly: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.accessToken ? true : router.createUrlTree(['/']);
};

export const routes: Routes = [
  { path: '', component: LoginComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: LoginComponent },
  { path: 'auth/google/callback', component: GoogleCallbackComponent },
  { path: 'search', component: HomeComponent, canActivate: [authenticatedOnly] },
  { path: '**', redirectTo: '' },
];
