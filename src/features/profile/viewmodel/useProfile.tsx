import { useSession } from '@/features/auth/viewmodel/useSession';
import type { User } from '@/features/profile/model/types';

const SIGNED_OUT: User = { id: '', fullName: '', email: '', phone: '', address: '', role: 'customer', createdAt: '' };

/**
 * Convenience ViewModel for screens that are only shown when somebody is logged in.
 * Returns an empty user for the instant between logout and the navigator removing the screen.
 */
export function useProfile() {
  const { user, setUser } = useSession();
  return { user: user ?? SIGNED_OUT, setUser };
}
