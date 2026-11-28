export interface Product {
  id: string;
  name: string;
  price: number;
  category: "Men" | "Women" | "Kids" | "Accessories" | "New Arrivals";
  images: string[];
  description: string;
  sizes: string[];
  colors: string[];
  stock: number;
  featured?: boolean;
  bestSeller?: boolean;
}

export interface CartItem extends Product {
  quantity: number;
  selectedSize: string;
  selectedColor: string;
}