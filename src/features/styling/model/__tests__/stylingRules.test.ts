/**
 * Unit test 2 — Styling recommendation engine (FR4 Customised Styling Suggestions).
 */
import type { Product } from '@/features/catalogue/model/types';
import { getRecommendations, STYLING_RULES } from '@/features/styling/model/stylingRules';
import type { StylingRequest } from '@/features/styling/model/types';

function product(overrides: Partial<Product> & Pick<Product, 'id' | 'category' | 'colour'>): Product {
  return {
    name: `${overrides.colour} ${overrides.category}`,
    price: 500,
    style: 'Classic',
    description: '',
    imageUrl: '',
    occasions: ['wedding', 'business', 'formal', 'interview'],
    inStock: true,
    addedAt: '2026-08-01',
    ...overrides,
  };
}

const catalogue: Product[] = [
  product({ id: 'silver-tie', category: 'tie', colour: 'Silver', occasions: ['wedding', 'formal'] }),
  product({ id: 'burgundy-tie', category: 'tie', colour: 'Burgundy' }),
  product({ id: 'navy-tie', category: 'tie', colour: 'Navy' }),
  product({ id: 'gold-tie-sold-out', category: 'tie', colour: 'Gold', inStock: false }),
  product({ id: 'black-belt', category: 'belt', colour: 'Black' }),
  product({ id: 'brown-belt', category: 'belt', colour: 'Brown' }),
];

const navyWedding: StylingRequest = { suitColour: 'Navy', shirtColour: 'White', shoeColour: 'Brown', occasion: 'wedding' };

describe('getRecommendations', () => {
  it('suggests ties whose colour matches the rule for the suit and occasion', () => {
    const { ties } = getRecommendations(navyWedding, catalogue);
    // Navy + wedding rule allows Silver, Burgundy, Gold, Green
    expect(ties.map((t) => t.id).sort()).toEqual(['burgundy-tie', 'silver-tie']);
  });

  it('never suggests sold-out products', () => {
    const { ties } = getRecommendations(navyWedding, catalogue);
    expect(ties.find((t) => t.id === 'gold-tie-sold-out')).toBeUndefined();
  });

  it('matches the belt colour to the shoe colour', () => {
    const { belts } = getRecommendations(navyWedding, catalogue);
    expect(belts.map((b) => b.id)).toEqual(['brown-belt']);
  });

  it('respects the occasion (silver tie is not for business)', () => {
    const { ties } = getRecommendations({ ...navyWedding, occasion: 'business' }, catalogue);
    expect(ties.map((t) => t.id)).toEqual(['burgundy-tie']);
  });

  it('uses the shirt-specific rule before the "Any" rule', () => {
    const blackOnBlack: StylingRequest = { suitColour: 'Black', shirtColour: 'Black', shoeColour: 'Black', occasion: 'formal' };
    const { ties } = getRecommendations(blackOnBlack, catalogue);
    // rule r17 (Black shirt) allows only Silver and Gold, not Black/Burgundy from the generic rule
    expect(ties.map((t) => t.id)).toEqual(['silver-tie']);
  });

  it('returns no ties (so the app can ask the user to change the outfit) when no rule exists', () => {
    const { ties, belts } = getRecommendations({ ...navyWedding, suitColour: 'Beige' }, catalogue);
    expect(ties).toHaveLength(0);
    expect(belts).toHaveLength(1); // belts still follow the shoes
  });

  it('has exactly one generic rule for every suit colour and occasion', () => {
    const generic = STYLING_RULES.filter((r) => r.shirtColour === 'Any');
    const keys = new Set(generic.map((r) => `${r.suitColour}-${r.occasion}`));
    expect(keys.size).toBe(generic.length);
    expect(generic).toHaveLength(16); // 4 suits x 4 occasions
  });
});
