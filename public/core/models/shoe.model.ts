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
