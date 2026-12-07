import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AuthUser {
  id_user: number;
  name_user: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface FavoriteProduct {
  id: number;
  id_user: number;
  id_prod: number;
  product: {
    id_prod: number;
    name_products: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  register(payload: { name: string; email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/api/auth/register`, payload);
  }

  login(payload: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/api/auth/login`, payload);
  }

  getCurrentUser(token: string): Observable<AuthUser> {
    return this.http.get<AuthUser>(`${this.baseUrl}/api/auth/me`, {
      headers: this.authorization(token),
    });
  }

  getFavorites(token: string): Observable<FavoriteProduct[]> {
    return this.http.get<FavoriteProduct[]>(`${this.baseUrl}/api/favorites`, {
      headers: this.authorization(token),
    });
  }

  addFavorite(token: string, productName: string): Observable<FavoriteProduct> {
    return this.http.post<FavoriteProduct>(
      `${this.baseUrl}/api/favorites`,
      { productName },
      { headers: this.authorization(token) },
    );
  }

  removeFavorite(token: string, productId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/api/favorites/${productId}`, {
      headers: this.authorization(token),
    });
  }

  searchProducts(term: string): Observable<Record<string, unknown>> {
    return this.http.get<Record<string, unknown>>(`${this.baseUrl}/api/search?q=${encodeURIComponent(term)}`);
  }

  private authorization(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${token}` });
  }
}
