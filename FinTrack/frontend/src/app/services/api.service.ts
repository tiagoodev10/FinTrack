import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SearchProduct {
  id: string | number | null;
  title: string;
  price: string | null;
  priceValue: number | null;
  currency: 'BRL';
  isInternational: boolean;
  store: string | null;
  url: string | null;
  storeUrl: string | null;
  imageUrl: string | null;
  rating: number | null;
  reviews: number | null;
  delivery: string | null;
}

export interface SearchResponse {
  query: string;
  products: SearchProduct[];
  webResults: Array<{
    title: string;
    snippet: string;
    url: string | null;
    domain: string | null;
  }>;
  warnings: Array<{ source: string; message: string }>;
  pagination: {
    start: number;
    hasMore: boolean;
  };
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  searchProducts(term: string, category?: string): Observable<SearchResponse> {
    let params = new HttpParams().set('q', term.trim());
    if (category) {
      params = params.set('category', category);
    }
    return this.http.get<SearchResponse>(`${this.baseUrl}/api/search`, {
      params,
    });
  }

}
