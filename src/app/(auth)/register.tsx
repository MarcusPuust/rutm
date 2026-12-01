/** Ekraan 3: Supabase Auth konto loomine. Profiili ühendamine lisandub hiljem. */
import { AccountForm } from '@/features/auth/components/AccountForm';

export default function RegisterScreen() {
  return <AccountForm mode="register" />;
}
