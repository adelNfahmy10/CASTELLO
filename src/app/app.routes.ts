import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'home',
    loadComponent: () => import('./components/home/home').then((m) => m.Home),
  },
  {
    path: 'checkout',
    loadComponent: () => import('./components/checkout/checkout').then((m) => m.Checkout),
  },
  {
    path: 'order-success',
    loadComponent: () =>
      import('./components/order-success/order-success').then((m) => m.OrderSuccess),
  },
  {
    path: 'admin/products/add',
    loadComponent: () =>
      import('./components/product/add-product/add-product').then((m) => m.AddProduct),
  },
  {
    path: 'admin/orders',
    loadComponent: () => import('./components/admin/orders/orders').then((m) => m.Orders),
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
