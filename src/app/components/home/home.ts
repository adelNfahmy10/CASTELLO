import {
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  ViewChild,
  ViewEncapsulation,
  computed,
  inject,
  signal,
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { CartItem, Shoe } from '../../../../public/core/models/shoe.model';
import { Product } from '../../../../public/core/services/product/product';

// ==========================================
// COMPONENT
// ==========================================

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  encapsulation: ViewEncapsulation.None,
})
export class Home implements OnInit, OnDestroy {
  @ViewChild('vp') vpRef!: ElementRef<HTMLElement>;
  @ViewChild('track') trackRef!: ElementRef<HTMLElement>;

  private readonly isBrowser: boolean;

  private productsSubscription?: Subscription;

  // ==========================================
  // PRODUCTS
  // ==========================================

  readonly shoes: Shoe[] = [];

  readonly productsLoaded = signal(false);
  readonly loadingProducts = signal(true);

  private readonly productsVersion = signal(0);

  // ==========================================
  // SLIDER STATE
  // ==========================================

  readonly visibleCount = signal(3);
  readonly slideIndex = signal(0);

  readonly maxSlide = computed(() => {
    this.productsVersion();

    return Math.max(0, this.shoes.length - this.visibleCount());
  });

  readonly sliderTransform = computed(() => {
    this.productsVersion();

    if (!this.shoes.length) {
      return 'translate3d(0, 0, 0)';
    }

    const slideWidth = 100 / this.shoes.length;

    return `translate3d(-${this.slideIndex() * slideWidth}%, 0, 0)`;
  });

  // ==========================================
  // PRODUCT STATE
  // ==========================================

  readonly selectedIndex = signal<number | null>(null);
  readonly selectedSize = signal<string | null>(null);
  readonly selectedVariantId = signal<string | null>(null);

  // Currently displayed image from selected variant
  readonly selectedImage = signal<string | null>(null);

  readonly selectedShoe = computed(() => {
    this.productsVersion();

    const index = this.selectedIndex();

    return index === null ? null : this.shoes[index];
  });

  readonly selectedVariant = computed(() => {
    const shoe = this.selectedShoe();

    return (
      shoe?.variants.find((variant) => variant.id === this.selectedVariantId()) ??
      shoe?.variants[0] ??
      null
    );
  });

  // Available sizes for the selected color
  readonly availableSizes = computed(() => {
    return this.selectedVariant()?.sizes ?? [];
  });

  // ==========================================
  // CART STATE
  // ==========================================

  readonly cartItems = signal<CartItem[]>([]);
  readonly cartOpen = signal(false);
  readonly addingToCart = signal(false);

  readonly bagCount = computed(() =>
    this.cartItems().reduce((total, item) => total + item.quantity, 0),
  );

  readonly cartSubtotal = computed(() =>
    this.cartItems().reduce((total, item) => total + item.price * item.quantity, 0),
  );

  // ==========================================
  // TIMERS / ANIMATION FRAMES
  // ==========================================

  private addingTimer?: ReturnType<typeof setTimeout>;
  private resizeFrame?: number;
  private openFrame?: number;

  // ==========================================
  // CONSTRUCTOR
  // ==========================================

  constructor(
    @Inject(PLATFORM_ID) platformId: object,
    private readonly toastr: ToastrService,
    private readonly productService: Product,
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (this.isBrowser) {
      this.visibleCount.set(window.innerWidth <= 760 ? 1 : 3);
    }
  }

  // ==========================================
  // INIT
  // ==========================================

  ngOnInit(): void {
    if (!this.isBrowser) return;

    this.loadProducts();
  }
  // ==========================================
  // LOAD PRODUCTS FROM FIRESTORE
  // ==========================================

  private loadProducts(): void {
    this.loadingProducts.set(true);

    this.productsSubscription = this.productService.getProducts().subscribe({
      next: (products) => {
        const normalizedProducts: Shoe[] = products.map((shoe) => ({
          ...shoe,

          image: shoe.image || shoe.variants?.[0]?.image || '',

          variants: (shoe.variants ?? []).map((variant) => {
            const images = [...new Set((variant.images ?? []).filter(Boolean))];

            const image = variant.image || images[0] || shoe.image || '';

            return {
              ...variant,
              image,
              images: images.length ? images : image ? [image] : [],
              sizes: (variant.sizes ?? []).map(String),
            };
          }),
        }));

        this.shoes.splice(0, this.shoes.length, ...normalizedProducts);

        this.productsVersion.update((version) => version + 1);

        this.slideIndex.update((index) => Math.min(index, this.maxSlide()));

        const currentIndex = this.selectedIndex();

        if (currentIndex !== null && !this.shoes[currentIndex]) {
          this.close();
        }

        this.productsLoaded.set(true);
        this.loadingProducts.set(false);

        this.updateSliderPosition();

        console.log('CASTELLO PRODUCTS:', this.shoes);
      },

      error: (error: any) => {
        console.group('CASTELLO - LOAD PRODUCTS ERROR');

        console.log('Error code:', error?.code);
        console.log('Error message:', error?.message);
        console.log('Full error:', error);

        console.groupEnd();

        this.loadingProducts.set(false);
        this.productsLoaded.set(true);

        this.showToast(error?.message || 'Failed to load products.', 'error');
      },
    });
  }

  // ==========================================
  // SLIDER NAVIGATION
  // ==========================================

  previousSlide(): void {
    if (this.selectedIndex() !== null) return;

    this.slideIndex.update((index) => Math.max(0, index - 1));

    this.updateSliderPosition();
  }

  nextSlide(): void {
    if (this.selectedIndex() !== null) return;

    this.slideIndex.update((index) => Math.min(this.maxSlide(), index + 1));

    this.updateSliderPosition();
  }

  private updateSliderPosition(): void {
    if (!this.isBrowser) return;

    const track = this.trackRef?.nativeElement;

    if (!track) return;

    track.style.transform = this.sliderTransform();
  }

  // ==========================================
  // OPEN PRODUCT DETAILS
  // ==========================================

  open(index: number): void {
    const shoe = this.shoes[index];

    if (!shoe) return;

    const firstVariant = shoe.variants[0];

    this.selectedIndex.set(index);
    this.selectedSize.set(null);

    this.selectedVariantId.set(firstVariant?.id ?? null);

    this.selectedImage.set(firstVariant?.images?.[0] || firstVariant?.image || shoe.image || null);

    this.cancelOpenFrame();

    if (!this.isBrowser) return;

    this.openFrame = window.requestAnimationFrame(() => {
      this.openFrame = window.requestAnimationFrame(() => {
        this.scheduleZoom(index);
      });
    });
  }

  private scheduleZoom(index: number): void {
    if (!this.isBrowser || this.selectedIndex() !== index) {
      return;
    }

    const track = this.trackRef?.nativeElement;
    const bays = track?.querySelectorAll<HTMLElement>('.bay');
    const bay = bays?.[index];

    const img = bay?.querySelector<HTMLImageElement>('.shoe img');

    if (!bay || !img) return;

    if (!img.complete || !img.naturalWidth) {
      img.addEventListener(
        'load',
        () => {
          if (this.selectedIndex() !== index) return;

          this.openFrame = window.requestAnimationFrame(() => {
            this.frame(index);
          });
        },
        { once: true },
      );

      return;
    }

    this.frame(index);
  }

  // ==========================================
  // SELECT VARIANT
  // ==========================================

  selectVariant(variantId: string): void {
    const shoe = this.selectedShoe();

    const variant = shoe?.variants.find((item) => item.id === variantId);

    if (!variant) return;

    this.selectedVariantId.set(variantId);
    this.selectedSize.set(null);

    // Show the first image of the newly selected variant
    this.selectedImage.set(variant.images?.[0] || variant.image || shoe?.image || null);

    const index = this.selectedIndex();

    if (index === null || !this.isBrowser) return;

    this.cancelOpenFrame();

    this.openFrame = window.requestAnimationFrame(() => {
      this.openFrame = window.requestAnimationFrame(() => {
        this.scheduleZoom(index);
      });
    });
  }

  // ==========================================
  // SELECT GALLERY IMAGE
  // ==========================================

  selectImage(image: string): void {
    if (!image) return;

    const variant = this.selectedVariant();

    // Only allow images belonging to the selected variant
    if (!variant?.images?.includes(image)) return;

    this.selectedImage.set(image);

    const index = this.selectedIndex();

    if (index === null || !this.isBrowser) return;

    this.cancelOpenFrame();

    this.openFrame = window.requestAnimationFrame(() => {
      this.frame(index);
    });
  }

  // ==========================================
  // SELECT SIZE
  // ==========================================

  selectSize(size: string): void {
    if (!this.availableSizes().includes(size)) return;

    this.selectedSize.set(size);
  }

  // ==========================================
  // CLOSE PRODUCT DETAILS
  // ==========================================

  close(): void {
    this.selectedIndex.set(null);
    this.selectedSize.set(null);
    this.selectedVariantId.set(null);
    this.selectedImage.set(null);

    this.cancelOpenFrame();

    if (!this.isBrowser) return;

    const track = this.trackRef?.nativeElement;

    if (track) {
      track.style.transform = this.sliderTransform();
    }
  }

  // ==========================================
  // ADD TO BAG
  // ==========================================

  addToBag(): void {
    const shoe = this.selectedShoe();
    const variant = this.selectedVariant();
    const size = this.selectedSize();

    if (!shoe || !variant) return;

    if (!size) {
      this.showToast('Please select a size first.', 'error');

      return;
    }

    if (!variant.sizes.includes(size)) {
      this.showToast('This size is not available.', 'error');

      return;
    }

    const key = `${shoe.id}_${variant.id}_${size}`;

    this.cartItems.update((items) => {
      const existing = items.find((item) => item.key === key);

      if (existing) {
        return items.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item,
        );
      }

      return [
        ...items,
        {
          key,
          productId: shoe.id,
          variantId: variant.id,
          productName: shoe.n,
          color: variant.name,
          colorCode: variant.colorCode,
          size,
          price: shoe.p,
          image: this.selectedImage() || variant.image || shoe.image,
          quantity: 1,
        },
      ];
    });

    this.addingToCart.set(true);

    this.showToast('Product added to your bag.', 'success');

    if (this.isBrowser) {
      if (this.addingTimer) {
        clearTimeout(this.addingTimer);
      }

      this.addingTimer = setTimeout(() => {
        this.addingToCart.set(false);
        this.addingTimer = undefined;
      }, 650);
    }

    this.cartOpen.set(true);
  }

  // ==========================================
  // CART ACTIONS
  // ==========================================

  openCart(): void {
    this.cartOpen.set(true);
  }

  closeCart(): void {
    this.cartOpen.set(false);
  }

  increaseQuantity(key: string): void {
    this.cartItems.update((items) =>
      items.map((item) =>
        item.key === key
          ? {
              ...item,
              quantity: item.quantity + 1,
            }
          : item,
      ),
    );
  }

  decreaseQuantity(key: string): void {
    this.cartItems.update((items) =>
      items
        .map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: item.quantity - 1,
              }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  removeFromCart(key: string): void {
    this.cartItems.update((items) => items.filter((item) => item.key !== key));

    this.showToast('Product removed from your bag.', 'success');
  }

  clearCart(): void {
    this.cartItems.set([]);

    this.showToast('Your bag has been cleared.', 'success');
  }

  // ==========================================
  // CHECKOUT
  // ==========================================

  checkout(): void {
    if (!this.cartItems().length) {
      this.showToast('Your bag is empty.', 'error');

      return;
    }

    this.showToast('Checkout will be available soon.', 'info');
  }

  // ==========================================
  // TOASTR
  // ==========================================

  private showToast(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    if (!this.isBrowser) return;

    const options = {
      timeOut: 2500,
      progressBar: true,
      closeButton: true,
      positionClass: 'toast-bottom-right',
      preventDuplicates: true,
    };

    switch (type) {
      case 'success':
        this.toastr.success(message, 'CASTELLO', options);
        break;

      case 'error':
        this.toastr.error(message, 'CASTELLO', options);
        break;

      case 'info':
        this.toastr.info(message, 'CASTELLO', options);
        break;
    }
  }

  // ==========================================
  // PRODUCT ZOOM / POSITION
  // ==========================================

  private frame(index: number): void {
    if (!this.isBrowser || this.selectedIndex() !== index) {
      return;
    }

    const vp = this.vpRef?.nativeElement;
    const track = this.trackRef?.nativeElement;

    if (!vp || !track) return;

    const bays = track.querySelectorAll<HTMLElement>('.bay');
    const bay = bays[index];

    if (!bay) return;

    const shoe = bay.querySelector<HTMLElement>('.shoe');

    if (!shoe || !shoe.offsetWidth || !shoe.offsetHeight) {
      return;
    }

    const W = vp.clientWidth;
    const H = vp.clientHeight;

    const isMobile = W <= 760;

    const cx = bay.offsetLeft + bay.offsetWidth * 0.5;

    const cy = bay.offsetTop + bay.offsetHeight * 0.66 - shoe.offsetHeight * 0.5;

    const targetWidth = isMobile ? W * 0.8 : W * 0.5;

    const scale = targetWidth / shoe.offsetWidth;

    const tx = (isMobile ? W * 0.5 : W * 0.66) - scale * cx;

    const ty = (isMobile ? H * 0.3 : H * 0.52) - scale * cy;

    track.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
  }

  // ==========================================
  // KEYBOARD EVENTS
  // ==========================================

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.cartOpen()) {
      this.closeCart();
      return;
    }

    if (event.key === 'Escape' && this.selectedIndex() !== null) {
      this.close();
      return;
    }

    if (this.selectedIndex() !== null || this.cartOpen()) {
      return;
    }

    if (event.key === 'ArrowRight') {
      this.nextSlide();
    }

    if (event.key === 'ArrowLeft') {
      this.previousSlide();
    }
  }

  // ==========================================
  // WINDOW RESIZE
  // ==========================================

  @HostListener('window:resize')
  onResize(): void {
    if (!this.isBrowser) return;

    const newVisibleCount = window.innerWidth <= 760 ? 1 : 3;

    if (this.visibleCount() !== newVisibleCount) {
      this.visibleCount.set(newVisibleCount);

      this.slideIndex.update((index) => Math.min(index, this.maxSlide()));
    }

    if (this.resizeFrame !== undefined) {
      window.cancelAnimationFrame(this.resizeFrame);
    }

    this.resizeFrame = window.requestAnimationFrame(() => {
      this.resizeFrame = undefined;

      const index = this.selectedIndex();

      if (index !== null) {
        this.frame(index);
      } else {
        this.updateSliderPosition();
      }
    });
  }

  // ==========================================
  // CANCEL OPEN ANIMATION
  // ==========================================

  private cancelOpenFrame(): void {
    if (this.isBrowser && this.openFrame !== undefined) {
      window.cancelAnimationFrame(this.openFrame);
      this.openFrame = undefined;
    }
  }

  // ==========================================
  // DESTROY
  // ==========================================

  ngOnDestroy(): void {
    this.productsSubscription?.unsubscribe();

    if (this.isBrowser) {
      if (this.resizeFrame !== undefined) {
        window.cancelAnimationFrame(this.resizeFrame);
      }

      this.cancelOpenFrame();
    }

    if (this.addingTimer !== undefined) {
      clearTimeout(this.addingTimer);
    }
  }
  @ViewChild('galleryTrack')
  galleryTrack?: ElementRef<HTMLDivElement>;

  scrollGallery(direction: 'left' | 'right'): void {
    const element = this.galleryTrack?.nativeElement;

    if (!element) return;

    element.scrollBy({
      left: direction === 'right' ? 220 : -220,
      behavior: 'smooth',
    });
  }

  private isGalleryDragging = false;
  private galleryStartX = 0;
  private galleryScrollLeft = 0;

  startGalleryDrag(event: MouseEvent): void {
    const element = this.galleryTrack?.nativeElement;

    if (!element || event.button !== 0) return;

    this.isGalleryDragging = true;
    this.galleryStartX = event.clientX;
    this.galleryScrollLeft = element.scrollLeft;

    element.classList.add('dragging');
  }

  moveGalleryDrag(event: MouseEvent): void {
    if (!this.isGalleryDragging) return;

    const element = this.galleryTrack?.nativeElement;

    if (!element) return;

    event.preventDefault();

    const distance = event.clientX - this.galleryStartX;

    element.scrollLeft = this.galleryScrollLeft - distance;
  }

  endGalleryDrag(): void {
    this.isGalleryDragging = false;
    this.galleryTrack?.nativeElement.classList.remove('dragging');
  }
}
