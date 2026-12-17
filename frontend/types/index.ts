export type User = {
  id: number;
  full_name: string;
  email: string;
  phone?: string | null;
  role: 'customer' | 'admin';
};

export type Product = {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  image_path?: string | null;
  category_id?: number | null;
  category?: string | null;
  is_active?: number;
};

export type Category = {
  id: number;
  name: string;
  description?: string | null;
  product_count?: number;
};

export type CartItem = {
  product_id: number;
  quantity: number;
  name: string;
  price: number;
  stock: number;
  subtotal: number;
  image_path?: string | null;
};

export type OrderItem = {
  product_id?: number | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

export type Order = {
  id: number;
  order_no: string;
  customer_name?: string;
  phone?: string;
  shipping_address?: string;
  email?: string;
  total_amount: number;
  status: string;
  payment_status?: string | null;
  payment_note?: string | null;
  has_slip?: number | boolean;
  created_at: string;
  items?: OrderItem[];
};
