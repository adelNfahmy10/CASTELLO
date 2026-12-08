import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Signal,
  WritableSignal,
  inject,
  signal,
} from '@angular/core';

import {
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import { HttpEventType } from '@angular/common/http';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { concatMap, finalize, tap } from 'rxjs/operators';
import { from } from 'rxjs';

import { ToastrService } from 'ngx-toastr';

import { Product } from '../../../../../public/core/services/product/product';

import { ShoeVariant } from '../../../../../public/core/models/shoe.model';

import {
  Cloudinary,
  CloudinaryUploadResponse,
} from '../../../../../public/core/services/cloudinary/cloudinary.ts';

// ==========================================
// FORM TYPES
// ==========================================

type VariantForm = FormGroup<{
  id: FormControl<string>;
  name: FormControl<string>;
  colorCode: FormControl<string>;
  images: FormArray<FormControl<string>>;
  sizes: FormArray<FormControl<string>>;
}>;

type ProductForm = FormGroup<{
  n: FormControl<string>;
  t: FormControl<string>;
  p: FormControl<number>;
  d: FormControl<string>;
  image: FormControl<string>;
  variants: FormArray<VariantForm>;
}>;

interface VariantUploadState {
  uploading: WritableSignal<boolean>;
  progress: WritableSignal<number>;
}

@Component({
  selector: 'app-add-product',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './add-product.html',
  styleUrl: './add-product.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddProduct {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly productService = inject(Product);
  private readonly cloudinary = inject(Cloudinary);
  private readonly toastr = inject(ToastrService);
  private readonly destroyRef = inject(DestroyRef);

  // ==========================================
  // STATE
  // ==========================================

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly mainImageUploading = signal(false);
  readonly mainImageProgress = signal(0);

  readonly activeUploads = signal(0);

  private readonly variantUploadStates = new WeakMap<VariantForm, VariantUploadState>();

  // ==========================================
  // PRODUCT FORM
  // ==========================================

  readonly productForm: ProductForm = this.fb.group({
    n: this.fb.control('', Validators.required),

    t: this.fb.control('', Validators.required),

    p: this.fb.control(0, [Validators.required, Validators.min(1)]),

    d: this.fb.control('', Validators.required),

    image: this.fb.control('', Validators.required),

    variants: this.fb.array<VariantForm>([]),
  });

  // ==========================================
  // FORM GETTERS
  // ==========================================

  get variants(): FormArray<VariantForm> {
    return this.productForm.controls.variants;
  }

  getSizes(index: number): FormArray<FormControl<string>> {
    return this.variants.at(index).controls.sizes;
  }

  getVariantImages(variant: VariantForm): FormArray<FormControl<string>> {
    return variant.controls.images;
  }

  // ==========================================
  // VARIANT UPLOAD STATE
  // ==========================================

  private getVariantUploadState(variant: VariantForm): VariantUploadState {
    let state = this.variantUploadStates.get(variant);

    if (!state) {
      state = {
        uploading: signal(false),
        progress: signal(0),
      };

      this.variantUploadStates.set(variant, state);
    }

    return state;
  }

  variantImageUploading(variant: VariantForm): Signal<boolean> {
    return this.getVariantUploadState(variant).uploading;
  }

  variantImageProgress(variant: VariantForm): Signal<number> {
    return this.getVariantUploadState(variant).progress;
  }

  // ==========================================
  // FILE VALIDATION
  // ==========================================

  private validateImage(file: File): boolean {
    if (!file.type.startsWith('image/')) {
      this.toastr.warning('Please select a valid image file.');
      return false;
    }

    const maxSize = 10 * 1024 * 1024;

    if (file.size > maxSize) {
      this.toastr.warning('Image size must not exceed 10 MB.');
      return false;
    }

    return true;
  }

  // ==========================================
  // MAIN PRODUCT IMAGE UPLOAD
  // ==========================================

  onMainImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    input.value = '';

    if (!this.validateImage(file)) return;

    this.mainImageUploading.set(true);
    this.mainImageProgress.set(0);

    this.activeUploads.update((count) => count + 1);

    this.cloudinary
      .uploadImage(file)
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          this.mainImageUploading.set(false);

          this.activeUploads.update((count) => Math.max(0, count - 1));
        }),
      )
      .subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress) {
            const progress = event.total ? Math.round((event.loaded / event.total) * 100) : 0;

            this.mainImageProgress.set(progress);
          }

          if (event.type === HttpEventType.Response && event.body) {
            this.setMainImage(event.body);
          }
        },

        error: (err: unknown) => {
          console.error('Main image upload error:', err);

          this.toastr.error('Failed to upload main image.');
        },
      });
  }

  private setMainImage(response: CloudinaryUploadResponse): void {
    this.productForm.controls.image.setValue(response.secure_url);

    this.productForm.controls.image.markAsDirty();
    this.productForm.controls.image.updateValueAndValidity();

    this.toastr.success('Main image uploaded successfully.');
  }

  removeMainImage(): void {
    this.productForm.controls.image.setValue('');

    this.productForm.controls.image.markAsTouched();
    this.productForm.controls.image.updateValueAndValidity();
  }

  // ==========================================
  // MULTIPLE VARIANT IMAGES UPLOAD
  // ==========================================

  onVariantImagesSelected(event: Event, variant: VariantForm): void {
    const input = event.target as HTMLInputElement;
    const selectedFiles = Array.from(input.files ?? []);

    input.value = '';

    if (!selectedFiles.length) return;

    const state = this.getVariantUploadState(variant);

    if (state.uploading()) {
      this.toastr.info('Please wait until the current upload finishes.');
      return;
    }

    const validFiles = selectedFiles.filter((file) => this.validateImage(file));

    if (!validFiles.length) return;

    state.uploading.set(true);
    state.progress.set(0);

    this.activeUploads.update((count) => count + 1);

    let completedFiles = 0;

    from(validFiles)
      .pipe(
        concatMap((file) =>
          this.cloudinary.uploadImage(file).pipe(
            tap((event) => {
              if (event.type === HttpEventType.UploadProgress) {
                const currentProgress = event.total ? event.loaded / event.total : 0;

                const overallProgress = Math.round(
                  ((completedFiles + currentProgress) / validFiles.length) * 100,
                );

                state.progress.set(overallProgress);
              }

              if (event.type === HttpEventType.Response && event.body) {
                this.addVariantImage(variant, event.body);

                completedFiles++;

                state.progress.set(Math.round((completedFiles / validFiles.length) * 100));
              }
            }),
          ),
        ),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {
          state.uploading.set(false);

          this.activeUploads.update((count) => Math.max(0, count - 1));
        }),
      )
      .subscribe({
        complete: () => {
          if (completedFiles > 0) {
            this.toastr.success(`${completedFiles} image(s) uploaded successfully.`);
          }
        },

        error: (err: unknown) => {
          console.error('Variant images upload error:', err);

          this.toastr.error('Some images could not be uploaded. Please try again.');
        },
      });
  }

  private addVariantImage(variant: VariantForm, response: CloudinaryUploadResponse): void {
    const images = variant.controls.images;

    images.push(this.fb.control(response.secure_url, Validators.required));

    images.markAsDirty();
    images.updateValueAndValidity();
  }

  removeVariantImage(variant: VariantForm, imageIndex: number): void {
    const images = variant.controls.images;

    if (imageIndex < 0 || imageIndex >= images.length) {
      return;
    }

    images.removeAt(imageIndex);

    images.markAsTouched();
    images.markAsDirty();
    images.updateValueAndValidity();
  }

  // ==========================================
  // CREATE VARIANT
  // ==========================================
  private generateVariantId(): string {
    return `variant-${crypto.randomUUID()}`;
  }

  private createVariant(): VariantForm {
    return this.fb.group({
      id: this.fb.control(this.generateVariantId()),

      name: this.fb.control('', Validators.required),

      colorCode: this.fb.control('#000000', Validators.required),

      images: this.fb.array<FormControl<string>>([], Validators.minLength(1)),

      sizes: this.fb.array<FormControl<string>>([]),
    });
  }

  // ==========================================
  // VARIANTS
  // ==========================================

  addVariant(): void {
    this.variants.push(this.createVariant());

    this.addSize(this.variants.length - 1);
  }

  removeVariant(index: number): void {
    this.variants.removeAt(index);
  }

  // ==========================================
  // SIZES
  // ==========================================

  addSize(variantIndex: number): void {
    this.getSizes(variantIndex).push(this.fb.control('', Validators.required));
  }

  removeSize(variantIndex: number, sizeIndex: number): void {
    this.getSizes(variantIndex).removeAt(sizeIndex);
  }

  // ==========================================
  // SUBMIT PRODUCT
  // ==========================================

  submit(): void {
    if (this.activeUploads() > 0) {
      this.toastr.info('Please wait until all images finish uploading.');

      return;
    }

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();

      this.toastr.warning('Please complete all required fields.');

      return;
    }

    if (this.variants.length === 0) {
      this.toastr.warning('Please add at least one product variant.');

      return;
    }

    const hasEmptySizes = this.variants.controls.some(
      (variant) => variant.controls.sizes.length === 0,
    );

    if (hasEmptySizes) {
      this.toastr.warning('Each variant must have at least one size.');

      return;
    }

    const hasEmptyImages = this.variants.controls.some(
      (variant) => variant.controls.images.length === 0,
    );

    if (hasEmptyImages) {
      this.toastr.warning('Each variant must have at least one image.');

      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const formValue = this.productForm.getRawValue();

    const product = {
      n: formValue.n.trim(),
      t: formValue.t.trim(),
      p: formValue.p,
      d: formValue.d.trim(),
      image: formValue.image.trim(),

      variants: formValue.variants.map((variant): ShoeVariant => {
        const images = variant.images.map((image) => image.trim()).filter(Boolean);

        return {
          id: variant.id.trim(),
          name: variant.name.trim(),
          colorCode: variant.colorCode,

          // New multiple images structure
          images,

          // Keep the first image for old components
          image: images[0] ?? '',

          sizes: variant.sizes.map((size) => size.trim()).filter(Boolean),
        };
      }),
    };

    this.productService
      .addProduct(product)
      .pipe(
        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: () => {
          this.toastr.success('Product added successfully.');

          this.resetForm();
        },

        error: (err: unknown) => {
          console.error('Add product error:', err);

          this.error.set('Something went wrong while saving the product.');

          this.toastr.error('Failed to add product.');
        },
      });
  }

  // ==========================================
  // RESET FORM
  // ==========================================

  resetForm(): void {
    if (this.activeUploads() > 0) return;

    this.productForm.reset({
      n: '',
      t: '',
      p: 0,
      d: '',
      image: '',
    });

    this.variants.clear();

    this.error.set(null);

    this.mainImageProgress.set(0);
  }
}
