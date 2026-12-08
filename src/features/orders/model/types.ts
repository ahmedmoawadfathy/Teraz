export type OrderStatus = 'Processing' | 'Shipped' | 'Out for delivery' | 'Delivered';

export type OrderItem = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  size?: string;
};

export type Order = {
  id: string;
  userId: string;
  customerName?: string;
  orderDate: string;
  status: OrderStatus;
  statusUpdatedAt: string;
  totalPrice: number;
  deliveryAddress: string;
  phone: string;
  latitude: number;
  longitude: number;
  items: OrderItem[];
};
