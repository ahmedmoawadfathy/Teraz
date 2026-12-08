export type UserRole = 'customer' | 'admin';

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  createdAt: string;
};

export type ProfileForm = Pick<User, 'fullName' | 'email' | 'phone' | 'address'>;
