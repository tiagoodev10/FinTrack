import { ChangeDetectorRef, Component, HostListener } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, SearchProduct } from '../../services/api.service';
import { AuthService, AuthUser } from '../../services/auth.service';
import { PreviewChartComponent } from '../../components/preview-chart/preview-chart.component';

type Theme = 'dark' | 'light';

interface ProductCategory {
  id: string;
  name: string;
  query: string;
  image: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, RouterLink, PreviewChartComponent],
  templateUrl: './home.component.html',
  styles: [`
  `],
})
export class HomeComponent {
  readonly productCategories: ProductCategory[] = [
    {
      id: 'tenis',
      name: 'Tênis',
      query: 'tênis',
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'roupas',
      name: 'Roupas',
      query: 'roupas',
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'alimentos',
      name: 'Alimentos',
      query: 'alimentos',
      image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'tecnologia',
      name: 'Tecnologia',
      query: 'tecnologia',
      image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'casa',
      name: 'Casa',
      query: 'produtos para casa',
      image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'beleza',
      name: 'Beleza',
      query: 'produtos de beleza',
      image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'esportes',
      name: 'Esportes',
      query: 'artigos esportivos',
      image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'bolsas',
      name: 'Bolsas',
      query: 'bolsas e mochilas',
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'brinquedos',
      name: 'Brinquedos',
      query: 'brinquedos',
      image: 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'pet_shop',
      name: 'Pet shop',
      query: 'produtos para pets',
      image: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'automotivo',
      name: 'Automotivo',
      query: 'acessórios automotivos',
      image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=640&q=80',
    },
    {
      id: 'livros',
      name: 'Livros',
      query: 'livros',
      image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=640&q=80',
    },
  ];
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
  minPrice: number | null = null;
  maxPrice: number | null = null;
  private appliedMinPrice: number | null = null;
  private appliedMaxPrice: number | null = null;
  filterError = '';
  sortOrder: 'lowest' | 'highest' | 'relevance' = 'lowest';
  selectedOffer: SearchProduct | null = null;
  flippedCategory: string | null = null;
  selectedCategory: ProductCategory | null = null;
  filtersOpen = false;
  private modalTrigger: HTMLElement | null = null;

  get currentUser(): AuthUser | null {
    return this.auth.user;
  }

  constructor(
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly changeDetector: ChangeDetectorRef,
  ) {
    const savedTheme = typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem('fintrack-theme');
    this.setTheme(savedTheme === 'light' ? 'light' : 'dark');
  }

  logout(): void {
    this.auth.logout().subscribe({
      complete: () => {
        this.changeDetector.markForCheck();
        void this.router.navigateByUrl('/');
      },
    });
  }

  scrollToHowItWorks(event: MouseEvent): void {
    event.preventDefault();
    document.getElementById('como-funciona')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  get offers(): SearchProduct[] {
    const filtered = this.searchProducts.filter((offer) => {
      if (offer.priceValue === null) return this.appliedMinPrice === null && this.appliedMaxPrice === null;
      if (this.appliedMinPrice !== null && offer.priceValue < this.appliedMinPrice) return false;
      if (this.appliedMaxPrice !== null && offer.priceValue > this.appliedMaxPrice) return false;
      return true;
    });
    return [...filtered].sort((first, second) => {
      if (this.sortOrder === 'relevance') return 0;
      if (first.priceValue === null) return 1;
      if (second.priceValue === null) return -1;
      if (this.sortOrder === 'highest') return second.priceValue - first.priceValue;
      return first.priceValue - second.priceValue;
    });
  }

  get pricedOffers(): SearchProduct[] {
    return this.comparisonOffers.filter((offer) => offer.priceValue !== null);
  }

  get comparisonOffers(): SearchProduct[] {
    return [...this.offers].sort((first, second) => {
      if (first.priceValue === null) return 1;
      if (second.priceValue === null) return -1;
      return first.priceValue - second.priceValue;
    });
  }

  get bestOffer(): SearchProduct | null {
    return this.pricedOffers.reduce<SearchProduct | null>((best, offer) => {
      if (!best || (offer.priceValue !== null && best.priceValue !== null && offer.priceValue < best.priceValue)) {
        return offer;
      }
      return best;
    }, null);
  }

  get lowestPrice(): number | null {
    return this.bestOffer?.priceValue ?? null;
  }

  get highestPrice(): number | null {
    return this.pricedOffers.reduce<number | null>((highest, offer) => {
      if (offer.priceValue === null) return highest;
      return highest === null ? offer.priceValue : Math.max(highest, offer.priceValue);
    }, null);
  }

  get hasPriceResults(): boolean {
    return this.hasSearched && !this.searchLoading
      && this.searchProducts.some((offer) => offer.priceValue !== null);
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
    return `${offer.title} — ${offer.store ?? 'Loja não informada'}: ${price}${label ? `, ${label}` : ''}`;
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
    this.clearFilters();
    this.hasSearched = true;
    this.searchLoading = true;
    const requestId = ++this.searchRequestId;
    this.api.searchProducts(term, this.selectedCategory?.query).subscribe({
      next: (result) => {
        if (requestId !== this.searchRequestId) {
          return;
        }
        this.searchProducts = result.products;
        if (result.products.length && result.warnings.length) {
          this.searchApiWarning = 'Ofertas carregadas, mas algumas fontes complementares estão indisponíveis.';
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

  selectCategory(category: ProductCategory): void {
    this.flippedCategory = category.name;
    this.selectedCategory = category;
    this.searchRequestId += 1;
    this.searchLoading = false;
    this.searchError = false;
    this.searchApiError = '';
    this.searchApiWarning = '';
    this.searchProducts = [];
    this.hasSearched = false;
    this.productName = '';
    this.selectedOffer = null;
    this.clearFilters();
  }

  closeHeroPreview(): void {
    this.flippedCategory = null;
  }

  clearCategoryFilter(): void {
    this.selectedCategory = null;
    this.flippedCategory = null;
    if (this.hasSearched && this.query.trim()) {
      this.searchProduct();
    }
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

  openOffer(offer: SearchProduct, event: Event): void {
    this.modalTrigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    this.selectedOffer = offer;
    requestAnimationFrame(() => document.getElementById('offer-modal-close')?.focus());
  }

  selectOffer(offer: SearchProduct): void {
    this.selectedOffer = offer;
  }

  closeOffer(): void {
    this.selectedOffer = null;
    this.modalTrigger?.focus();
    this.modalTrigger = null;
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    if (!this.selectedOffer) return;
    if (event.key === 'Escape') {
      this.closeOffer();
      return;
    }
    if (event.key !== 'Tab') return;

    const dialog = document.querySelector<HTMLElement>('.offer-modal');
    const focusable = dialog?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  clearFilters(): void {
    this.minPrice = null;
    this.maxPrice = null;
    this.appliedMinPrice = null;
    this.appliedMaxPrice = null;
    this.filterError = '';
    this.sortOrder = 'lowest';
  }

  applyFilters(): void {
    this.filterError = '';
    if ((this.minPrice !== null && (!Number.isFinite(this.minPrice) || this.minPrice < 0))
      || (this.maxPrice !== null && (!Number.isFinite(this.maxPrice) || this.maxPrice < 0))) {
      this.filterError = 'Informe valores de preço iguais ou maiores que zero.';
      return;
    }
    if (this.minPrice !== null && this.maxPrice !== null && this.minPrice > this.maxPrice) {
      this.filterError = 'O preço mínimo não pode ser maior que o preço máximo.';
      return;
    }
    this.appliedMinPrice = this.minPrice;
    this.appliedMaxPrice = this.maxPrice;
    this.filtersOpen = false;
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
