import { Component, EventEmitter, Input, Output } from '@angular/core';
import { SearchProduct } from '../../services/api.service';

@Component({
  selector: 'app-preview-chart',
  standalone: true,
  templateUrl: './preview-chart.component.html',
})
export class PreviewChartComponent {
  @Input({ required: true }) offers: SearchProduct[] = [];
  @Input({ required: true }) productName = '';
  @Output() offerSelected = new EventEmitter<{ offer: SearchProduct; event: Event }>();

  get lowestPrice(): number | null {
    return this.pricedOffers.reduce<number | null>((lowest, offer) => {
      if (offer.priceValue === null) return lowest;
      return lowest === null ? offer.priceValue : Math.min(lowest, offer.priceValue);
    }, null);
  }

  get highestPrice(): number | null {
    return this.pricedOffers.reduce<number | null>((highest, offer) => {
      if (offer.priceValue === null) return highest;
      return highest === null ? offer.priceValue : Math.max(highest, offer.priceValue);
    }, null);
  }

  get pricedOffers(): SearchProduct[] {
    return this.offers.filter((offer) => offer.priceValue !== null);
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

  selectOffer(offer: SearchProduct, event: Event): void {
    this.offerSelected.emit({ offer, event });
  }
}
