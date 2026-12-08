import { useState } from 'react';
import { reportError } from '@/core/errors/AppError';
import { collectErrors, hasErrors, validateEmail, validatePasswordPresent } from '@/core/validation/validators';
import { useSession } from './useSession';

type Errors = { email?: string; password?: string };

export function useLoginViewModel(initialEmail = '') {
  const { signIn } = useSession();
  const [email, setEmailState] = useState(initialEmail);
  const [password, setPasswordState] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Event handlers: clear the field error as soon as the user edits it.
  function setEmail(value: string) {
    setEmailState(value);
    if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
    setFormError(null);
  }
  function setPassword(value: string) {
    setPasswordState(value);
    if (errors.password) setErrors((e) => ({ ...e, password: undefined }));
    setFormError(null);
  }

  /** Returns the field that should get focus, or null on success. */
  async function submit(): Promise<keyof Errors | 'form' | null> {
    if (submitting) return 'form';
    const next: Errors = collectErrors({ email: validateEmail(email), password: validatePasswordPresent(password) });
    setErrors(next);
    if (hasErrors(next)) return next.email ? 'email' : 'password';

    setSubmitting(true);
    setFormError(null);
    try {
      await signIn(email, password);
      return null;
    } catch (error) {
      setFormError(reportError('login', error));
      setPasswordState('');
      return 'form';
    } finally {
      setSubmitting(false);
    }
  }

  return { email, setEmail, password, setPassword, errors, formError, submitting, submit };
}
