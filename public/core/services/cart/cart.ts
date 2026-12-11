import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

import { CartItem } from '../../models/shoe.model';

@Injectable({
  providedIn: 'root',
})
export class Cart {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly storageKey = 'shop_cart';

  private readonly itemsState = signal<CartItem[]>(this.loadCart());

  readonly items = this.itemsState.asReadonly();

  readonly count = computed(() =>
    this.itemsState().reduce((total, item) => total + item.quantity, 0),
  );

  readonly subtotal = computed(() =>
    this.itemsState().reduce((total, item) => total + Number(item.price) * item.quantity, 0),
  );

  readonly isEmpty = computed(() => this.itemsState().length === 0);

  // ==========================================
  // LOAD CART
  // ==========================================

  private loadCart(): CartItem[] {
    if (!this.isBrowser) return [];

    try {
      const saved = localStorage.getItem(this.storageKey);

      if (!saved) return [];

      const parsed: CartItem[] = JSON.parse(saved);

      if (!Array.isArray(parsed)) return [];

      return parsed.filter(
        (item) =>
          item &&
          typeof item.key === 'string' &&
          typeof item.productId === 'string' &&
          typeof item.variantId === 'string' &&
          typeof item.size === 'string' &&
          Number.isFinite(Number(item.price)) &&
          Number.isFinite(Number(item.quantity)) &&
          Number(item.price) >= 0 &&
          Number(item.quantity) > 0,
      );
    } catch {
      return [];
    }
  }

  // ==========================================
  // SAVE CART
  // ==========================================

  private persist(): void {
    if (!this.isBrowser) return;

    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.itemsState()));
    } catch (error) {
      console.error('SHOP CART STORAGE ERROR:', error);
    }
  }

  // ==========================================
  // ADD ITEM
  // ==========================================

  addItem(item: CartItem): void {
    this.itemsState.update((items) => {
      const existing = items.find((current) => current.key === item.key);

      if (existing) {
        return items.map((current) =>
          current.key === item.key
            ? { ...current, quantity: current.quantity + item.quantity }
            : current,
        );
      }

      return [...items, item];
    });

    this.persist();
  }

  // ==========================================
  // QUANTITY
  // ==========================================

  increaseQuantity(key: string): void {
    this.itemsState.update((items) =>
      items.map((item) => (item.key === key ? { ...item, quantity: item.quantity + 1 } : item)),
    );

    this.persist();
  }

  decreaseQuantity(key: string): void {
    this.itemsState.update((items) =>
      items
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity - 1 } : item))
        .filter((item) => item.quantity > 0),
    );

    this.persist();
  }

  // ==========================================
  // REMOVE ITEM
  // ==========================================

  removeItem(key: string): void {
    this.itemsState.update((items) => items.filter((item) => item.key !== key));

    this.persist();
  }

  // ==========================================
  // CLEAR CART
  // ==========================================

  clear(): void {
    this.itemsState.set([]);

    this.persist();
  }

  // ==========================================
  // REPLACE CART
  // ==========================================

  setItems(items: CartItem[]): void {
    this.itemsState.set(items);

    this.persist();
  }
}
