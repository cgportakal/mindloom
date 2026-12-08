import { cookies } from 'next/headers';
import { getMessages, isLocale } from '@mindloom/shared';
import { LanguageToggle } from '../../components/language-toggle';
import { LoginForm } from '../../components/login-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);

  return (
    <main className="app-shell hero">
      <LoginForm messages={messages} />
      <div style={{ marginTop: 24 }}>
        <LanguageToggle locale={locale} messages={messages} />
      </div>
    </main>
  );
}
