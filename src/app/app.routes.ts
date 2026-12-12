
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'home',
    loadComponent: () =>
      import('./components/home/home').then((m) => m.Home),
  },
  {
    path: 'checkout',
    loadComponent: () =>
      import('./components/checkout/checkout').then((m) => m.Checkout),
  },
  {
    path: 'order-success',
    loadComponent: () =>
      import('./components/order-success/order-success').then(
        (m) => m.OrderSuccess
      ),
  },
  {
    path: 'admin/brands/add',
    loadComponent: () =>
      import('./components/admin/brand/add-brand/add-brand').then(
        (m) => m.AddBrand
      ),
  },
  {
    path: 'admin/brands/view',
    loadComponent: () =>
      import('./components/admin/brand/view-brand/view-brand').then(
        (m) => m.ViewBrand
      ),
  },

  {
    path: 'admin/products/view',
    loadComponent: () =>
      import('./components/admin/product/view-product/view-product').then(
        (m) => m.ViewProduct
      ),
  },
  {
    path: 'admin/products/details/:id',
    loadComponent: () =>
      import('./components/admin/product/view-product-details/view-product-details')
        .then((m) => m.ViewProductDetails),
  },
  {
    path: 'admin/products/add',
    loadComponent: () =>
      import('./components/admin/product/add-product/add-product').then(
        (m) => m.AddProduct
      ),
  },
  {
    path: 'admin/products/update-product/:id',
    loadComponent: () =>
      import('./components/admin/product/add-product/add-product').then(
        (m) => m.AddProduct
      ),
  },
  {
    path: 'admin/orders',
    loadComponent: () =>
      import('./components/admin/orders/orders').then((m) => m.Orders),
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
