export interface ShoeVariant {
  id: string;
  name: string;
  colorCode: string;

  // Multiple images for the variant
  images?: string[];

  // Backward compatibility with existing components and products
  image?: string;

  sizes: string[];
}

export interface Shoe {
  id: string;
  n: string;
  t: string;
  p: number;
  d: string;
  image: string;
  variants: ShoeVariant[];
}

export interface CartItem {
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

export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  productId: string;
  variantId: string;
  productName: string;
  color: string;
  colorCode: string;
  size: string;
  price: number;
  image: string;
  quantity: number;
  total: number;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  governorate: string;
  city: string;
  address: string;
  building?: string;
  apartment?: string;
  notes?: string;
}

export interface Order {
  id?: string;
  orderNumber: string;
  items: OrderItem[];
  customer: ShippingAddress;
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: 'COD';
  paymentStatus: 'Pending' | 'Paid' | 'Refunded';
  status: OrderStatus;
  createdAt?: unknown;
}
