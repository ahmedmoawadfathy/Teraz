import { reportError } from '@/core/errors/AppError';
import { useEffect, useMemo, useState } from 'react';
import { getProducts } from '@/features/catalogue/model/catalogueRepository';
import type { Product } from '@/features/catalogue/model/types';
import { getRecommendations } from '@/features/styling/model/stylingRules';
import type { StylingRequest } from '@/features/styling/model/types';

export function useStylingResultsViewModel(request: StylingRequest) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((e) => setError(reportError('useStylingResultsViewModel', e, 'We could not load the catalogue. Please try again.')))
      .finally(() => setLoading(false));
  }, []);

  const { ties, belts } = useMemo(() => getRecommendations(request, products), [request, products]);

  return { ties, belts, hasMatches: ties.length + belts.length > 0, loading, error };
}
