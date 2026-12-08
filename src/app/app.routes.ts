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
    path: 'admin/products/add',
    loadComponent: () =>
      import('./components/product/add-product/add-product').then((m) => m.AddProduct),
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
