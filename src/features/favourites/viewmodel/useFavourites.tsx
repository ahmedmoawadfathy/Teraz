import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { showMessage } from '@/core/ui/dialogs';
import { reportError } from '@/core/errors/AppError';
import { useSession } from '@/features/auth/viewmodel/useSession';
import type { Product } from '@/features/catalogue/model/types';
import * as repo from '@/features/favourites/model/favouritesRepository';

type FavouritesValue = {
  favourites: Product[];
  loading: boolean;
  isFavourite: (productId: string) => boolean;
  toggleFavourite: (product: Product) => void;
  removeFavourite: (productId: string) => void;
};

const FavouritesContext = createContext<FavouritesValue | null>(null);

/** Shared favourites ViewModel, saved per user in SQLite (optimistic update + rollback on failure). */
export function FavouritesProvider({ children }: PropsWithChildren) {
  const { user } = useSession();
  const userId = user?.id ?? null;
  const [favourites, setFavourites] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const listRef = useRef(favourites);
  listRef.current = favourites;

  useEffect(() => {
    if (!userId) {
      setFavourites([]);
      return;
    }
    let active = true;
    setLoading(true);
    repo
      .loadFavourites(userId)
      .then((saved) => active && setFavourites(saved))
      .catch((error) => showMessage('Favourites', reportError('loadFavourites', error, 'Your favourites could not be loaded.')))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [userId]);

  const isFavourite = (productId: string) => favourites.some((item) => item.id === productId);

  function persist(next: Product[], save: () => Promise<void>) {
    const previous = listRef.current;
    setFavourites(next);
    save().catch((error) => {
      setFavourites(previous);
      showMessage('Favourites not saved', reportError('saveFavourite', error));
    });
  }

  function removeFavourite(productId: string) {
    if (!userId) return;
    persist(listRef.current.filter((item) => item.id !== productId), () => repo.removeFavourite(userId, productId));
  }

  function toggleFavourite(product: Product) {
    if (!userId) return;
    if (listRef.current.some((item) => item.id === product.id)) removeFavourite(product.id);
    else persist([product, ...listRef.current], () => repo.addFavourite(userId, product.id));
  }

  return (
    <FavouritesContext.Provider value={{ favourites, loading, isFavourite, toggleFavourite, removeFavourite }}>
      {children}
    </FavouritesContext.Provider>
  );
}

export function useFavourites() {
  const value = useContext(FavouritesContext);
  if (!value) throw new Error('useFavourites must be inside FavouritesProvider');
  return value;
}
