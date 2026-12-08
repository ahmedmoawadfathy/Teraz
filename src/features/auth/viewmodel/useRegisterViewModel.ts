import { useState } from 'react';
import { isAppError, reportError } from '@/core/errors/AppError';
import {
  collectErrors,
  hasErrors,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePasswordMatch,
} from '@/core/validation/validators';
import { useSession } from './useSession';

type Field = 'fullName' | 'email' | 'password' | 'confirmPassword';
type Errors = Partial<Record<Field, string>>;

export function useRegisterViewModel() {
  const { register } = useSession();
  const [values, setValues] = useState<Record<Field, string>>({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validate(v = values): Errors {
    return collectErrors({
      fullName: validateName(v.fullName),
      email: validateEmail(v.email),
      password: validateNewPassword(v.password),
      confirmPassword: validatePasswordMatch(v.password, v.confirmPassword),
    });
  }

  function change(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    setFormError(null);
  }

  /** onBlur handler: validates a single field when the user leaves it. */
  function blur(field: Field) {
    if (!values[field]) return;
    const message = validate()[field];
    setErrors((e) => ({ ...e, [field]: message }));
  }

  async function submit(): Promise<boolean> {
    if (submitting) return false;
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return false;

    setSubmitting(true);
    try {
      await register({ fullName: values.fullName, email: values.email, password: values.password });
      return true;
    } catch (error) {
      const message = reportError('register', error);
      if (isAppError(error) && error.code === 'DUPLICATE') setErrors({ email: message });
      else setFormError(message);
      return false;
    } finally {
      setSubmitting(false);
    }
  }

  return {
    ...values,
    setFullName: (v: string) => change('fullName', v),
    setEmail: (v: string) => change('email', v),
    setPassword: (v: string) => change('password', v),
    setConfirmPassword: (v: string) => change('confirmPassword', v),
    blur,
    errors,
    formError,
    submitting,
    submit,
  };
}
