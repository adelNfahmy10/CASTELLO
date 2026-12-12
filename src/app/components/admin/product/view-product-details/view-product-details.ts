
import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';

import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  catchError,
  distinctUntilChanged,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Shoe, ShoeVariant } from '../../../../../../public/core/models/shoe.model';
import { Product } from '../../../../../../public/core/services/product/product';

@Component({
  selector: 'app-view-product-details',
  standalone: true,
  imports: [DecimalPipe, RouterLink],
  templateUrl: './view-product-details.html',
  styleUrl: './view-product-details.scss',
})
export class ViewProductDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(Product);
  private readonly destroyRef = inject(DestroyRef);

  readonly product = signal<Shoe | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly selectedImage = signal('');
  readonly selectedVariantId = signal('');

  readonly galleryImages = computed(() => {
    const product = this.product();

    if (!product) return [];

    const images = [
      product.image,
      ...(product.variants ?? []).flatMap((variant) => [
        variant.image ?? '',
        ...(variant.images ?? []),
      ]),
    ];

    return [...new Set(images.map((image) => image?.trim()).filter(
      (image): image is string => !!image
    ))];
  });

  readonly selectedVariant = computed(() => {
    const product = this.product();

    if (!product) return null;

    const variants = product.variants ?? [];

    return (
      variants.find((variant) => variant.id === this.selectedVariantId()) ??
      variants[0] ??
      null
    );
  });

  readonly availableSizes = computed(() => {
    const variant = this.selectedVariant();

    if (!variant) return [];

    return [
      ...new Set(
        (variant.sizes ?? [])
          .map((size) => String(size).trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  });

  readonly totalVariants = computed(
    () => this.product()?.variants?.length ?? 0
  );

  readonly totalSizes = computed(() => {
    const product = this.product();

    if (!product) return 0;

    const sizes = (product.variants ?? []).flatMap(
      (variant) => variant.sizes ?? []
    );

    return new Set(
      sizes.map((size) => String(size).trim().toLowerCase()).filter(Boolean)
    ).size;
  });

  readonly brandName = computed(
    () => this.product()?.brandName?.trim() || 'Unassigned Brand'
  );

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => params.get('id')),
        distinctUntilChanged(),
        tap(() => {
          this.loading.set(true);
          this.errorMessage.set('');
          this.product.set(null);
          this.selectedImage.set('');
          this.selectedVariantId.set('');
        }),
        switchMap((id) => {
          if (!id) {
            this.errorMessage.set('Product ID is missing.');
            return of(undefined);
          }

          return this.productService.getProductById(id).pipe(
            catchError(() => {
              this.errorMessage.set(
                'Something went wrong while loading this product.'
              );

              return of(undefined);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((product) => {
        this.product.set(product ?? null);

        if (product) {
          this.selectedImage.set(
            product.image || this.getFirstVariantImage(product) || ''
          );

          this.selectedVariantId.set(
            product.variants?.[0]?.id ?? ''
          );
        } else if (!this.errorMessage()) {
          this.errorMessage.set(
            'This product could not be found. It may have been deleted.'
          );
        }

        this.loading.set(false);
      });
  }

  selectImage(image: string): void {
    if (!image) return;

    this.selectedImage.set(image);
  }

  selectVariant(variant: ShoeVariant): void {
    this.selectedVariantId.set(variant.id);

    const image =
      variant.image ||
      variant.images?.find(Boolean) ||
      this.product()?.image ||
      '';

    if (image) {
      this.selectedImage.set(image);
    }
  }

  getVariantImage(variant: ShoeVariant): string {
    return (
      variant.image ||
      variant.images?.find(Boolean) ||
      this.product()?.image ||
      ''
    );
  }

  getVariantImages(variant: ShoeVariant): string[] {
    const images = [
      variant.image ?? '',
      ...(variant.images ?? []),
    ];

    return [...new Set(images.map((image) => image?.trim()).filter(
      (image): image is string => !!image
    ))];
  }

  getVariantSizes(variant: ShoeVariant): string[] {
    return [
      ...new Set(
        (variant.sizes ?? [])
          .map((size) => String(size).trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }

  getColorName(variant: ShoeVariant): string {
    return variant.name?.trim() || 'Unnamed Color';
  }

  getColorCode(variant: ShoeVariant): string {
    const color = variant.colorCode?.trim();

    return color || '#d8d8d8';
  }

  onImageError(event: Event): void {
    const image = event.target as HTMLImageElement | null;

    if (image) {
      image.style.display = 'none';
    }
  }

  private getFirstVariantImage(product: Shoe): string {
    const firstVariant = product.variants?.[0];

    return (
      firstVariant?.image ||
      firstVariant?.images?.find(Boolean) ||
      ''
    );
  }
}
