import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Loader2,
  LogOut,
  ExternalLink,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  Wifi,
  Store,
  Link2,
  Globe,
  ImagePlus,
  X,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useSession } from '@/lib/AuthContext';
import type { CustomLink, VenueWithLinks } from '@/lib/types';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Toast } from '@/components/Toast';

type DraftLink = { key: string; title: string; url: string };

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

function normalizeSlug(raw: string) {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-а-яё]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function DashboardPage() {
  const session = useSession();
  const navigate = useNavigate();
  const [venue, setVenue] = useState<VenueWithLinks | null>(null);
  const [draftLinks, setDraftLinks] = useState<DraftLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slugError, setSlugError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;

    async function load() {
      const { data, error: err } = await supabase
        .from('venues')
        .select('*, custom_links(*)')
        .eq('user_id', session!.user.id)
        .maybeSingle();

      if (cancelled) return;
      if (err) {
        setError('Не удалось загрузить данные.');
        setLoading(false);
        return;
      }

      if (data) {
        const links = [...(data.custom_links ?? [])].sort((a, b) => a.sort_order - b.sort_order);
        setVenue({ ...data, custom_links: links });
        setDraftLinks(
          links.map((l: CustomLink) => ({ key: l.id, title: l.title, url: l.url }))
        );
      } else {
        setVenue({
          id: '',
          user_id: session!.user.id,
          slug: '',
          name: '',
          description: null,
          avatar_url: null,
          link_2gis: null,
          link_instagram: null,
          link_yandex: null,
          link_google: null,
          wifi_ssid: null,
          wifi_password: null,
          custom_links: [],
        });
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [session]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }

  async function handleSave() {
    if (!venue || !session) return;
    setError(null);
    setSlugError(null);

    const slug = normalizeSlug(venue.slug);
    if (!slug) {
      setSlugError('Укажите адрес страницы, например coffeetime');
      return;
    }
    if (!venue.name.trim()) {
      setError('Укажите название заведения');
      return;
    }

    setSaving(true);

    const payload = {
      slug,
      name: venue.name.trim(),
      description: venue.description?.trim() || null,
      avatar_url: venue.avatar_url?.trim() || null,
      link_2gis: venue.link_2gis?.trim() || null,
      link_instagram: venue.link_instagram?.trim() || null,
      link_yandex: venue.link_yandex?.trim() || null,
      link_google: venue.link_google?.trim() || null,
      wifi_ssid: venue.wifi_ssid?.trim() || null,
      wifi_password: venue.wifi_password?.trim() || null,
    };

    let saved: VenueWithLinks | null = null;
    let saveError: string | null = null;

    if (venue.id) {
      const { data, error: err } = await supabase
        .from('venues')
        .update(payload)
        .eq('id', venue.id)
        .select('*, custom_links(*)')
        .maybeSingle();
      if (err) saveError = err.message;
      saved = data;
    } else {
      const { data, error: err } = await supabase
        .from('venues')
        .insert(payload)
        .select('*, custom_links(*)')
        .maybeSingle();
      if (err) saveError = err.message;
      saved = data;
    }

    if (saveError || !saved) {
      setSaving(false);
      if (saveError?.includes('duplicate key')) {
        setSlugError('Этот адрес уже занят, попробуйте другой');
      } else if (saveError?.includes('row-level security')) {
        setError('Не удалось сохранить. Войдите в аккаунт заново.');
      } else {
        setError('Не удалось сохранить изменения. Попробуйте ещё раз.');
      }
      return;
    }

    // Replace custom links wholesale, preserving order.
    const existing = saved.custom_links ?? [];
    const keptIds = new Set(
      draftLinks
        .map((d) => d.key)
        .filter((k) => existing.some((e) => e.id === k))
    );
    const toDelete = existing.filter((e) => !keptIds.has(e.id));
    if (toDelete.length > 0) {
      await supabase
        .from('custom_links')
        .delete()
        .in(
          'id',
          toDelete.map((d) => d.id)
        );
    }

    for (let i = 0; i < draftLinks.length; i++) {
      const d = draftLinks[i];
      if (!d.title.trim() || !d.url.trim()) continue;
      const isExisting = existing.some((e) => e.id === d.key);
      if (isExisting) {
        await supabase
          .from('custom_links')
          .update({ title: d.title.trim(), url: d.url.trim(), sort_order: i })
          .eq('id', d.key);
      } else {
        await supabase
          .from('custom_links')
          .insert({ venue_id: saved.id, title: d.title.trim(), url: d.url.trim(), sort_order: i });
      }
    }

    const { data: refreshed } = await supabase
      .from('venues')
      .select('*, custom_links(*)')
      .eq('id', saved.id)
      .maybeSingle();

    setSaving(false);
    if (refreshed) {
      const links = [...(refreshed.custom_links ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      setVenue({ ...refreshed, custom_links: links });
      setDraftLinks(links.map((l: CustomLink) => ({ key: l.id, title: l.title, url: l.url })));
    }
    showToast('Изменения сохранены!');
  }

  function update<K extends keyof VenueWithLinks>(key: K, value: VenueWithLinks[K]) {
    setVenue((v) => (v ? { ...v, [key]: value } : v));
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !session) return;

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      setError('Выберите изображение (PNG, JPG, WEBP или GIF).');
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setError('Файл слишком большой. Максимальный размер — 2 МБ.');
      return;
    }

    setError(null);
    setUploading(true);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `${session.user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, {
      contentType: file.type,
      upsert: false,
    });

    if (uploadError) {
      setUploading(false);
      setError('Не удалось загрузить изображение. Попробуйте ещё раз.');
      return;
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    update('avatar_url', data.publicUrl);
    setUploading(false);
    showToast('Логотип загружен. Не забудьте сохранить изменения!');
  }

  function removeAvatar() {
    update('avatar_url', null);
  }

  function moveLink(index: number, dir: -1 | 1) {
    setDraftLinks((links) => {
      const next = [...links];
      const target = index + dir;
      if (target < 0 || target >= next.length) return links;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  if (!isSupabaseConfigured) {
    return <Navigate to="/login" replace />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 size={28} className="animate-spin text-brand-500" />
      </div>
    );
  }

  if (!venue) return null;

  const pageUrl = `${window.location.origin}/${venue.slug || ''}`;

  return (
    <div className="mx-auto min-h-screen w-full max-w-md px-5 pb-16 pt-6">
      <div className="flex items-center justify-between">
        <span className="text-xl font-extrabold tracking-tight text-brand-600 dark:text-brand-400">
          taqa.kz
        </span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              navigate('/login');
            }}
            aria-label="Выйти"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-500 transition-all hover:text-red-500 active:scale-95 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>

      <h1 className="mt-8 text-2xl font-bold tracking-tight">Моя страница</h1>

      {venue.slug && (
        <Link
          to={`/${venue.slug}`}
          className="btn-ghost mt-4 w-full animate-fade-up justify-between"
        >
          <span className="flex items-center gap-2">
            <ExternalLink size={17} className="text-brand-500" />
            Открыть мою страницу
          </span>
          <span className="truncate text-xs text-neutral-400">/{venue.slug}</span>
        </Link>
      )}

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {/* Основная информация */}
      <section className="card mt-5 animate-fade-up" style={{ animationDelay: '60ms' }}>
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          <Store size={16} className="text-brand-500" />
          Основная информация
        </h2>
        <div className="mt-4 flex flex-col gap-3">
          <input
            className="input"
            placeholder="Название заведения"
            value={venue.name}
            onChange={(e) => update('name', e.target.value)}
          />
          <textarea
            className="input resize-none"
            rows={2}
            placeholder="Короткое описание (график, адрес…)"
            value={venue.description ?? ''}
            onChange={(e) => update('description', e.target.value)}
          />
          <div>
            <p className="mb-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">Логотип</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleAvatarChange}
            />
            <div className="flex items-center gap-3">
              {venue.avatar_url ? (
                <img
                  src={venue.avatar_url}
                  alt="Логотип"
                  className="h-16 w-16 flex-shrink-0 rounded-xl object-cover ring-1 ring-neutral-200 dark:ring-neutral-800"
                />
              ) : (
                <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-xl bg-neutral-100 dark:bg-neutral-800">
                  <ImagePlus size={22} className="text-neutral-400" />
                </div>
              )}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="btn-ghost justify-center"
                >
                  {uploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} className="text-brand-500" />}
                  {uploading ? 'Загружаем…' : 'Загрузить логотип'}
                </button>
                {venue.avatar_url && (
                  <button
                    type="button"
                    onClick={removeAvatar}
                    className="inline-flex items-center justify-center gap-1 text-xs text-neutral-400 transition-colors hover:text-red-500"
                  >
                    <X size={13} />
                    Убрать логотип
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2 text-xs text-neutral-400 dark:text-neutral-500">PNG, JPG, WEBP или GIF, до 2 МБ</p>
          </div>
          <div>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-neutral-400">
                /
              </span>
              <input
                className="input pl-9"
                placeholder="уникальный-адрес"
                value={venue.slug}
                onChange={(e) => update('slug', e.target.value)}
              />
            </div>
            {slugError && <p className="mt-2 text-xs text-red-500">{slugError}</p>}
          </div>
        </div>
      </section>

      {/* Стандартные площадки */}
      <section className="card mt-4 animate-fade-up" style={{ animationDelay: '120ms' }}>
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          <Globe size={16} className="text-brand-500" />
          Площадки
        </h2>
        <p className="mt-1 text-xs text-neutral-400 dark:text-neutral-500">
          Пустое поле — кнопка скрыта на странице
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <input
            className="input"
            placeholder="Ссылка на 2ГИС"
            value={venue.link_2gis ?? ''}
            onChange={(e) => update('link_2gis', e.target.value)}
          />
          <input
            className="input"
            placeholder="Ссылка на Instagram"
            value={venue.link_instagram ?? ''}
            onChange={(e) => update('link_instagram', e.target.value)}
          />
          <input
            className="input"
            placeholder="Ссылка на Яндекс Карты"
            value={venue.link_yandex ?? ''}
            onChange={(e) => update('link_yandex', e.target.value)}
          />
          <input
            className="input"
            placeholder="Ссылка на Google Отзывы / Карты"
            value={venue.link_google ?? ''}
            onChange={(e) => update('link_google', e.target.value)}
          />
        </div>
      </section>

      {/* Wi-Fi */}
      <section className="card mt-4 animate-fade-up" style={{ animationDelay: '180ms' }}>
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          <Wifi size={16} className="text-brand-500" />
          Wi-Fi
        </h2>
        <div className="mt-4 flex flex-col gap-3">
          <input
            className="input"
            placeholder="Название сети (SSID)"
            value={venue.wifi_ssid ?? ''}
            onChange={(e) => update('wifi_ssid', e.target.value)}
          />
          <input
            className="input"
            placeholder="Пароль от Wi-Fi"
            value={venue.wifi_password ?? ''}
            onChange={(e) => update('wifi_password', e.target.value)}
          />
        </div>
      </section>

      {/* Дополнительные ссылки */}
      <section className="card mt-4 animate-fade-up" style={{ animationDelay: '240ms' }}>
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          <Link2 size={16} className="text-brand-500" />
          Мои дополнительные ссылки
        </h2>
        <div className="mt-4 flex flex-col gap-4">
          {draftLinks.map((link, i) => (
            <div
              key={link.key}
              className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
            >
              <div className="flex flex-col gap-2">
                <input
                  className="input"
                  placeholder="Название кнопки"
                  value={link.title}
                  onChange={(e) =>
                    setDraftLinks((ls) =>
                      ls.map((l) => (l.key === link.key ? { ...l, title: e.target.value } : l))
                    )
                  }
                />
                <input
                  className="input"
                  placeholder="Ссылка (URL)"
                  value={link.url}
                  onChange={(e) =>
                    setDraftLinks((ls) =>
                      ls.map((l) => (l.key === link.key ? { ...l, url: e.target.value } : l))
                    )
                  }
                />
              </div>
              <div className="mt-2 flex items-center justify-end gap-1">
                <button
                  onClick={() => moveLink(i, -1)}
                  disabled={i === 0}
                  aria-label="Выше"
                  className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-30 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  onClick={() => moveLink(i, 1)}
                  disabled={i === draftLinks.length - 1}
                  aria-label="Ниже"
                  className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-30 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                >
                  <ChevronDown size={16} />
                </button>
                <button
                  onClick={() => setDraftLinks((ls) => ls.filter((l) => l.key !== link.key))}
                  aria-label="Удалить"
                  className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}

          <button
            onClick={() =>
              setDraftLinks((ls) => [
                ...ls,
                { key: `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`, title: '', url: '' },
              ])
            }
            className="btn-ghost w-full border-dashed"
          >
            <Plus size={17} className="text-brand-500" />
            Добавить свою ссылку
          </button>
        </div>
      </section>

      <button onClick={handleSave} disabled={saving} className="btn-primary mt-6 w-full animate-fade-up" style={{ animationDelay: '300ms' }}>
        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
        Сохранить изменения
      </button>

      {venue.slug && (
        <p className="mt-4 truncate text-center text-xs text-neutral-400 dark:text-neutral-500">
          Адрес страницы: {pageUrl}
        </p>
      )}

      <Toast message={toast} />
    </div>
  );
}
