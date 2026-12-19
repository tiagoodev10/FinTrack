import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AuthUser {
  id_user: number;
  name_user: string;
  email: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly baseUrl = `${environment.apiUrl}/api/auth`;

  constructor(private readonly http: HttpClient) {}

  get user(): AuthUser | null {
    const saved = localStorage.getItem('fintrack-user');
    return saved ? JSON.parse(saved) as AuthUser : null;
  }

  get accessToken(): string | null {
    return localStorage.getItem('fintrack-access-token');
  }

  get refreshToken(): string | null {
    return localStorage.getItem('fintrack-refresh-token');
  }

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/register`, { name, email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/login`, { email, password })
      .pipe(tap((response) => this.saveSession(response)));
  }

  startGoogleAuth(): void {
    window.location.assign(`${this.baseUrl}/google`);
  }

  exchangeGoogleCode(code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/google/exchange`, { code })
      .pipe(tap((response) => this.saveSession(response)));
  }

  refresh(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/refresh`, {
      refreshToken: this.refreshToken,
    }).pipe(tap((response) => this.saveSession(response)));
  }

  me(): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.baseUrl}/me`, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });
  }

  logout(): Observable<unknown> {
    const refreshToken = this.refreshToken;
    this.clearSession();
    return this.http.post(`${this.baseUrl}/logout`, { refreshToken });
  }

  private saveSession(response: AuthResponse): void {
    localStorage.setItem('fintrack-access-token', response.accessToken);
    localStorage.setItem('fintrack-refresh-token', response.refreshToken);
    localStorage.setItem('fintrack-user', JSON.stringify(response.user));
  }

  private clearSession(): void {
    localStorage.removeItem('fintrack-access-token');
    localStorage.removeItem('fintrack-refresh-token');
    localStorage.removeItem('fintrack-user');
  }
}
