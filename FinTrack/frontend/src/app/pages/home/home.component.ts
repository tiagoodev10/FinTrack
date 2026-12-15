import { ChangeDetectorRef, Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, SearchProduct } from '../../services/api.service';
import { AuthService, AuthUser } from '../../services/auth.service';

type Theme = 'dark' | 'light';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styles: [`
  `],
})
export class HomeComponent {
  query = '';
  productName = '';
  theme: Theme = 'dark';
  searchError = false;
  searchLoading = false;
  searchApiError = '';
  searchApiWarning = '';
  searchProducts: SearchProduct[] = [];
  hasSearched = false;
  private searchRequestId = 0;

  get currentUser(): AuthUser | null {
    return this.auth.user;
  }

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    const savedTheme = typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem('fintrack-theme');
    this.setTheme(savedTheme === 'light' ? 'light' : 'dark');
  }

  logout(): void {
    this.auth.logout().subscribe({
      complete: () => this.changeDetector.markForCheck(),
    });
  }

  get offers(): SearchProduct[] {
    return [...this.searchProducts].sort((first, second) => {
      if (first.priceValue === null) return 1;
      if (second.priceValue === null) return -1;
      return first.priceValue - second.priceValue;
    });
  }

  get pricedOffers(): SearchProduct[] {
    return this.offers.filter((offer) => offer.priceValue !== null);
  }

  get bestOffer(): SearchProduct | null {
    return this.pricedOffers[0] ?? null;
  }

  get lowestPrice(): number | null {
    return this.bestOffer?.priceValue ?? null;
  }

  get highestPrice(): number | null {
    return this.pricedOffers[this.pricedOffers.length - 1]?.priceValue ?? null;
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price);
  }

  displayPrice(product: SearchProduct): string {
    return product.priceValue === null
      ? product.price ?? 'Preço indisponível'
      : this.formatPrice(product.priceValue);
  }

  barHeight(offer: SearchProduct): number {
    if (offer.priceValue === null || this.lowestPrice === null || this.highestPrice === null) {
      return 38;
    }
    const range = this.highestPrice - this.lowestPrice;
    const ratio = range === 0 ? 1 : (offer.priceValue - this.lowestPrice) / range;
    return 38 + ratio * 54;
  }

  offerDescription(offer: SearchProduct): string {
    const isLowest = offer.priceValue !== null && offer.priceValue === this.lowestPrice;
    const isHighest = offer.priceValue !== null && offer.priceValue === this.highestPrice;
    const label = isLowest && isHighest && this.pricedOffers.length > 1
      ? 'menor e maior preço'
      : isLowest
        ? 'menor preço'
        : isHighest
          ? 'maior preço'
          : '';

    const price = offer.priceValue === null ? offer.price ?? 'preço indisponível' : this.formatPrice(offer.priceValue);
    return `${offer.store ?? 'Loja não informada'}: ${price}${label ? `, ${label}` : ''}`;
  }

  searchProduct(): void {
    const term = this.query.trim();
    if (!term) {
      this.searchError = true;
      return;
    }

    this.productName = term;
    this.query = term;
    this.searchError = false;
    this.searchApiError = '';
    this.searchApiWarning = '';
    this.searchProducts = [];
    this.hasSearched = true;
    this.searchLoading = true;
    const requestId = ++this.searchRequestId;
    this.api.searchProducts(term).subscribe({
      next: (result) => {
        if (requestId !== this.searchRequestId) {
          return;
        }
        this.searchProducts = result.products;
        if (result.products.length && result.warnings.length) {
          this.searchApiWarning = 'Ofertas carregadas; a pesquisa complementar do Google está indisponível.';
        }
        if (result.products.length) {
          this.productName = result.query;
        }
        if (!result.products.length && result.warnings.length) {
          this.searchApiError = 'A pesquisa de produtos está temporariamente indisponível.';
        }
        this.searchLoading = false;
        this.changeDetector.markForCheck();
      },
      error: (error: unknown) => {
        if (requestId !== this.searchRequestId) {
          return;
        }
        this.searchApiError = this.errorMessage(error, 'Não foi possível carregar os resultados da pesquisa.');
        this.searchLoading = false;
        this.changeDetector.markForCheck();
      },
    });

    if (window.matchMedia('(max-width: 680px)').matches) {
      document.querySelector('#comparacao')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  searchFor(term: string): void {
    this.query = term;
    this.searchProduct();
  }

  toggleTheme(): void {
    this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('fintrack-theme', this.theme);
    }
  }

  showImageFallback(event: Event): void {
    const image = event.currentTarget;
    if (!(image instanceof HTMLImageElement)) {
      return;
    }
    image.hidden = true;
    const fallback = image.nextElementSibling;
    if (fallback instanceof HTMLElement) {
      fallback.hidden = false;
    }
  }

  private errorMessage(error: unknown, fallback: string): string {
    return error instanceof HttpErrorResponse
      && typeof error.error?.message === 'string'
      ? error.error.message
      : fallback;
  }

  private setTheme(theme: Theme): void {
    this.theme = theme;
    document.documentElement.dataset['theme'] = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content',
      theme === 'dark' ? '#101712' : '#f6f8f5',
    );
  }
}
