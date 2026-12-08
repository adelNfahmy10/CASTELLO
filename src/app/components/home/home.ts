import {
  Component,
  ElementRef,
  HostListener,
  Inject,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  ViewEncapsulation,
  computed,
  signal,
} from '@angular/core';

import { isPlatformBrowser } from '@angular/common';
import { ToastrService } from 'ngx-toastr';

// ==========================================
// INTERFACES
// ==========================================

interface ShoeVariant {
  id: string;
  name: string;
  colorCode: string;
  image: string;
  sizes: string[];
}

interface Shoe {
  id: string;
  n: string;
  t: string;
  p: number;
  d: string;
  image: string;
  variants: ShoeVariant[];
}

interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  productName: string;
  color: string;
  colorCode: string;
  size: string;
  price: number;
  image: string;
  quantity: number;
}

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
export class Home implements OnDestroy {
  @ViewChild('vp') vpRef!: ElementRef<HTMLElement>;
  @ViewChild('track') trackRef!: ElementRef<HTMLElement>;

  private readonly isBrowser: boolean;

  // ==========================================
  // VARIANTS
  // ==========================================

  private createVariants(): ShoeVariant[] {
    return [
      {
        id: 'terracotta',
        name: 'Terracotta',
        colorCode: '#bd704d',
        image: 'assets/images/products/shoes-1.webp',
        sizes: ['7', '7.5', '8', '8.5', '9', '10', '11'],
      },
      {
        id: 'cream',
        name: 'Cream',
        colorCode: '#ded2b9',
        image: 'assets/images/products/shoes-2.png',
        sizes: ['7', '8', '8.5', '9', '9.5', '10', '12'],
      },
      {
        id: 'graphite',
        name: 'Graphite',
        colorCode: '#45484b',
        image: 'assets/images/products/shoes-1.webp',
        sizes: ['7.5', '8', '9', '9.5', '10', '10.5', '11'],
      },
    ];
  }

  // ==========================================
  // PRODUCTS
  // ==========================================

  readonly shoes: Shoe[] = [
    {
      id: 'terracotta-01',
      n: 'TERRACOTTA 01',
      t: 'Burnt orange & cream',
      p: 175,
      d: 'Heat-treated nubuck over a sculpted midsole. Built for the long way round: a warm, lived-in silhouette that wears in, never out.',
      image: 'assets/images/products/shoes-1.webp',
      variants: this.createVariants(),
    },
    {
      id: 'lagoon-02',
      n: 'LAGOON 02',
      t: 'Cobalt & white',
      p: 185,
      d: 'Breathable engineered mesh with a bold cobalt finish. A light, springy platform that keeps the pace from the first block to the last.',
      image: 'assets/images/products/shoes-1.webp',
      variants: this.createVariants(),
    },
    {
      id: 'basalto-03',
      n: 'BASALTO 03',
      t: 'Graphite & silver',
      p: 195,
      d: 'Layered technical panels in graphite with reflective silver trim. Structured at the heel, quiet in the city, sharp after dark.',
      image: 'assets/images/products/shoes-1.webp',
      variants: this.createVariants(),
    },
    {
      id: 'terracotta-04',
      n: 'TERRACOTTA 04',
      t: 'Burnt orange & cream',
      p: 175,
      d: 'A refined everyday silhouette with premium materials and a sculpted, comfortable midsole.',
      image: 'assets/images/products/shoes-1.webp',
      variants: this.createVariants(),
    },
    {
      id: 'lagoon-05',
      n: 'LAGOON 05',
      t: 'Cobalt & white',
      p: 185,
      d: 'Lightweight engineered mesh with a confident color profile and a flexible everyday construction.',
      image: 'assets/images/products/shoes-1.webp',
      variants: this.createVariants(),
    },
    {
      id: 'basalto-06',
      n: 'BASALTO 06',
      t: 'Graphite & silver',
      p: 195,
      d: 'Technical layered construction with a minimal graphite finish and subtle reflective details.',
      image: 'assets/images/products/shoes-1.webp',
      variants: this.createVariants(),
    },
    {
      id: 'basalto-07',
      n: 'BASALTO 07',
      t: 'Graphite & silver',
      p: 195,
      d: 'Technical layered construction with a minimal graphite finish and subtle reflective details.',
      image: 'assets/images/products/shoes-1.webp',
      variants: this.createVariants(),
    },
  ];

  readonly sizes = ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'];

  // ==========================================
  // SLIDER STATE
  // ==========================================

  readonly visibleCount = signal(3);
  readonly slideIndex = signal(0);

  readonly maxSlide = computed(() => Math.max(0, this.shoes.length - this.visibleCount()));

  readonly sliderTransform = computed(() => {
    const slideWidth = 100 / this.shoes.length;

    return `translate3d(-${this.slideIndex() * slideWidth}%, 0, 0)`;
  });

  // ==========================================
  // PRODUCT STATE
  // ==========================================

  readonly selectedIndex = signal<number | null>(null);
  readonly selectedSize = signal<string | null>(null);
  readonly selectedVariantId = signal<string | null>(null);

  readonly selectedShoe = computed(() => {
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
  ) {
    this.isBrowser = isPlatformBrowser(platformId);

    if (this.isBrowser) {
      this.visibleCount.set(window.innerWidth <= 760 ? 1 : 3);
    }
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

    this.selectedIndex.set(index);
    this.selectedSize.set(null);
    this.selectedVariantId.set(shoe.variants[0]?.id ?? null);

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
    const variant = this.selectedShoe()?.variants.find((item) => item.id === variantId);

    if (!variant) return;

    this.selectedVariantId.set(variantId);
    this.selectedSize.set(null);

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
  // SELECT SIZE
  // ==========================================

  selectSize(size: string): void {
    const variant = this.selectedVariant();

    if (!variant?.sizes.includes(size)) return;

    this.selectedSize.set(size);
  }

  // ==========================================
  // CLOSE PRODUCT DETAILS
  // ==========================================

  close(): void {
    this.selectedIndex.set(null);
    this.selectedSize.set(null);
    this.selectedVariantId.set(null);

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
          image: variant.image,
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
}
