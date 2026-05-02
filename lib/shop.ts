export interface ProductVariant {
  id: string;
  name: string;
  type: 'color' | 'size' | 'text' | 'custom';
  options: (string | { hex: string; name: string } | { hex: string; name: string; price: number } | { name: string; price: number })[];
  priceModifier?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  imageUrl?: string;
  additionalUrls?: string[];
  tags: string[];
  isActive: boolean;
  variants?: ProductVariant[];
  featured?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariants?: { [key: string]: string };
  totalPrice?: number;
}
