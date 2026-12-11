import { Component, computed, inject, signal } from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import { Cart } from '../../../../public/core/services/cart/cart';
import { OrderService } from '../../../../public/core/services/order/order';

import { OrderItem, ShippingAddress } from '../../../../public/core/models/shoe.model';

import { SHIPPING_OPTIONS } from '../../../../public/core/config/shipping.config';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);

  private readonly cartService = inject(Cart);
  private readonly orderService = inject(OrderService);

  readonly shippingOptions = SHIPPING_OPTIONS;

  readonly cartItems = this.cartService.items;
  readonly subtotal = this.cartService.subtotal;

  readonly selectedGovernorate = signal('');
  readonly shippingFee = computed(() => {
    const governorate = this.selectedGovernorate();

    return SHIPPING_OPTIONS.find((option) => option.value === governorate)?.fee ?? 0;
  });

  readonly total = computed(() => this.subtotal() + this.shippingFee());

  readonly submitting = signal(false);

  readonly checkoutForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(3)]],

    email: ['', Validators.email],

    phone: ['', [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]],

    governorate: ['', Validators.required],

    city: ['', [Validators.required, Validators.minLength(2)]],

    address: ['', [Validators.required, Validators.minLength(5)]],

    building: [''],
    apartment: [''],
    notes: [''],
  });

  onGovernorateChange(value: string): void {
    this.selectedGovernorate.set(value);
  }

  isInvalid(controlName: string): boolean {
    const control = this.checkoutForm.get(controlName);

    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  placeOrder(): void {
    if (this.submitting()) return;

    if (this.cartService.isEmpty()) {
      this.toastr.warning('Your shopping bag is empty.', 'Empty Bag');

      this.router.navigate(['/home']);
      return;
    }

    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();

      this.toastr.warning('Please complete all required fields.', 'Incomplete Information');

      return;
    }

    const formValue = this.checkoutForm.getRawValue();

    const shippingOption = SHIPPING_OPTIONS.find(
      (option) => option.value === formValue.governorate,
    );

    if (!shippingOption) {
      this.toastr.warning('Please select a valid shipping governorate.');
      return;
    }

    const items: OrderItem[] = this.cartItems().map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      productName: item.productName,
      color: item.color,
      colorCode: item.colorCode,
      size: item.size,
      price: Number(item.price),
      image: item.image,
      quantity: Number(item.quantity),
      total: Number(item.price) * Number(item.quantity),
    }));

    const customer: ShippingAddress = {
      fullName: formValue.fullName!.trim(),
      email: formValue.email?.trim() ?? '',
      phone: formValue.phone!.trim(),
      governorate: shippingOption.value,
      city: formValue.city!.trim(),
      address: formValue.address!.trim(),
      building: formValue.building?.trim() ?? '',
      apartment: formValue.apartment?.trim() ?? '',
      notes: formValue.notes?.trim() ?? '',
    };

    const subtotal = this.subtotal();
    const shippingFee = shippingOption.fee;

    const order = {
      items,
      customer,
      subtotal,
      shippingFee,
      total: subtotal + shippingFee,
      paymentMethod: 'COD' as const,
      paymentStatus: 'Pending' as const,
      status: 'Pending' as const,
    };

    this.submitting.set(true);

    this.orderService.createOrder(order).subscribe({
      next: (result) => {
        this.cartService.clear();

        this.toastr.success('Your order has been placed successfully.', 'Order Confirmed');

        this.router.navigate(['/order-success'], {
          queryParams: {
            orderNumber: result.orderNumber,
          },
        });
      },

      error: (error) => {
        console.error('Checkout Error:', error);

        this.submitting.set(false);

        this.toastr.error('Something went wrong. Please try again.', 'Order Failed');
      },
    });
  }
}
