
import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';

import {
  HttpEvent,
  HttpResponse,
} from '@angular/common/http';

import {
  firstValueFrom,
  filter,
} from 'rxjs';

import {
  takeUntilDestroyed,
} from '@angular/core/rxjs-interop';

import { ToastrService } from 'ngx-toastr';

import {
  Brand,
  BrandData,
} from '../../../../../../public/core/services/brand/brand';

import {
  Cloudinary,
  CloudinaryUploadResponse,
} from '../../../../../../public/core/services/cloudinary/cloudinary.ts';

@Component({
  selector: 'app-add-brand',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './add-brand.html',
  styleUrl: './add-brand.scss',
})
export class AddBrand implements OnInit {

  private readonly fb = inject(FormBuilder);
  private readonly brandService = inject(Brand);
  private readonly cloudinary = inject(Cloudinary);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isEditMode = signal(false);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isUploading = signal(false);
  readonly uploadProgress = signal(0);

  readonly logoPreview = signal<string | null>(null);

  private brandId: string | null = null;
  private logoFile: File | null = null;

  private readonly maxFileSize = 5 * 1024 * 1024;

  readonly form = this.fb.group({
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(60),
      ],
    ],

    slug: [
      '',
      [
        Validators.required,
        Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      ],
    ],

    logo: ['', Validators.required],

    description: ['', Validators.maxLength(300)],

    isActive: [true],
  });

  ngOnInit(): void {

    // Auto Generate Slug
    this.form.controls.name.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((name) => {

        if (!this.isEditMode()) {
          this.form.controls.slug.setValue(
            this.generateSlug(name ?? ''),
            { emitEvent: false },
          );
        }

      });

    // Detect Create / Edit Mode
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {

        const id = params.get('id');

        if (id) {
          this.brandId = id;
          this.isEditMode.set(true);
          this.loadBrand(id);
        } else {
          this.resetCreateMode();
        }

      });

  }

  // Reset Form For Create Mode
  private resetCreateMode(): void {

    this.brandId = null;
    this.logoFile = null;

    this.isEditMode.set(false);
    this.isLoading.set(false);

    this.logoPreview.set(null);

    this.form.reset({
      name: '',
      slug: '',
      logo: '',
      description: '',
      isActive: true,
    });

  }

  // Generate URL Slug
  private generateSlug(value: string): string {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // Manual Slug Change
  onSlugChange(): void {

    const slug = this.form.controls.slug.value ?? '';

    this.form.controls.slug.setValue(
      this.generateSlug(slug),
      { emitEvent: false },
    );

  }

  // Load Brand For Editing
  private loadBrand(id: string): void {

    this.isLoading.set(true);

    this.brandService.getBrandById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (brand) => {

          if (!brand) {
            this.toastr.error('Brand not found.');
            this.router.navigate(['/admin/brands/view']);
            this.isLoading.set(false);
            return;
          }

          this.form.patchValue({
            name: brand.name ?? '',
            slug: brand.slug ?? '',
            logo: brand.logo ?? '',
            description: brand.description ?? '',
            isActive: brand.isActive ?? true,
          });

          // Keep Existing Logo
          this.logoFile = null;
          this.logoPreview.set(brand.logo || null);

          this.form.markAsPristine();

          this.isLoading.set(false);

        },

        error: (error) => {

          console.error('Load brand error:', error);

          this.toastr.error('Unable to load brand.');

          this.isLoading.set(false);

        },

      });

  }

  // Select Brand Logo
  onFileSelected(event: Event, type: 'logo'): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {

      this.toastr.error('Please select a PNG, JPG or WEBP image.');

      input.value = '';
      return;

    }

    if (file.size > this.maxFileSize) {

      this.toastr.error('Image size must not exceed 5MB.');

      input.value = '';
      return;

    }

    this.logoFile = file;

    const reader = new FileReader();

    reader.onload = () => {

      this.logoPreview.set(reader.result as string);

      // The actual upload will happen on submit.
      this.form.controls.logo.setValue(
        this.form.controls.logo.value || 'pending-upload',
      );

      this.form.controls.logo.markAsDirty();
      this.form.controls.logo.markAsTouched();

    };

    reader.onerror = () => {

      this.toastr.error('Unable to preview the selected image.');

      this.logoFile = null;

      // Restore the previous URL if editing.
      if (this.isEditMode()) {
        this.form.controls.logo.setValue(
          this.logoPreview() ?? '',
        );
      } else {
        this.form.controls.logo.setValue('');
        this.logoPreview.set(null);
      }

      input.value = '';

    };

    reader.readAsDataURL(file);

  }

  // Remove Brand Logo
  removeImage(type: 'logo'): void {

    this.logoFile = null;

    this.logoPreview.set(null);

    this.form.controls.logo.setValue('');

    this.form.controls.logo.markAsTouched();
    this.form.controls.logo.markAsDirty();

  }

  // Upload Logo To Cloudinary
  private async uploadLogo(): Promise<string> {

    // No new image selected: keep existing logo URL.
    if (!this.logoFile) {
      return this.form.controls.logo.value ?? '';
    }

    this.isUploading.set(true);
    this.uploadProgress.set(0);

    try {

      const response = await firstValueFrom(
        this.cloudinary.uploadImage(this.logoFile).pipe(

          filter(
            (
              event: HttpEvent<CloudinaryUploadResponse>,
            ): event is HttpResponse<CloudinaryUploadResponse> =>
              event instanceof HttpResponse,
          ),

        ),
      );

      const imageUrl = response.body?.secure_url;

      if (!imageUrl) {
        throw new Error('Cloudinary did not return an image URL.');
      }

      this.uploadProgress.set(100);

      return imageUrl;

    } finally {

      this.isUploading.set(false);

    }

  }

  // Submit Brand
  async submit(): Promise<void> {

    if (this.isSaving()) return;

    if (this.form.invalid) {

      this.form.markAllAsTouched();

      this.toastr.warning('Please complete all required fields.');

      return;

    }

    if (!this.form.controls.logo.value) {

      this.toastr.warning('Please upload a brand logo.');

      return;

    }

    this.isSaving.set(true);

    try {

      // Upload new logo or preserve the existing one.
      const logo = await this.uploadLogo();

      if (!logo || logo === 'pending-upload') {
        throw new Error('Brand logo is missing.');
      }

      const formValue = this.form.getRawValue();

      const brandData: BrandData = {
        name: formValue.name!.trim(),
        slug: formValue.slug!.trim(),
        logo,
        description: formValue.description?.trim() ?? '',
        isActive: formValue.isActive ?? true,
      };

      if (this.isEditMode() && this.brandId) {

        // Update Existing Brand
        await this.brandService.updateBrand(
          this.brandId,
          {
            ...brandData,
            updatedAt: new Date(),
          },
        );

        this.toastr.success('Brand updated successfully.');

      } else {

        // Create New Brand
        await this.brandService.addBrand({
          ...brandData,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        this.toastr.success('Brand added successfully.');

      }

      await this.router.navigate(['/admin/brands/view']);

    } catch (error) {

      console.error('Brand save error:', error);

      this.toastr.error(
        this.isEditMode()
          ? 'Unable to update brand. Please try again.'
          : 'Unable to create brand. Please try again.',
      );

    } finally {

      this.isSaving.set(false);

    }

  }

}
