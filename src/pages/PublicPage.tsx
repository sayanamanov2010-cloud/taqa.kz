import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Instagram,
  Star,
  Copy,
  Check,
  Loader2,
  Map as MapIcon,
  Search,
} from 'lucide-react';
import { supabase, isSupabaseConfigured, missingSupabaseEnv } from '@/lib/supabase';
import { describeError, type ErrorInfo } from '@/lib/errors';
import { ErrorAlert } from '@/components/ErrorAlert';
import type { VenueWithLinks } from '@/lib/types';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toast } from '@/components/Toast';

function PlatformIcon({ platform }: { platform: '2gis' | 'instagram' | 'yandex' | 'google' }) {
  if (platform === 'instagram') return <Instagram size={20} />;
  if (platform === '2gis') return <MapPin size={20} />;
  if (platform === 'yandex') return <MapIcon size={20} />;
  return <Search size={20} />;
}

const PLATFORM_META = {
  '2gis': { label: 'Оставить отзыв · 2ГИС', color: 'bg-[#1B9C4C] hover:bg-[#178a43]' },
  instagram: { label: 'Instagram', color: 'bg-[#E1306C] hover:bg-[#c72a60]' },
  yandex: { label: 'Яндекс Карты', color: 'bg-[#D6393F] hover:bg-[#c03036]' },
  google: { label: 'Отзывы · Google Карты', color: 'bg-[#3B7BE0] hover:bg-[#3268c2]' },
} as const;

export default function PublicPage() {
  const { slug } = useParams<{ slug: string }>();
  const [venue, setVenue] = useState<VenueWithLinks | null>(null);
  const [status, setStatus] = useState<'loading' | 'found' | 'notfound' | 'error'>('loading');
  const [loadError, setLoadError] = useState<ErrorInfo | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!slug) {
        if (!cancelled) setStatus('notfound');
        return;
      }
      if (!isSupabaseConfigured) {
        if (!cancelled) {
          setLoadError({
            message: 'Supabase не настроен: отсутствуют переменные окружения.',
            details: missingSupabaseEnv.map((key) => `missing: ${key}`),
          });
          setStatus('error');
        }
        return;
      }
      let data;
      let error: unknown;
      try {
        const res = await supabase
          .from('venues')
          .select('*, custom_links(*)')
          .eq('slug', slug.toLowerCase())
          .maybeSingle();
        data = res.data;
        error = res.error ? { ...res.error, status: res.status } : null;
      } catch (err) {
        error = err;
      }

      if (cancelled) return;
      if (error) {
        console.error('Supabase venues load error:', error);
        setLoadError(describeError(error, 'venues.select'));
        setStatus('error');
        return;
      }
      if (!data) {
        setStatus('notfound');
        return;
      }
      const links = [...(data.custom_links ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      setVenue({ ...data, custom_links: links });
      setStatus('found');
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  async function copyPassword() {
    if (!venue?.wifi_password) return;
    try {
      await navigator.clipboard.writeText(venue.wifi_password);
    } catch {
      const el = document.createElement('textarea');
      el.value = venue.wifi_password;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setToast('Пароль скопирован!');
    setTimeout(() => setToast(null), 2200);
  }

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 size={28} className="animate-spin text-brand-500" />
      </div>
    );
  }

  if (status !== 'found' || !venue) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <ThemeToggle className="fixed right-4 top-4" />
        <div className="text-5xl">🔍</div>
        <h1 className="text-xl font-bold">
          {status === 'error' ? 'Ошибка загрузки страницы' : 'Страница не найдена'}
        </h1>
        {status === 'error' && loadError ? (
          <ErrorAlert error={loadError} className="w-full max-w-sm" />
        ) : (
          <p className="max-w-xs text-sm text-neutral-500 dark:text-neutral-400">
            Заведение с таким адресом не существует или ещё не создано.
          </p>
        )}
        <Link to="/login" className="btn-ghost mt-2">
          Вход для владельцев
        </Link>
      </div>
    );
  }

  const platforms = [
    { key: '2gis', url: venue.link_2gis },
    { key: 'instagram', url: venue.link_instagram },
    { key: 'yandex', url: venue.link_yandex },
    { key: 'google', url: venue.link_google },
  ].filter((p) => p.url) as { key: keyof typeof PLATFORM_META; url: string }[];

  const hasWifi = Boolean(venue.wifi_ssid || venue.wifi_password);

  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col px-5 pb-10 pt-6">
      <ThemeToggle className="absolute right-5 top-6" />

      <header className="mt-6 flex animate-fade-up flex-col items-center text-center">
        {venue.avatar_url ? (
          <img
            src={venue.avatar_url}
            alt={venue.name}
            className="h-24 w-24 rounded-2xl object-cover shadow-lg ring-1 ring-neutral-200 dark:ring-neutral-800"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-brand-600 text-3xl font-bold text-white shadow-lg">
            {venue.name.charAt(0).toUpperCase()}
          </div>
        )}
        <h1 className="mt-5 text-2xl font-bold tracking-tight">{venue.name}</h1>
        {venue.description && (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
            {venue.description}
          </p>
        )}
      </header>

      <main className="mt-8 flex flex-col gap-3">
        {platforms.map(({ key, url }, i) => (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ animationDelay: `${i * 60}ms` }}
            className={`flex animate-fade-up items-center justify-center gap-2.5 rounded-2xl px-5 py-4 text-[15px] font-semibold text-white shadow-sm transition-all active:scale-[0.98] ${PLATFORM_META[key].color}`}
          >
            <PlatformIcon platform={key} />
            {PLATFORM_META[key].label}
          </a>
        ))}

        {venue.custom_links.map((link, i) => (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ animationDelay: `${(platforms.length + i) * 60}ms` }}
            className="flex animate-fade-up items-center justify-center gap-2.5 rounded-2xl border border-neutral-200 bg-white px-5 py-4 text-[15px] font-semibold text-neutral-800 shadow-sm transition-all hover:bg-neutral-50 active:scale-[0.98] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            <Star size={18} className="text-brand-500" />
            {link.title}
          </a>
        ))}

        {hasWifi && (
          <div
            style={{ animationDelay: `${(platforms.length + venue.custom_links.length) * 60}ms` }}
            className="animate-fade-up rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Search size={18} className="text-brand-500" />
              Wi-Fi в заведении
            </div>
            {venue.wifi_ssid && (
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">
                Сеть: <span className="font-semibold text-neutral-900 dark:text-white">{venue.wifi_ssid}</span>
              </p>
            )}
            {venue.wifi_password && (
              <button
                onClick={copyPassword}
                className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-all active:scale-[0.98] ${
                  copied ? 'bg-brand-500' : 'bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200'
                }`}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Пароль скопирован!' : 'Скопировать пароль'}
              </button>
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto pt-12 text-center">
        <Link
          to="/"
          className="text-xs font-medium text-neutral-400 transition-colors hover:text-neutral-600 dark:text-neutral-600 dark:hover:text-neutral-400"
        >
          Работает на taqa.kz
        </Link>
      </footer>

      <Toast message={toast} />
    </div>
  );
}
