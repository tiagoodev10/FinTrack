import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, AuthResponse, AuthUser, FavoriteProduct } from '../../services/api.service';

type Theme = 'dark' | 'light';

interface Store {
  name: string;
  shortName: string;
  logo: string;
  logoBg: string;
  logoInk: string;
  color: string;
  delivery: string;
  rating: string;
  stock: string;
}

interface ProductProfile {
  match: string[];
  name: string;
  icon: string;
  prices: number[];
}

interface Offer {
  store: Store;
  price: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styles: [`
    .account-actions { display: flex; gap: .5rem; align-items: center; }
    .account-panel, .favorites-panel {
      position: fixed; z-index: 20; top: 5rem; right: 1rem; width: min(24rem, calc(100vw - 2rem));
      padding: 1.25rem; border: 1px solid #536456; border-radius: .75rem; background: #18221b;
      color: #f4f7f2; box-shadow: 0 1rem 3rem #0005;
    }
    .account-panel h2, .favorites-panel h2 { margin: 0 0 1rem; }
    .account-panel form { display: grid; gap: .75rem; }
    .account-panel label { display: grid; gap: .25rem; }
    .account-panel input { padding: .65rem; border: 1px solid #718174; border-radius: .4rem; }
    .panel-actions, .favorite-entry { display: flex; justify-content: space-between; gap: .5rem; align-items: center; }
    .panel-error { color: #ffaaa0; }
    .favorite-toggle { margin-left: .5rem; }
    @media (max-width: 600px) {
      .account-panel, .favorites-panel { top: auto; right: .5rem; bottom: 1rem; width: calc(100vw - 1rem); }
    }
  `],
})
export class HomeComponent {
  private readonly stores: Store[] = [
    { name: 'Assaí Atacadista', shortName: 'Assaí', logo: 'A', logoBg: '#f5b828', logoInk: '#1b2b1d', color: '#188c57', delivery: 'Retirada hoje', rating: '4,8', stock: 'Em estoque' },
    { name: 'Carrefour', shortName: 'Carrefour', logo: 'C', logoBg: '#075fb7', logoInk: '#fff', color: '#2474c7', delivery: 'Entrega amanhã', rating: '4,7', stock: 'Em estoque' },
    { name: 'Atacadão', shortName: 'Atacadão', logo: 'AT', logoBg: '#e07043', logoInk: '#fff', color: '#e07043', delivery: 'Retirada hoje', rating: '4,6', stock: 'Em estoque' },
    { name: 'Pão de Açúcar', shortName: 'Pão de Açúcar', logo: 'P', logoBg: '#74429b', logoInk: '#fff', color: '#728d42', delivery: 'Entrega em 2 dias', rating: '4,8', stock: 'Em estoque' },
  ];

  private readonly productProfiles: ProductProfile[] = [
    { match: ['leite'], name: 'Leite integral', icon: '🥛', prices: [5.79, 6.29, 6.49, 6.89] },
    { match: ['arroz'], name: 'Arroz', icon: '🍚', prices: [27.9, 29.49, 30.9, 32.5] },
    { match: ['cafe'], name: 'Café', icon: '☕', prices: [21.49, 23.9, 24.5, 26.9] },
    { match: ['azeite'], name: 'Azeite', icon: '🫒', prices: [32.9, 35.49, 36.9, 39.9] },
    { match: ['oleo'], name: 'Óleo', icon: '🫗', prices: [7.49, 7.99, 8.29, 8.79] },
    { match: ['banana'], name: 'Banana', icon: '🍌', prices: [4.99, 5.49, 5.79, 6.29] },
    { match: ['feijao'], name: 'Feijão', icon: '🫘', prices: [7.9, 8.49, 8.99, 9.49] },
    { match: ['acucar'], name: 'Açúcar', icon: '🍚', prices: [4.29, 4.69, 4.99, 5.29] },
  ];

  query = 'Leite integral';
  productName = 'Leite integral';
  productIcon = '🥛';
  offers = this.createOffers(this.query);
  theme: Theme = 'dark';
  searchError = false;
  toastMessage = '';
  authUser: AuthUser | null = null;
  authOpen = false;
  favoritesOpen = false;
  authMode: 'login' | 'register' = 'login';
  authName = '';
  authEmail = '';
  authPassword = '';
  authError = '';
  authSubmitting = false;
  favoriteProducts: FavoriteProduct[] = [];
  private authToken: string | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly api: ApiService) {
    const savedTheme = typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem('fintrack-theme');
    this.setTheme(savedTheme === 'light' ? 'light' : 'dark');

    this.authToken = typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem('fintrack-token');
    if (this.authToken) {
      this.api.getCurrentUser(this.authToken).subscribe({
        next: (user) => {
          this.authUser = user;
          this.loadFavorites();
        },
        error: () => this.logout(false),
      });
    }
  }

  get currentFavorite(): FavoriteProduct | undefined {
    const name = this.normalize(this.productName);
    return this.favoriteProducts.find((favorite) =>
      this.normalize(favorite.product.name_products) === name,
    );
  }

  get bestOffer(): Offer {
    return this.offers[0];
  }

  get lowestPrice(): number {
    return this.bestOffer.price;
  }

  get highestPrice(): number {
    return this.offers[this.offers.length - 1].price;
  }

  get savingsPercent(): number {
    return Math.round(((this.highestPrice - this.lowestPrice) / this.highestPrice) * 100);
  }

  formatPrice(price: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(price);
  }

  barHeight(offer: Offer): number {
    const range = this.highestPrice - this.lowestPrice;
    const ratio = range === 0 ? 1 : (offer.price - this.lowestPrice) / range;
    return 38 + ratio * 54;
  }

  offerDescription(offer: Offer): string {
    const isLowest = offer.price === this.lowestPrice;
    const isHighest = offer.price === this.highestPrice;
    const label = isLowest && isHighest
      ? 'menor e maior preço'
      : isLowest
        ? 'menor preço'
        : isHighest
          ? 'maior preço'
          : '';

    return `${offer.store.name}: ${this.formatPrice(offer.price)}${label ? `, ${label}` : ''}`;
  }

  searchProduct(): void {
    const term = this.query.trim();
    if (!term) {
      this.searchError = true;
      return;
    }

    const normalizedTerm = this.normalize(term);
    const profile = this.productProfiles.find((item) =>
      item.match.some((word) => normalizedTerm.includes(word)),
    );

    this.productName = profile?.name ?? term;
    this.productIcon = profile?.icon ?? '🛍️';
    this.offers = this.createOffers(this.productName, profile);
    this.query = term;
    this.searchError = false;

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

  showOfferNotice(): void {
    this.showToast('Os links das lojas serão conectados na próxima etapa.');
  }

  openAuth(mode: 'login' | 'register' = 'login'): void {
    this.authMode = mode;
    this.authError = '';
    this.authOpen = true;
    this.favoritesOpen = false;
  }

  submitAuth(): void {
    this.authError = '';
    this.authSubmitting = true;
    const request = this.authMode === 'register'
      ? this.api.register({ name: this.authName, email: this.authEmail, password: this.authPassword })
      : this.api.login({ email: this.authEmail, password: this.authPassword });

    request.subscribe({
      next: (response) => this.startSession(response),
      error: (error: unknown) => {
        this.authError = this.errorMessage(error, 'Não foi possível autenticar.');
        this.authSubmitting = false;
      },
    });
  }

  toggleFavorite(): void {
    if (!this.authToken) {
      this.openAuth();
      this.authError = 'Entre na sua conta para salvar este produto.';
      return;
    }

    if (this.currentFavorite) {
      this.removeFavorite(this.currentFavorite);
      return;
    }

    this.api.addFavorite(this.authToken, this.productName).subscribe({
      next: (favorite) => {
        this.favoriteProducts = [favorite, ...this.favoriteProducts];
        this.showToast('Produto adicionado aos favoritos.');
      },
      error: (error: unknown) => this.showToast(this.errorMessage(error, 'Não foi possível favoritar o produto.')),
    });
  }

  toggleFavoritesPanel(): void {
    if (!this.authToken) {
      this.openAuth();
      return;
    }
    this.favoritesOpen = !this.favoritesOpen;
    this.authOpen = false;
  }

  removeFavorite(favorite: FavoriteProduct): void {
    if (!this.authToken) {
      return;
    }
    this.api.removeFavorite(this.authToken, favorite.id_prod).subscribe({
      next: () => {
        this.favoriteProducts = this.favoriteProducts.filter((item) => item.id_prod !== favorite.id_prod);
        this.showToast('Produto removido dos favoritos.');
      },
      error: (error: unknown) => this.showToast(this.errorMessage(error, 'Não foi possível remover o favorito.')),
    });
  }

  logout(showMessage = true): void {
    this.authToken = null;
    this.authUser = null;
    this.favoriteProducts = [];
    this.authOpen = false;
    this.favoritesOpen = false;
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('fintrack-token');
    }
    if (showMessage) {
      this.showToast('Você saiu da sua conta.');
    }
  }

  private startSession(response: AuthResponse): void {
    this.authToken = response.token;
    this.authUser = response.user;
    this.authSubmitting = false;
    this.authOpen = false;
    this.authName = '';
    this.authEmail = '';
    this.authPassword = '';
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('fintrack-token', response.token);
    }
    this.loadFavorites();
    this.showToast(`Bem-vindo(a), ${response.user.name_user}!`);
  }

  private loadFavorites(): void {
    if (!this.authToken) {
      return;
    }
    this.api.getFavorites(this.authToken).subscribe({
      next: (favorites) => this.favoriteProducts = favorites,
      error: (error: unknown) => this.showToast(this.errorMessage(error, 'Não foi possível carregar os favoritos.')),
    });
  }

  private showToast(message: string): void {
    this.toastMessage = message;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = '';
    }, 3200);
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

  private createOffers(productName: string, knownProfile?: ProductProfile): Offer[] {
    const normalizedName = this.normalize(productName);
    const profile = knownProfile ?? this.productProfiles.find((item) =>
      item.match.some((word) => normalizedName.includes(word)),
    );
    const prices = profile?.prices ?? [8.29, 9.19, 9.79, 10.49];

    return this.stores
      .map((store, index) => ({ store, price: prices[index] }))
      .sort((first, second) => first.price - second.price);
  }

  private normalize(value: string): string {
    return value
      .trim()
      .toLocaleLowerCase('pt-BR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }
}
