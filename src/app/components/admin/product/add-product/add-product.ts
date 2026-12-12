
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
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

import { ActivatedRoute } from '@angular/router';

import { HttpEventType } from '@angular/common/http';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  Observable,
  from,
  EMPTY,
} from 'rxjs';

import {
  catchError,
  concatMap,
  finalize,
  take,
  tap,
} from 'rxjs/operators';

import { ToastrService } from 'ngx-toastr';

import { Product } from '../../../../../../public/core/services/product/product';

import {
  Brand,
  BrandData,
} from '../../../../../../public/core/services/brand/brand';

import {
  Shoe,
  ShoeVariant,
} from '../../../../../../public/core/models/shoe.model';

import {
  Cloudinary,
  CloudinaryUploadResponse,
} from '../../../../../../public/core/services/cloudinary/cloudinary.ts';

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
  brandId: FormControl<string>;
  variants: FormArray<VariantForm>;
}>;

interface VariantUploadState {
  uploading: WritableSignal<boolean>;
  progress: WritableSignal<number>;
}

// ==========================================
// COMPONENT
// ==========================================

@Component({
  selector: 'app-add-product',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './add-product.html',
  styleUrl: './add-product.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddProduct implements OnInit {

  // ==========================================
  // INJECTIONS
  // ==========================================

  private readonly fb = inject(NonNullableFormBuilder);

  private readonly productService = inject(Product);

  private readonly brandService = inject(Brand);

  private readonly cloudinary = inject(Cloudinary);

  private readonly toastr = inject(ToastrService);

  private readonly destroyRef = inject(DestroyRef);

  private readonly route = inject(ActivatedRoute);

  // ==========================================
  // PAGE STATE
  // ==========================================

  readonly loading = signal(false);

  readonly pageLoading = signal(false);

  readonly productReady = signal(true);

  readonly error = signal<string | null>(null);

  readonly isEditMode = signal(false);

  readonly productId = signal<string | null>(null);

  private originalProduct: Shoe | null = null;

  // ==========================================
  // BRANDS
  // ==========================================

  readonly brands = signal<BrandData[]>([]);

  readonly brandsLoading = signal(false);

  readonly brandsError = signal<string | null>(null);

  // ==========================================
  // MAIN IMAGE UPLOAD
  // ==========================================

  readonly mainImageUploading = signal(false);

  readonly mainImageProgress = signal(0);

  // ==========================================
  // ALL ACTIVE UPLOADS
  // ==========================================

  readonly activeUploads = signal(0);

  private readonly variantUploadStates =
    new WeakMap<VariantForm, VariantUploadState>();

  // ==========================================
  // PRODUCT FORM
  // ==========================================

  readonly productForm: ProductForm = this.fb.group({

    n: this.fb.control('', [
      Validators.required,
      Validators.maxLength(100),
    ]),

    t: this.fb.control('', [
      Validators.required,
      Validators.maxLength(150),
    ]),

    p: this.fb.control(0, [
      Validators.required,
      Validators.min(1),
    ]),

    d: this.fb.control('', [
      Validators.required,
      Validators.maxLength(3000),
    ]),

    image: this.fb.control('', [
      Validators.required,
    ]),

    brandId: this.fb.control('', [
      Validators.required,
    ]),

    variants: this.fb.array<VariantForm>([]),

  });

  // ==========================================
  // LIFECYCLE
  // ==========================================

  ngOnInit(): void {
    this.loadBrands();

    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.isEditMode.set(true);
      this.productId.set(id);
      this.productReady.set(false);

      this.loadProduct(id);
    }
  }

  // ==========================================
  // FORM GETTERS
  // ==========================================

  get variants(): FormArray<VariantForm> {
    return this.productForm.controls.variants;
  }

  getSizes(index: number): FormArray<FormControl<string>> {
    return this.variants.at(index).controls.sizes;
  }

  getVariantImages(
    variant: VariantForm,
  ): FormArray<FormControl<string>> {
    return variant.controls.images;
  }

  // ==========================================
  // LOAD BRANDS
  // ==========================================

  private loadBrands(): void {
    this.brandsLoading.set(true);
    this.brandsError.set(null);

    this.brandService
      .getActiveBrands()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.brandsLoading.set(false)),
      )
      .subscribe({

        next: (brands) => {
          this.brands.set(brands ?? []);

          if (!brands?.length) {
            this.brandsError.set(
              'No active brands found. Please add an active brand first.',
            );
          } else {
            this.brandsError.set(null);
          }
        },

        error: (err: unknown) => {
          console.error('Load brands error:', err);

          this.brands.set([]);

          this.brandsError.set(
            'Unable to load brands. Please try again.',
          );

          this.toastr.error('Failed to load brands.');
        },

      });
  }

  // ==========================================
  // LOAD PRODUCT
  // ==========================================

  private loadProduct(id: string): void {
    this.pageLoading.set(true);
    this.productReady.set(false);
    this.error.set(null);

    this.productService
      .getProductById(id)
      .pipe(
        take(1),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pageLoading.set(false)),
      )
      .subscribe({

        next: (product) => {
          if (!product) {
            this.error.set(
              'Product not found. It may have been deleted.',
            );

            this.toastr.error('Product not found.');
            return;
          }

          this.originalProduct = this.cloneProduct(product);

          this.populateForm(product);

          this.productReady.set(true);
        },

        error: (err: unknown) => {
          console.error('Load product error:', err);

          this.error.set(
            'Unable to load this product. Please try again.',
          );

          this.toastr.error('Failed to load product.');
        },

      });
  }

  // ==========================================
  // POPULATE FORM
  // ==========================================

  private populateForm(product: Shoe): void {

    this.productForm.patchValue({

      n: product.n ?? '',
      t: product.t ?? '',
      p: Number(product.p ?? 0),
      d: product.d ?? '',
      image: product.image ?? '',
      brandId: product.brandId ?? '',

    });

    this.variants.clear();

    for (const item of product.variants ?? []) {

      const variant = this.createVariant(
        item.id || this.generateVariantId(),
      );

      variant.patchValue({

        id: item.id || this.generateVariantId(),
        name: item.name ?? '',
        colorCode: item.colorCode || '#000000',

      });

      const images = item.images?.length
        ? item.images
        : item.image
          ? [item.image]
          : [];

      for (const image of images) {

        if (!image?.trim()) continue;

        variant.controls.images.push(
          this.fb.control(
            image.trim(),
            Validators.required,
          ),
        );
      }

      for (const size of item.sizes ?? []) {

        variant.controls.sizes.push(
          this.fb.control(
            String(size),
            [
              Validators.required,
              Validators.maxLength(20),
            ],
          ),
        );
      }

      this.variants.push(variant);
    }

    this.productForm.markAsPristine();
    this.productForm.markAsUntouched();

    this.error.set(null);
  }

  // ==========================================
  // CLONE PRODUCT
  // ==========================================

  private cloneProduct(product: Shoe): Shoe {
    return {
      ...product,

      variants: (product.variants ?? []).map((variant) => {

        const images = variant.images?.length
          ? variant.images
          : variant.image
            ? [variant.image]
            : [];

        return {
          ...variant,
          images: [...images],
          sizes: [...(variant.sizes ?? [])],
        };

      }),
    };
  }

  // ==========================================
  // VARIANT UPLOAD STATE
  // ==========================================

  private getVariantUploadState(
    variant: VariantForm,
  ): VariantUploadState {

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
  // IMAGE VALIDATION
  // ==========================================

  private validateImage(file: File): boolean {

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ];

    if (!allowedTypes.includes(file.type)) {

      this.toastr.warning(
        `${file.name}: Only JPG, PNG and WEBP images are allowed.`,
      );

      return false;
    }

    const maxSize = 10 * 1024 * 1024;

    if (file.size > maxSize) {

      this.toastr.warning(
        `${file.name}: Image size must not exceed 10 MB.`,
      );

      return false;
    }

    if (file.size === 0) {

      this.toastr.warning(
        `${file.name}: The selected image is empty.`,
      );

      return false;
    }

    return true;
  }

  // ==========================================
  // MAIN IMAGE UPLOAD
  // ==========================================

  onMainImageSelected(event: Event): void {

    const input = event.target as HTMLInputElement;

    const file = input.files?.[0];

    input.value = '';

    if (
      !file ||
      this.loading() ||
      this.mainImageUploading()
    ) {
      return;
    }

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

          this.activeUploads.update(
            (count) => Math.max(0, count - 1),
          );

        }),
      )
      .subscribe({

        next: (event) => {

          if (event.type === HttpEventType.UploadProgress) {

            const progress = event.total
              ? Math.round((event.loaded / event.total) * 100)
              : 0;

            this.mainImageProgress.set(progress);
          }

          if (
            event.type === HttpEventType.Response &&
            event.body
          ) {
            this.setMainImage(event.body);
          }

        },

        error: (err: unknown) => {

          console.error('Main image upload error:', err);

          this.toastr.error(
            'Failed to upload the main product image.',
          );

        },

      });
  }

  private setMainImage(
    response: CloudinaryUploadResponse,
  ): void {

    const control = this.productForm.controls.image;

    control.setValue(response.secure_url);
    control.markAsDirty();
    control.markAsTouched();
    control.updateValueAndValidity();

    this.error.set(null);

    this.toastr.success(
      'Main product image uploaded successfully.',
    );
  }

  removeMainImage(): void {

    if (
      this.loading() ||
      this.mainImageUploading()
    ) {
      return;
    }

    const control = this.productForm.controls.image;

    control.setValue('');
    control.markAsDirty();
    control.markAsTouched();
    control.updateValueAndValidity();

    this.mainImageProgress.set(0);
  }

  // ==========================================
  // VARIANT IMAGES UPLOAD
  // ==========================================

  onVariantImagesSelected(
    event: Event,
    variant: VariantForm,
  ): void {

    const input = event.target as HTMLInputElement;

    const files = Array.from(input.files ?? []);

    input.value = '';

    if (!files.length || this.loading()) return;

    const state = this.getVariantUploadState(variant);

    if (state.uploading()) {

      this.toastr.info(
        'Please wait until the current variant upload finishes.',
      );

      return;
    }

    const validFiles = files.filter(
      (file) => this.validateImage(file),
    );

    if (!validFiles.length) return;

    state.uploading.set(true);
    state.progress.set(0);

    this.activeUploads.update((count) => count + 1);

    let completedFiles = 0;
    let successfulFiles = 0;
    let failedFiles = 0;

    const totalFiles = validFiles.length;

    const uploadFile = (
      file: File,
    ): Observable<unknown> => {

      return this.cloudinary.uploadImage(file).pipe(

        tap((event) => {

          if (event.type === HttpEventType.UploadProgress) {

            const currentProgress = event.total
              ? event.loaded / event.total
              : 0;

            const overallProgress = Math.round(
              (
                (completedFiles + currentProgress) /
                totalFiles
              ) * 100,
            );

            state.progress.set(overallProgress);
          }

          if (
            event.type === HttpEventType.Response &&
            event.body
          ) {

            this.addVariantImage(
              variant,
              event.body,
            );

            successfulFiles++;
          }

        }),

        catchError((err: unknown) => {

          console.error(
            `Variant image upload failed: ${file.name}`,
            err,
          );

          failedFiles++;

          return EMPTY;
        }),

        finalize(() => {

          completedFiles++;

          state.progress.set(
            Math.round(
              (completedFiles / totalFiles) * 100,
            ),
          );

        }),

      );
    };

    from(validFiles)
      .pipe(

        concatMap((file) => uploadFile(file)),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => {

          state.uploading.set(false);

          this.activeUploads.update(
            (count) => Math.max(0, count - 1),
          );

        }),

      )
      .subscribe({

        complete: () => {

          if (
            successfulFiles > 0 &&
            failedFiles === 0
          ) {

            this.toastr.success(
              `${successfulFiles} image(s) uploaded successfully.`,
            );

          } else if (
            successfulFiles > 0 &&
            failedFiles > 0
          ) {

            this.toastr.warning(
              `${successfulFiles} image(s) uploaded. ${failedFiles} failed.`,
            );

          } else {

            this.toastr.error(
              'Failed to upload variant images.',
            );

          }

        },

        error: (err: unknown) => {

          console.error(
            'Variant upload stream error:',
            err,
          );

          this.toastr.error(
            'An unexpected upload error occurred.',
          );

        },

      });
  }

  private addVariantImage(
    variant: VariantForm,
    response: CloudinaryUploadResponse,
  ): void {

    const images = variant.controls.images;

    images.push(
      this.fb.control(
        response.secure_url,
        Validators.required,
      ),
    );

    images.markAsDirty();
    images.markAsTouched();
    images.updateValueAndValidity();

    variant.updateValueAndValidity();

    this.error.set(null);
  }

  removeVariantImage(
    variant: VariantForm,
    imageIndex: number,
  ): void {

    if (
      this.loading() ||
      this.variantImageUploading(variant)()
    ) {
      return;
    }

    const images = variant.controls.images;

    if (
      imageIndex < 0 ||
      imageIndex >= images.length
    ) {
      return;
    }

    images.removeAt(imageIndex);

    images.markAsDirty();
    images.markAsTouched();
    images.updateValueAndValidity();

    variant.updateValueAndValidity();
  }

  // ==========================================
  // VARIANT ID
  // ==========================================

  private generateVariantId(): string {

    const id =
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    return `variant-${id}`;
  }

  // ==========================================
  // CREATE VARIANT
  // ==========================================

  private createVariant(id?: string): VariantForm {

    return this.fb.group({

      id: this.fb.control(
        id || this.generateVariantId(),
      ),

      name: this.fb.control('', [
        Validators.required,
        Validators.maxLength(60),
      ]),

      colorCode: this.fb.control('#000000', [
        Validators.required,
        Validators.pattern(/^#[0-9A-Fa-f]{6}$/),
      ]),

      images: this.fb.array<FormControl<string>>(
        [],
        Validators.minLength(1),
      ),

      sizes: this.fb.array<FormControl<string>>(
        [],
        Validators.minLength(1),
      ),

    });
  }

  // ==========================================
  // ADD / REMOVE VARIANTS
  // ==========================================

  addVariant(): void {

    if (this.loading()) return;

    const variant = this.createVariant();

    this.variants.push(variant);

    this.addSize(this.variants.length - 1);

    this.variants.markAsDirty();
  }

  removeVariant(index: number): void {

    if (this.loading()) return;

    if (
      index < 0 ||
      index >= this.variants.length
    ) {
      return;
    }

    const variant = this.variants.at(index);

    if (this.variantImageUploading(variant)()) {

      this.toastr.warning(
        'Wait until the variant images finish uploading.',
      );

      return;
    }

    this.variants.removeAt(index);

    this.variants.markAsDirty();
    this.variants.updateValueAndValidity();
  }

  // ==========================================
  // SIZES
  // ==========================================

  addSize(variantIndex: number): void {

    if (this.loading()) return;

    if (
      variantIndex < 0 ||
      variantIndex >= this.variants.length
    ) {
      return;
    }

    const sizes = this.getSizes(variantIndex);

    sizes.push(
      this.fb.control('', [
        Validators.required,
        Validators.maxLength(20),
      ]),
    );

    sizes.markAsDirty();
  }

  removeSize(
    variantIndex: number,
    sizeIndex: number,
  ): void {

    if (this.loading()) return;

    if (
      variantIndex < 0 ||
      variantIndex >= this.variants.length
    ) {
      return;
    }

    const sizes = this.getSizes(variantIndex);

    if (
      sizeIndex < 0 ||
      sizeIndex >= sizes.length
    ) {
      return;
    }

    sizes.removeAt(sizeIndex);

    sizes.markAsDirty();
    sizes.updateValueAndValidity();
  }

  // ==========================================
  // VALIDATE VARIANTS
  // ==========================================

  private validateVariants(): boolean {

    if (this.variants.length === 0) {

      this.toastr.warning(
        'Please add at least one product color.',
      );

      return false;
    }

    for (
      let i = 0;
      i < this.variants.length;
      i++
    ) {

      const variant = this.variants.at(i);

      const colorName = variant.controls.name.value.trim();

      const images = variant.controls.images.controls;

      const sizes = variant.controls.sizes.controls;

      if (!colorName) {

        variant.controls.name.markAsTouched();

        this.toastr.warning(
          `Please enter a color name for variant ${i + 1}.`,
        );

        return false;
      }

      if (variant.controls.colorCode.invalid) {

        variant.controls.colorCode.markAsTouched();

        this.toastr.warning(
          `Please select a valid color for ${colorName}.`,
        );

        return false;
      }

      if (
        !images.length ||
        images.some((image) => !image.value.trim())
      ) {

        variant.controls.images.markAsTouched();

        this.toastr.warning(
          `Please upload at least one image for ${colorName}.`,
        );

        return false;
      }

      const validSizes = sizes
        .map((size) => size.value.trim())
        .filter(Boolean);

      if (!validSizes.length) {

        variant.controls.sizes.markAsTouched();

        this.toastr.warning(
          `Please add at least one size for ${colorName}.`,
        );

        return false;
      }

      const normalizedSizes = validSizes.map(
        (size) => size.toLowerCase(),
      );

      if (
        new Set(normalizedSizes).size !==
        normalizedSizes.length
      ) {

        variant.controls.sizes.markAsTouched();

        this.toastr.warning(
          `Duplicate sizes found in ${colorName}.`,
        );

        return false;
      }
    }

    return true;
  }

  // ==========================================
  // BUILD PRODUCT DATA
  // ==========================================

  private buildProductData(): Omit<Shoe, 'id'> {

    const formValue = this.productForm.getRawValue();

    const selectedBrand = this.brands().find(
      (brand) => brand.id === formValue.brandId,
    );

    if (!selectedBrand) {
      throw new Error('Selected brand is not available.');
    }

    const variants: ShoeVariant[] =
      formValue.variants.map((variant) => {

        const images = variant.images
          .map((image) => image.trim())
          .filter(Boolean);

        const sizes = variant.sizes
          .map((size) => size.trim())
          .filter(Boolean);

        return {

          id: variant.id.trim(),

          name: variant.name.trim(),

          colorCode: variant.colorCode,

          images,

          image: images[0] ?? '',

          sizes,

        };
      });

    return {

      n: formValue.n.trim(),

      t: formValue.t.trim(),

      p: Number(formValue.p),

      d: formValue.d.trim(),

      image: formValue.image.trim(),

      brandId: selectedBrand.id,

      brandName: selectedBrand.name.trim(),

      variants,

    };
  }

  // ==========================================
  // SUBMIT
  // ==========================================

  submit(): void {

    if (this.loading()) return;

    if (this.activeUploads() > 0) {

      this.toastr.info(
        'Please wait until all images finish uploading.',
      );

      return;
    }

    if (this.brandsLoading()) {

      this.toastr.info(
        'Please wait until brands finish loading.',
      );

      return;
    }

    if (!this.brands().length) {

      this.toastr.warning(
        'You need at least one active brand before saving a product.',
      );

      return;
    }

    if (this.productForm.invalid) {

      this.productForm.markAllAsTouched();

      this.toastr.warning(
        'Please complete all required fields.',
      );

      return;
    }

    if (!this.validateVariants()) return;

    let productData: Omit<Shoe, 'id'>;

    try {

      productData = this.buildProductData();

    } catch (err) {

      console.error('Build product data error:', err);

      this.productForm.controls.brandId.markAsTouched();

      this.toastr.error(
        'Please select a valid brand.',
      );

      return;
    }

    this.loading.set(true);
    this.error.set(null);

    if (this.isEditMode()) {

      const id = this.productId();

      if (!id) {

        this.loading.set(false);

        this.error.set('Product ID is missing.');

        this.toastr.error(
          'Unable to identify this product.',
        );

        return;
      }

      this.updateExistingProduct(id, productData);

      return;
    }

    this.createNewProduct(productData);
  }

  // ==========================================
  // CREATE PRODUCT
  // ==========================================

  private createNewProduct(
    productData: Omit<Shoe, 'id'>,
  ): void {

    this.productService
      .addProduct(productData)
      .pipe(

        take(1),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.loading.set(false)),

      )
      .subscribe({

        next: () => {

          this.toastr.success(
            'Product added successfully.',
          );

          this.clearForm();
        },

        error: (err: unknown) => {

          console.error('Add product error:', err);

          this.error.set(
            'Something went wrong while saving the product.',
          );

          this.toastr.error(
            'Failed to add product. Please try again.',
          );
        },

      });
  }

  // ==========================================
  // UPDATE PRODUCT
  // ==========================================

  private updateExistingProduct(
    id: string,
    productData: Omit<Shoe, 'id'>,
  ): void {

    this.productService
      .updateProduct(id, productData)
      .pipe(

        take(1),

        takeUntilDestroyed(this.destroyRef),

        finalize(() => this.loading.set(false)),

      )
      .subscribe({

        next: () => {

          this.originalProduct = this.cloneProduct({
            ...productData,
            id,
          });

          this.productForm.markAsPristine();
          this.productForm.markAsUntouched();

          this.toastr.success(
            'Product updated successfully.',
          );
        },

        error: (err: unknown) => {

          console.error('Update product error:', err);

          this.error.set(
            'Something went wrong while updating the product.',
          );

          this.toastr.error(
            'Failed to update product. Please try again.',
          );
        },

      });
  }

  // ==========================================
  // RESET FORM
  // ==========================================

  resetForm(): void {

    if (
      this.loading() ||
      this.activeUploads() > 0
    ) {
      return;
    }

    if (this.isEditMode()) {

      if (!this.originalProduct) return;

      this.populateForm(this.originalProduct);

      this.mainImageProgress.set(0);

      this.error.set(null);

      this.toastr.info(
        'Changes have been discarded.',
      );

      return;
    }

    this.clearForm();

    this.toastr.info(
      'Form has been reset.',
    );
  }

  // ==========================================
  // CLEAR FORM
  // ==========================================

  private clearForm(): void {

    this.productForm.reset({

      n: '',
      t: '',
      p: 0,
      d: '',
      image: '',
      brandId: '',

    });

    this.variants.clear();

    this.productForm.markAsPristine();
    this.productForm.markAsUntouched();

    this.mainImageProgress.set(0);

    this.error.set(null);
  }
}
