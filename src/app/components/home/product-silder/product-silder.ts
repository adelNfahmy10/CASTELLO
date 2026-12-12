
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

import { DecimalPipe, isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';

import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';

import { Shoe } from '../../../../../public/core/models/shoe.model';
import { Product } from '../../../../../public/core/services/product/product';
import { Cart } from '../../../../../public/core/services/cart/cart';

@Component({
  selector: 'app-product-silder',
  imports: [DecimalPipe],
  templateUrl: './product-silder.html',
  styleUrl: './product-silder.scss',
  encapsulation: ViewEncapsulation.None,
})
export class ProductSilder implements OnInit, OnDestroy {
  @ViewChild('vp') vpRef!: ElementRef<HTMLElement>;
  @ViewChild('track') trackRef!: ElementRef<HTMLElement>;
  @ViewChild('galleryTrack') galleryTrack?: ElementRef<HTMLDivElement>;

  private readonly isBrowser: boolean;

  private readonly cartService = inject(Cart);
  private readonly router = inject(Router);

  private productsSubscription?: Subscription;

  // ==========================================
  // PRODUCTS
  // ==========================================

  readonly shoes: Shoe[] = [
    {
      id: 'store-product-001',
      n: 'NIKE AIR MAX 90',
      t: 'Triple White',
      d: 'Classic everyday sneaker with timeless streetwear style.',
      p: 3200,
      image: 'https://pngimg.com/uploads/converse/converse_PNG9.png',
      variants: [
        {
          id: 'variant-001-white',
          name: 'White',
          colorCode: '#f2f2f2',
          image: 'https://pngimg.com/uploads/converse/converse_PNG9.png',
          images: [
            'https://pngimg.com/uploads/converse/converse_PNG9.png',
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-001-black',
          name: 'Black',
          colorCode: '#171717',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
    {
      id: 'store-product-002',
      n: 'ADIDAS ULTRABOOST',
      t: 'Core Black',
      d: 'Lightweight running-inspired sneaker for everyday comfort.',
      p: 4100,
      image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
      variants: [
        {
          id: 'variant-002-black',
          name: 'Black',
          colorCode: '#202020',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-002-white',
          name: 'White',
          colorCode: '#eeeeee',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
    {
      id: 'store-product-003',
      n: 'NIKE AIR FORCE 1 LOW',
      t: 'White Edition',
      d: 'A clean streetwear essential with a bold silhouette.',
      p: 3500,
      image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
      variants: [
        {
          id: 'variant-003-white',
          name: 'White',
          colorCode: '#f5f5f5',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          ],
          sizes: ['39', '40', '41', '42', '43'],
        },
        {
          id: 'variant-003-grey',
          name: 'Grey',
          colorCode: '#999999',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5797.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5797.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
      ],
    },
    {
      id: 'store-product-004',
      n: 'NEW BALANCE 530',
      t: 'Silver Metallic',
      d: 'Retro running design with a modern lifestyle finish.',
      p: 3850,
      image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5787.png',
      variants: [
        {
          id: 'variant-004-silver',
          name: 'Silver',
          colorCode: '#b9bec4',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5787.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5787.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-004-blue',
          name: 'Blue',
          colorCode: '#416b9b',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
    {
      id: 'store-product-005',
      n: 'NIKE AIR JORDAN 1',
      t: 'Red Black',
      d: 'Iconic basketball-inspired design for a standout look.',
      p: 4600,
      image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
      variants: [
        {
          id: 'variant-005-red',
          name: 'Red Black',
          colorCode: '#c62828',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-005-white',
          name: 'White',
          colorCode: '#eeeeee',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
    {
      id: 'store-product-006',
      n: 'PUMA RS-X',
      t: 'Orange Energy',
      d: 'Bold chunky sneaker with a sporty modern attitude.',
      p: 2950,
      image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
      variants: [
        {
          id: 'variant-006-orange',
          name: 'Orange',
          colorCode: '#f47721',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5823.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-006-black',
          name: 'Black',
          colorCode: '#171717',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
    {
      id: 'store-product-007',
      n: 'ASICS GEL-KAYANO',
      t: 'Performance Blue',
      d: 'Supportive running-inspired footwear for active days.',
      p: 4300,
      image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5787.png',
      variants: [
        {
          id: 'variant-007-blue',
          name: 'Blue',
          colorCode: '#1769aa',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5787.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5787.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-007-grey',
          name: 'Grey',
          colorCode: '#a5a5a5',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5797.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5797.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
    {
      id: 'store-product-008',
      n: 'CONVERSE CHUCK 70',
      t: 'Classic Black',
      d: 'An everyday classic with a minimal timeless profile.',
      p: 2200,
      image: 'https://pngimg.com/uploads/converse/converse_PNG9.png',
      variants: [
        {
          id: 'variant-008-black',
          name: 'Black',
          colorCode: '#171717',
          image: 'https://pngimg.com/uploads/converse/converse_PNG9.png',
          images: [
            'https://pngimg.com/uploads/converse/converse_PNG9.png',
          ],
          sizes: ['39', '40', '41', '42', '43'],
        },
        {
          id: 'variant-008-white',
          name: 'White',
          colorCode: '#eeeeee',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5783.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
      ],
    },
    {
      id: 'store-product-009',
      n: 'ADIDAS SAMBA OG',
      t: 'White Green',
      d: 'Low-profile heritage sneaker with a clean casual look.',
      p: 3400,
      image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5797.png',
      variants: [
        {
          id: 'variant-009-green',
          name: 'White Green',
          colorCode: '#34764a',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5797.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5797.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-009-black',
          name: 'White Black',
          colorCode: '#222222',
          image: 'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          images: [
            'https://pngimg.com/uploads/running_shoes/running_shoes_PNG5821.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
    {
      id: 'store-product-010',
      n: 'NIKE ZOOM X VOMERO PLUS',
      t: 'Orange Pulse',
      d: 'Premium cushioned running silhouette with a bold finish.',
      p: 3750,
      image: 'https://res.cloudinary.com/anfahmy/image/upload/v1796761952/mens-nike-vomero-plus-orangepulse_hotlava_totalorange_black-hv8150-801-3-Photoroom_dxh1fa.png',
      variants: [
        {
          id: 'variant-010-orange',
          name: 'Orange',
          colorCode: '#ff7f00',
          image: 'https://res.cloudinary.com/anfahmy/image/upload/v1796761952/mens-nike-vomero-plus-orangepulse_hotlava_totalorange_black-hv8150-801-3-Photoroom_dxh1fa.png',
          images: [
            'https://res.cloudinary.com/anfahmy/image/upload/v1796761952/Mens-Nike-Vomero-Plus-OrangePulse_HotLava_TotalOrange_Black-HV8150-801-4-Photoroom_d8btu6.png',
            'https://res.cloudinary.com/anfahmy/image/upload/v1796761950/mens-nike-vomero-plus-orangepulse_hotlava_totalorange_black-hv8150-801-2-Photoroom_qizoss.png',
            'https://res.cloudinary.com/anfahmy/image/upload/v1796761956/mens-nike-vomero-plus-orangepulse_hotlava_totalorange_black-hv8150-801-5-Photoroom_w1jmy6.png',
          ],
          sizes: ['40', '41', '42', '43', '44'],
        },
        {
          id: 'variant-010-blue',
          name: 'White Blue',
          colorCode: '#0170b6',
          image: 'https://res.cloudinary.com/anfahmy/image/upload/v1796762168/NIKE_VOMERO_PLUS_33-Photoroom_qgidaj.png',
          images: [
            'https://res.cloudinary.com/anfahmy/image/upload/v1796762168/NIKE_VOMERO_PLUS_33-Photoroom_qgidaj.png',
            'https://res.cloudinary.com/anfahmy/image/upload/v1796762169/NIKE_VOMERO_PLUS_35-Photoroom_pb3ebv.png',
          ],
          sizes: ['41', '42', '43', '44', '45'],
        },
      ],
    },
  ];

  readonly productsLoaded = signal(true);
  readonly loadingProducts = signal(false);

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

  // Background moves in the opposite direction of the product track.
  // The movement is intentionally slower to create a subtle parallax effect.
  readonly sceneShift = computed(() => {
    const index = this.slideIndex();

    const step = this.visibleCount() === 1 ? 10 : 20;

    return index * step;
  });

  // ==========================================
  // PRODUCT STATE
  // ==========================================

  readonly selectedIndex = signal<number | null>(null);
  readonly selectedSize = signal<string | null>(null);
  readonly selectedVariantId = signal<string | null>(null);

  readonly selectedImage = signal<string | null>(null);

  readonly selectedShoe = computed(() => {
    this.productsVersion();

    const index = this.selectedIndex();

    return index === null ? null : this.shoes[index];
  });

  readonly selectedVariant = computed(() => {
    const shoe = this.selectedShoe();

    return (
      shoe?.variants.find(
        (variant) => variant.id === this.selectedVariantId(),
      ) ??
      shoe?.variants[0] ??
      null
    );
  });

  readonly availableSizes = computed(() => {
    return this.selectedVariant()?.sizes ?? [];
  });

  // ==========================================
  // CART STATE
  // ==========================================

  readonly cartItems = this.cartService.items;

  readonly cartOpen = signal(false);
  readonly addingToCart = signal(false);

  readonly bagCount = this.cartService.count;
  readonly cartSubtotal = this.cartService.subtotal;

  // ==========================================
  // TIMERS / ANIMATION FRAMES
  // ==========================================

  private addingTimer?: ReturnType<typeof setTimeout>;

  private resizeFrame?: number;

  private openFrame?: number;

  // ==========================================
  // GALLERY DRAG STATE
  // ==========================================

  private isGalleryDragging = false;

  private galleryStartX = 0;

  private galleryScrollLeft = 0;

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

    // Static products are currently used.
    // this.loadProducts();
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

        console.log('STORE PRODUCTS:', this.shoes);
      },

      error: (error: any) => {
        console.group('STORE - LOAD PRODUCTS ERROR');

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

    this.selectedImage.set(
      firstVariant?.images?.[0] ||
      firstVariant?.image ||
      shoe.image ||
      null,
    );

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

    this.selectedImage.set(
      variant.images?.[0] ||
      variant.image ||
      shoe?.image ||
      null,
    );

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

    const cartItem = {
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
    };

    this.cartService.addItem(cartItem);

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
    this.cartService.increaseQuantity(key);
  }

  decreaseQuantity(key: string): void {
    this.cartService.decreaseQuantity(key);
  }

  removeFromCart(key: string): void {
    this.cartService.removeItem(key);

    this.showToast('Product removed from your bag.', 'success');
  }

  clearCart(): void {
    this.cartService.clear();

    this.showToast('Your bag has been cleared.', 'success');
  }

  // ==========================================
  // CHECKOUT
  // ==========================================

  checkout(): void {
    if (this.cartService.isEmpty()) {
      this.showToast('Your bag is empty.', 'error');

      return;
    }

    this.closeCart();

    this.router.navigate(['/checkout']);
  }

  // ==========================================
  // TOASTR
  // ==========================================

  private showToast(
    message: string,
    type: 'success' | 'error' | 'info' = 'success',
  ): void {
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
        this.toastr.success(message, 'STORE', options);
        break;

      case 'error':
        this.toastr.error(message, 'STORE', options);
        break;

      case 'info':
        this.toastr.info(message, 'STORE', options);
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

    const cy =
      bay.offsetTop +
      bay.offsetHeight * 0.66 -
      shoe.offsetHeight * 0.5;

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
  // GALLERY SCROLL
  // ==========================================

  scrollGallery(direction: 'left' | 'right'): void {
    const element = this.galleryTrack?.nativeElement;

    if (!element) return;

    element.scrollBy({
      left: direction === 'right' ? 220 : -220,
      behavior: 'smooth',
    });
  }

  // ==========================================
  // GALLERY DRAG
  // ==========================================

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
}
