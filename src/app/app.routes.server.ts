
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Admin product details - Client Side Rendering
  {
    path: 'admin/products/details/:id',
    renderMode: RenderMode.Client,
  },

  // Admin product update - Client Side Rendering
  {
    path: 'admin/products/update-product/:id',
    renderMode: RenderMode.Client,
  },

  // All other routes
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
