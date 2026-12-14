/** Shapes of the rows stored in Supabase. */

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  images: string[];
  sizes: string[];
  colors: string[];
  stock: number;
  featured?: boolean;
  best_seller?: boolean;
  created_at?: string;
  /** Who it is for. Null on products saved before audiences existed. */
  audience?: Audience | null;
  /** Stock for every colour × size. Empty on older products, which only have the single `stock` number. */
  variants?: ProductVariant[] | null;
}

export type Audience = "girls" | "boys" | "unisex";

export interface VariantSize {
  size: string;
  stock: number;
}

/** One colour of a product, with its own photo and stock per size. */
export interface ProductVariant {
  color: string;
  /** Swatch colour, e.g. #E11D48. Optional: common colour names are recognised. */
  hex?: string | null;
  /** Photo shown when the shopper picks this colour. */
  image?: string | null;
  sizes: VariantSize[];
}

export interface CartItem extends Product {
  quantity: number;
  selectedSize: string;
  selectedColor: string;
}

export interface Category {
  id: string;
  name: string;
  image_url: string | null;
  position: number | null;
  created_at?: string;
}

export interface Textile {
  id: string;
  name: string;
  image_url: string | null;
  colors: string[] | null;
  created_at?: string;
}

export interface Order {
  id: string;
  customer_name: string;
  phone: string;
  address: string;
  payment_method: string;
  total_amount: number;
  status: string;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
  size: string;
  color: string;
}

export interface CustomOrderPerson {
  name: string;
  phone?: string;
  gender: string;
  size: string;
  age?: string;
  description: string;
  selectedTextiles?: { textileId: string; textileName: string; color: string }[];
}

export interface CustomOrder {
  id: string;
  customer_name: string;
  whatsapp_phone: string;
  details: CustomOrderPerson[] | null;
  status: string;
  created_at: string;
}

export type NotificationType = "order" | "message" | "custom";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: NotificationType | string;
  is_read: boolean;
  customer_email: string | null;
  created_at: string;
}

export interface StoreSettings {
  id: string;
  email: string;
  phone: string | null;
  location: string;
  latitude: number | null;
  longitude: number | null;
  /** Number customers pay to, and the name registered on it (supabase/payments.sql). */
  payment_phone?: string | null;
  payment_phone_name?: string | null;
  /** Payment (merchant) code, and the name registered on it. */
  payment_code?: string | null;
  payment_code_name?: string | null;
}
