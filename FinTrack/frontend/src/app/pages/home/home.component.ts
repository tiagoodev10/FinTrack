import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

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
  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const savedTheme = typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem('fintrack-theme');
    this.setTheme(savedTheme === 'light' ? 'light' : 'dark');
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
    this.toastMessage = 'Os links das lojas serão conectados na próxima etapa.';
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastMessage = '';
    }, 3200);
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
