/**
 * Unit test 3 — Shopping cart rules (FR6 Shopping Cart).
 */
import type { Product } from '@/features/catalogue/model/types';
import { addLine, cartTotals, MAX_QUANTITY_PER_LINE, removeLine, setLineQuantity } from '@/features/cart/model/cartLogic';

const tie: Product = {
  id: 't1',
  name: 'Navy Silk Tie',
  category: 'tie',
  price: 450,
  colour: 'Navy',
  style: 'Classic',
  description: '',
  imageUrl: '',
  occasions: ['business'],
  inStock: true,
  addedAt: '2026-08-01',
};
const belt: Product = { ...tie, id: 'b1', name: 'Black Leather Belt', category: 'belt', price: 650, sizes: ['95 cm', '100 cm'] };
const soldOut: Product = { ...tie, id: 't9', name: 'Sold Out Tie', inStock: false };

describe('addLine', () => {
  it('adds a new product and merges the same product into one line', () => {
    let cart = addLine([], tie);
    cart = addLine(cart, tie, undefined, 2);
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(3);
  });

  it('keeps different belt sizes as separate lines', () => {
    let cart = addLine([], belt, '95 cm');
    cart = addLine(cart, belt, '100 cm');
    expect(cart.map((l) => l.lineId)).toEqual(['b1-95 cm', 'b1-100 cm']);
  });

  it('refuses sold-out products, belts without a size and invalid quantities', () => {
    expect(() => addLine([], soldOut)).toThrow('out of stock');
    expect(() => addLine([], belt)).toThrow('Please choose a size.');
    expect(() => addLine([], tie, undefined, 0)).toThrow('Quantity must be at least 1.');
  });

  it(`caps a line at ${MAX_QUANTITY_PER_LINE} pieces`, () => {
    const cart = addLine(addLine([], tie, undefined, 8), tie, undefined, 5);
    expect(cart[0].quantity).toBe(MAX_QUANTITY_PER_LINE);
  });
});

describe('setLineQuantity / removeLine', () => {
  it('changes the quantity, and removes the line when it drops below 1', () => {
    const cart = addLine(addLine([], tie), belt, '95 cm');
    expect(setLineQuantity(cart, 't1', 4).find((l) => l.lineId === 't1')?.quantity).toBe(4);
    expect(setLineQuantity(cart, 't1', 0).map((l) => l.lineId)).toEqual(['b1-95 cm']);
    expect(removeLine(cart, 'b1-95 cm').map((l) => l.lineId)).toEqual(['t1']);
  });

  it('does not change the original array (immutable updates for React state)', () => {
    const cart = addLine([], tie);
    setLineQuantity(cart, 't1', 5);
    expect(cart[0].quantity).toBe(1);
  });
});

describe('cartTotals', () => {
  it('recalculates the item count and total from quantity x price', () => {
    let cart = addLine([], tie, undefined, 2); // 2 x 450
    cart = addLine(cart, belt, '100 cm'); // 1 x 650
    expect(cartTotals(cart)).toEqual({ itemCount: 3, total: 1550 });
  });

  it('is zero for an empty cart', () => {
    expect(cartTotals([])).toEqual({ itemCount: 0, total: 0 });
  });
});
