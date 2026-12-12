
import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';

import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ToastrService } from 'ngx-toastr';

import {
  Brand,
  BrandData,
} from '../../../../../../public/core/services/brand/brand';

type BrandFilter = 'all' | 'active' | 'inactive';

@Component({
  selector: 'app-view-brand',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    DatePipe,
  ],
  templateUrl: './view-brand.html',
  styleUrl: './view-brand.scss',
})
export class ViewBrand implements OnInit {

  private readonly brandService = inject(Brand);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastr = inject(ToastrService);

  readonly brands = signal<BrandData[]>([]);
  readonly isLoading = signal(true);
  readonly searchTerm = signal('');
  readonly activeFilter = signal<BrandFilter>('all');
  readonly deletingId = signal<string | null>(null);

  readonly totalBrands = computed(() => this.brands().length);

  readonly activeBrands = computed(
    () => this.brands().filter((brand) => brand.isActive).length,
  );

  readonly inactiveBrands = computed(
    () => this.brands().filter((brand) => !brand.isActive).length,
  );

  readonly filteredBrands = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const filter = this.activeFilter();

    return this.brands().filter((brand) => {
      const matchesSearch =
        !search ||
        brand.name.toLowerCase().includes(search) ||
        brand.slug.toLowerCase().includes(search);

      const matchesFilter =
        filter === 'all' ||
        (filter === 'active' && brand.isActive) ||
        (filter === 'inactive' && !brand.isActive);

      return matchesSearch && matchesFilter;
    });
  });

  ngOnInit(): void {
    this.loadBrands();
  }

  loadBrands(): void {
    this.isLoading.set(true);

    this.brandService.getBrands()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (brands) => {
          this.brands.set(brands ?? []);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Load brands error:', error);
          this.toastr.error('Unable to load brands.');
          this.isLoading.set(false);
        },
      });
  }

  setFilter(filter: BrandFilter): void {
    this.activeFilter.set(filter);
  }

  clearSearch(): void {
    this.searchTerm.set('');
  }

  async deleteBrand(brand: BrandData): Promise<void> {
    if (!brand.id || this.deletingId()) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${brand.name}"?`,
    );

    if (!confirmed) return;

    this.deletingId.set(brand.id);

    try {
      await this.brandService.deleteBrand(brand.id);

      this.brands.update((current) =>
        current.filter((item) => item.id !== brand.id),
      );

      this.toastr.success('Brand deleted successfully.');
    } catch (error) {
      console.error('Delete brand error:', error);
      this.toastr.error('Unable to delete brand. Please try again.');
    } finally {
      this.deletingId.set(null);
    }
  }

  toDate(value: any): Date | null {
    if (!value) return null;

    if (value instanceof Date) {
      return value;
    }

    if (typeof value.toDate === 'function') {
      return value.toDate();
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  trackBrand(index: number, brand: BrandData): string | number {
    return brand.id ?? brand.slug ?? index;
  }
}
