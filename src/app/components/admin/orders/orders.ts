import { Component, OnDestroy, computed, inject, signal } from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Subscription } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

import { OrderService } from '../../../../../public/core/services/order/order';
import { Order, OrderStatus } from '../../../../../public/core/models/shoe.model';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './orders.html',
  styleUrl: './orders.scss',
})
export class Orders implements OnDestroy {
  private readonly orderService = inject(OrderService);
  private readonly toastr = inject(ToastrService);

  private ordersSubscription?: Subscription;

  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly updating = signal(false);

  readonly searchTerm = signal('');
  readonly selectedStatus = signal('All');
  readonly selectedOrder = signal<Order | null>(null);

  readonly statuses: OrderStatus[] = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

  readonly statusFilters: Array<'All' | OrderStatus> = [
    'All',
    'Pending',
    'Confirmed',
    'Shipped',
    'Delivered',
    'Cancelled',
  ];

  readonly filteredOrders = computed(() => {
    const orders = this.orders();
    const search = this.searchTerm().trim().toLowerCase();
    const status = this.selectedStatus();

    return orders.filter((order) => {
      const matchesStatus = status === 'All' || order.status === status;

      const matchesSearch =
        !search ||
        order.orderNumber?.toLowerCase().includes(search) ||
        order.customer?.fullName?.toLowerCase().includes(search) ||
        order.customer?.phone?.toLowerCase().includes(search);

      return matchesStatus && matchesSearch;
    });
  });

  constructor() {
    this.loadOrders();
  }

  getStatusCount(status: 'All' | OrderStatus): number {
    if (status === 'All') {
      return this.orders().length;
    }

    return this.orders().filter((order) => order.status === status).length;
  }

  loadOrders(): void {
    this.loading.set(true);
    this.ordersSubscription?.unsubscribe();

    this.ordersSubscription = this.orderService.getOrders().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },

      error: (error) => {
        console.error('Orders loading error:', error);

        this.loading.set(false);
        this.toastr.error('Unable to load orders.', 'Loading Error');
      },
    });
  }

  setSearch(value: string): void {
    this.searchTerm.set(value);
  }

  setStatus(value: string): void {
    this.selectedStatus.set(value);
  }

  openOrder(order: Order): void {
    this.selectedOrder.set(order);
  }

  closeOrder(): void {
    if (this.updating()) return;

    this.selectedOrder.set(null);
  }

  updateStatus(order: Order, status: OrderStatus): void {
    if (!order.id || this.updating()) return;
    if (order.status === status) return;

    this.updating.set(true);

    this.orderService.updateOrderStatus(order.id, status).subscribe({
      next: () => {
        this.updating.set(false);

        const updatedOrder: Order = {
          ...order,
          status,
        };

        this.orders.update((orders) =>
          orders.map((item) => (item.id === order.id ? updatedOrder : item)),
        );

        this.selectedOrder.set(updatedOrder);

        this.toastr.success(`Order status updated to ${status}.`, 'Updated');
      },

      error: (error) => {
        console.error('Status update error:', error);

        this.updating.set(false);

        this.toastr.error('Could not update order status.', 'Update Failed');
      },
    });
  }

  private parseDate(value: unknown): Date | null {
    if (!value) return null;

    try {
      let date: Date;

      if (
        typeof value === 'object' &&
        value !== null &&
        'toDate' in value &&
        typeof value.toDate === 'function'
      ) {
        date = value.toDate();
      } else {
        date = new Date(value as string | number | Date);
      }

      return Number.isNaN(date.getTime()) ? null : date;
    } catch {
      return null;
    }
  }

  getOrderDate(value: unknown): string {
    const date = this.parseDate(value);

    if (!date) return '—';

    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  getStatusClass(status: string): string {
    return status.toLowerCase();
  }

  trackOrder(_index: number, order: Order): string {
    return order.id || order.orderNumber;
  }

  ngOnDestroy(): void {
    this.ordersSubscription?.unsubscribe();
  }
}
