
import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';

import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Product } from '../../../../../../public/core/services/product/product';
import { Shoe, ShoeVariant } from '../../../../../../public/core/models/shoe.model';

import { ToastrService } from 'ngx-toastr';

type SortOption =
  | 'default'
  | 'name-asc'
  | 'name-desc'
  | 'price-low'
  | 'price-high';

@Component({
  selector: 'app-view-product',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './view-product.html',
  styleUrl: './view-product.scss',
})
export class ViewProduct {
  private readonly productService = inject(Product);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastr = inject(ToastrService);

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  readonly products = signal<Shoe[]>([]);
  readonly loading = signal(true);
  readonly deletingId = signal<string | null>(null);
  readonly errorMessage = signal('');

  readonly searchTerm = signal('');
  readonly selectedBrand = signal('all');
  readonly sortOption = signal<SortOption>('default');

  readonly minPrice = signal<number | null>(null);
  readonly maxPrice = signal<number | null>(null);

  readonly pageSize = signal(10);
  readonly currentPage = signal(1);

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  private normalize(value: unknown): string {
    return String(value ?? '').trim().toLowerCase();
  }

  private getProductVariants(product: Shoe): ShoeVariant[] {
    return Array.isArray(product.variants)
      ? product.variants
      : [];
  }

  private getVariantSizes(product: Shoe): string[] {
    return this.getProductVariants(product).flatMap((variant) =>
      Array.isArray(variant.sizes)
        ? variant.sizes.map((size) => String(size).trim()).filter(Boolean)
        : [],
    );
  }

  private getUniqueColors(product: Shoe): ShoeVariant[] {
    const variants = this.getProductVariants(product);
    const seen = new Set<string>();

    return variants.filter((variant) => {
      const key =
        this.normalize(variant.colorCode) ||
        this.normalize(variant.name) ||
        variant.id;

      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    });
  }

  // --------------------------------------------------
  // BRANDS
  // --------------------------------------------------

  readonly brands = computed(() => {
    const names = this.products()
      .map((product) => product.brandName?.trim())
      .filter((name): name is string => !!name);

    return [...new Set(names)].sort((a, b) =>
      a.localeCompare(b),
    );
  });

  // --------------------------------------------------
  // FILTERED PRODUCTS
  // --------------------------------------------------

  readonly filteredProducts = computed(() => {
    const search = this.normalize(this.searchTerm());
    const selectedBrand = this.normalize(this.selectedBrand());

    const min = this.minPrice();
    const max = this.maxPrice();

    const filtered = this.products().filter((product) => {
      const searchableText = [
        product.n,
        product.t,
        product.d,
        product.brandName,
        product.brandId,
        product.id,
      ]
        .map((value) => this.normalize(value))
        .join(' ');

      const matchesSearch =
        !search || searchableText.includes(search);

      const matchesBrand =
        selectedBrand === 'all' ||
        this.normalize(product.brandName) === selectedBrand;

      const price = Number(product.p) || 0;

      const matchesMin =
        min === null || price >= min;

      const matchesMax =
        max === null || price <= max;

      return (
        matchesSearch &&
        matchesBrand &&
        matchesMin &&
        matchesMax
      );
    });

    const sorted = [...filtered];

    switch (this.sortOption()) {
      case 'name-asc':
        sorted.sort((a, b) =>
          (a.n || '').localeCompare(b.n || ''),
        );
        break;

      case 'name-desc':
        sorted.sort((a, b) =>
          (b.n || '').localeCompare(a.n || ''),
        );
        break;

      case 'price-low':
        sorted.sort(
          (a, b) => (Number(a.p) || 0) - (Number(b.p) || 0),
        );
        break;

      case 'price-high':
        sorted.sort(
          (a, b) => (Number(b.p) || 0) - (Number(a.p) || 0),
        );
        break;

      case 'default':
      default:
        // Keep the original Firestore order.
        break;
    }

    return sorted;
  });

  // --------------------------------------------------
  // PAGINATION
  // --------------------------------------------------

  readonly totalPages = computed(() =>
    Math.max(
      1,
      Math.ceil(
        this.filteredProducts().length / this.pageSize(),
      ),
    ),
  );

  readonly pages = computed(() =>
    Array.from(
      { length: this.totalPages() },
      (_, index) => index + 1,
    ),
  );

  readonly paginatedProducts = computed(() => {
    const start =
      (this.currentPage() - 1) * this.pageSize();

    return this.filteredProducts().slice(
      start,
      start + this.pageSize(),
    );
  });

  readonly rangeStart = computed(() => {
    const total = this.filteredProducts().length;

    return total
      ? (this.currentPage() - 1) * this.pageSize() + 1
      : 0;
  });

  readonly rangeEnd = computed(() =>
    Math.min(
      this.currentPage() * this.pageSize(),
      this.filteredProducts().length,
    ),
  );

  // --------------------------------------------------
  // OVERVIEW STATISTICS
  // --------------------------------------------------

  readonly totalProducts = computed(() =>
    this.products().length,
  );

  readonly totalBrands = computed(() =>
    this.brands().length,
  );

  readonly totalVariants = computed(() =>
    this.products().reduce(
      (total, product) =>
        total + this.getProductVariants(product).length,
      0,
    ),
  );

  readonly totalSizes = computed(() => {
    const sizes = this.products().flatMap((product) =>
      this.getVariantSizes(product),
    );

    return new Set(sizes).size;
  });

  readonly averagePrice = computed(() => {
    const products = this.products();

    if (!products.length) return 0;

    const total = products.reduce(
      (sum, product) => sum + (Number(product.p) || 0),
      0,
    );

    return total / products.length;
  });

  readonly minimumPrice = computed(() => {
    const prices = this.products()
      .map((product) => Number(product.p))
      .filter((price) => Number.isFinite(price) && price >= 0);

    return prices.length ? Math.min(...prices) : 0;
  });

  readonly maximumPrice = computed(() => {
    const prices = this.products()
      .map((product) => Number(product.p))
      .filter((price) => Number.isFinite(price) && price >= 0);

    return prices.length ? Math.max(...prices) : 0;
  });

  // --------------------------------------------------
  // FILTER STATE
  // --------------------------------------------------

  readonly hasActiveFilters = computed(() =>
    !!this.searchTerm().trim() ||
    this.selectedBrand() !== 'all' ||
    this.sortOption() !== 'default' ||
    this.minPrice() !== null ||
    this.maxPrice() !== null,
  );

  readonly invalidPriceRange = computed(() => {
    const min = this.minPrice();
    const max = this.maxPrice();

    return min !== null && max !== null && min > max;
  });

  // --------------------------------------------------
  // LIFECYCLE
  // --------------------------------------------------

  constructor() {
    this.loadProducts();
  }

  // --------------------------------------------------
  // LOAD PRODUCTS
  // --------------------------------------------------

  loadProducts(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.productService
      .getProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (products) => {
          this.products.set(products || []);
          this.loading.set(false);
          this.keepPageInRange();
        },

        error: (error) => {
          console.error('Load products error:', error);

          this.errorMessage.set(
            'Unable to load products. Please try again.',
          );

          this.loading.set(false);
        },
      });
  }

  // --------------------------------------------------
  // FILTER EVENTS
  // --------------------------------------------------

  onSearchChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;

    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  onBrandChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;

    this.selectedBrand.set(value);
    this.currentPage.set(1);
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as SortOption;

    this.sortOption.set(value);
    this.currentPage.set(1);
  }

  onMinPriceChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;

    this.minPrice.set(
      value === '' ? null : Math.max(0, Number(value)),
    );

    this.currentPage.set(1);
  }

  onMaxPriceChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;

    this.maxPrice.set(
      value === '' ? null : Math.max(0, Number(value)),
    );

    this.currentPage.set(1);
  }

  onPageSizeChange(event: Event): void {
    const value = Number(
      (event.target as HTMLSelectElement).value,
    );

    this.pageSize.set(
      [10, 20, 50].includes(value) ? value : 10,
    );

    this.currentPage.set(1);
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedBrand.set('all');
    this.sortOption.set('default');
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.currentPage.set(1);
  }

  // --------------------------------------------------
  // PAGINATION EVENTS
  // --------------------------------------------------

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;

    this.currentPage.set(page);
  }

  private keepPageInRange(): void {
    if (this.currentPage() > this.totalPages()) {
      this.currentPage.set(this.totalPages());
    }
  }

  // --------------------------------------------------
  // PRODUCT DISPLAY HELPERS
  // --------------------------------------------------

  getVariantCount(product: Shoe): number {
    return this.getProductVariants(product).length;
  }

  getSizesCount(product: Shoe): number {
    return new Set(this.getVariantSizes(product)).size;
  }

  getColors(product: Shoe): ShoeVariant[] {
    return this.getUniqueColors(product).slice(0, 5);
  }

  getExtraColorsCount(product: Shoe): number {
    return Math.max(0, this.getUniqueColors(product).length - 5);
  }

  getProductImage(product: Shoe): string {
    return product.image || '';
  }

  // --------------------------------------------------
  // DELETE PRODUCT
  // --------------------------------------------------

  deleteProduct(product: Shoe): void {
    if (this.deletingId()) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.n}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    this.deletingId.set(product.id);

    this.productService
      .deleteProduct(product.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.products.update((items) =>
            items.filter((item) => item.id !== product.id),
          );

          this.deletingId.set(null);
          this.keepPageInRange();

          this.toastr.success(
            'Product deleted successfully.',
            'STORE',
          );
        },

        error: (error) => {
          console.error('Delete product error:', error);

          this.deletingId.set(null);

          this.toastr.error(
            'Unable to delete this product.',
            'STORE',
          );
        },
      });
  }

  // --------------------------------------------------
  // IMAGE FALLBACK
  // --------------------------------------------------

  onImageError(event: Event): void {
    const image = event.target as HTMLImageElement;

    image.style.display = 'none';
  }
}
