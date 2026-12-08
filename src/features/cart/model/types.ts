import type { Product } from '@/features/catalogue/model/types';

export type CartItem = {
  lineId: string;
  product: Product;
  quantity: number;
  size?: string;
};
