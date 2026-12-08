import { useState } from 'react';
import { isAppError, reportError } from '@/core/errors/AppError';
import { updateProfile, validateProfile } from '@/features/profile/model/profileRepository';
import { useProfile } from '@/features/profile/viewmodel/useProfile';

export function useEditProfileViewModel() {
  const { user, setUser } = useProfile();
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address);
  const [errors, setErrors] = useState<ReturnType<typeof validateProfile>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function save() {
    if (saving) return false;
    const next = validateProfile({ fullName, email, phone, address });
    setErrors(next);
    if (Object.keys(next).length > 0) return false;

    setSaving(true);
    setSaveError(null);
    try {
      const updated = await updateProfile({
        ...user,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      setUser(updated);
      return true;
    } catch (error) {
      const message = reportError('updateProfile', error, 'Your changes could not be saved. Please try again.');
      if (isAppError(error) && error.code === 'DUPLICATE') setErrors({ email: message });
      else setSaveError(message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    fullName,
    setFullName,
    email,
    setEmail,
    phone,
    setPhone,
    address,
    setAddress,
    errors,
    saving,
    saveError,
    save,
  };
}
