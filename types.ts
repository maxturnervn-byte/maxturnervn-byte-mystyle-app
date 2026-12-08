export type Language = 'tk' | 'ru';

export type ProductCategory = 'clothes' | 'shoes' | 'luxury' | 'other';

export type OrderStatus = 'New' | 'Bought' | 'Shipped' | 'Delivered';
export type DeliveryMethod = 'courier' | 'pickup';

export interface ProductColor {
  nameTk: string;
  nameRu: string;
  hex: string;
}

export interface Product {
  id: string;
  name?: string;
  titleTk: string;
  titleRu: string;
  descriptionTk: string;
  descriptionRu: string;
  category: ProductCategory;
  priceTmt: number;
  imageUrl: string;
  sizes: string[];
  colors: ProductColor[];
  inStock: boolean;
  featured: boolean;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isStarter?: boolean;
}

export interface OrderItem {
  productId: string;
  titleTk: string;
  titleRu: string;
  size: string;
  colorNameTk: string;
  colorNameRu: string;
  colorHex: string;
  priceTmt: number;
  quantity: number;
}

export interface CartItem extends OrderItem {
  imageUrl: string;
}

export interface Order {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  city: string;
  deliveryAddress?: string;
  instagramHandle?: string;
  customerNote: string;
  adminNote: string;
  items: OrderItem[];
  totalTmt: number;
  status: OrderStatus;
  paymentMethod?: 'COD';
  deliveryMethod?: DeliveryMethod;
  language: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomRequest {
  id: string;
  requestCode: string;
  itemTitle: string;
  description: string;
  desiredSize: string;
  desiredColor: string;
  quantity: number;
  referenceUrl: string;
  customerName: string;
  customerPhone: string;
  city: string;
  instagramHandle: string;
  adminNote: string;
  status: OrderStatus;
  language: Language;
  createdAt?: unknown;
  updatedAt?: unknown;
}
