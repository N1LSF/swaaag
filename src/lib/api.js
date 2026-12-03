import { supabase } from './supabase.js';
import { lookupRelease, fillPreviews } from './music-search.js';

/* ─── Сессия ───────────────────────────────────────────────────────────────── */

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function getMyProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUp({ email, password, username, displayName, inviteCode }) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        invite_code: inviteCode,
        username: username.toLowerCase(),
        display_name: displayName || username,
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/* ─── Инвайты ──────────────────────────────────────────────────────────────── */

export async function checkInvite(code) {
  const { data, error } = await supabase.rpc('check_invite', { p_code: code });
  if (error) throw error;
  return data?.[0] ?? { valid: false, reason: 'not_found' };
}

export async function createInvite(note = null, ttlDays = 30) {
  const { data, error } = await supabase.rpc('create_invite', {
    p_note: note,
    p_ttl_days: ttlDays,
  });
  if (error) throw error;
  return data;
}

/* ─── Релизы ───────────────────────────────────────────────────────────────── */

export async function feed({
  sort = 'new',
  kind = null,
  onlyUnrated = false,
  year = null,
  query = null,
  limit = 50,
  offset = 0,
} = {}) {
  const { data, error } = await supabase.rpc('releases_feed', {
    p_sort: sort,
    p_kind: kind,
    p_only_unrated: onlyUnrated,
    p_year: year,
    p_query: query,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;
  return data ?? [];
}

export async function releaseDetail(id) {
  const { data, error } = await supabase.rpc('release_detail', { p_id: id });
  if (error) throw error;
  return data;
}

export async function saveRelease(detail) {
  const { data, error } = await supabase.rpc('save_release', {
    p_title: detail.title,
    p_artist: detail.artist,
    p_kind: detail.kind,
    p_release_date: detail.releaseDate,
    p_cover_url: detail.coverUrl,
    p_source: detail.source,
    p_source_id: detail.sourceId,
    p_tracks: (detail.tracks ?? []).map((t) => ({
      position: t.position,
      title: t.title,
      duration_ms: t.durationMs,
      preview_url: t.previewUrl ?? null,
    })),
    p_apple_url: detail.appleUrl ?? null,
    p_spotify_url: detail.spotifyUrl ?? null,
    p_youtube_url: detail.youtubeUrl ?? null,
  });
  if (error) throw error;
  return data?.[0];
}

/* ─── Оценки ───────────────────────────────────────────────────────────────── */

export async function upsertRating(userId, releaseId, scores, summary, notes = {}) {
  const { error } = await supabase.from('ratings').upsert(
    {
      release_id: releaseId,
      user_id: userId,
      flow: scores.flow,
      beat: scores.beat,
      text: scores.text,
      delivery: scores.delivery,
      charisma: scores.charisma,
      summary,
      criterion_notes: notes,
    },
    { onConflict: 'release_id,user_id' }
  );
  if (error) throw error;
}

export async function deleteRating(userId, releaseId) {
  const { error } = await supabase
    .from('ratings')
    .delete()
    .eq('user_id', userId)
    .eq('release_id', releaseId);
  if (error) throw error;
}

/* ─── Рецензии ─────────────────────────────────────────────────────────────── */

export async function upsertReview(userId, releaseId, title, body) {
  const { error } = await supabase.from('reviews').upsert(
    { release_id: releaseId, user_id: userId, title, body },
    { onConflict: 'release_id,user_id' }
  );
  if (error) throw error;
}

/* ─── Люди ─────────────────────────────────────────────────────────────────── */

export async function members(query = null) {
  const { data, error } = await supabase.rpc('members_list', { p_query: query });
  if (error) throw error;
  return data ?? [];
}

export async function profile(username) {
  const { data, error } = await supabase.rpc('profile_detail', { p_username: username });
  if (error) throw error;
  return data;
}

export async function updateProfile(id, patch) {
  const { error } = await supabase.from('profiles').update(patch).eq('id', id);
  if (error) throw error;
}

/* ─── Ошибки по-человечески ────────────────────────────────────────────────── */

export function errorText(err) {
  const m = (err?.message || '').toLowerCase();
  if (m.includes('invalid invite code')) return 'Такого инвайта нет.';
  if (m.includes('invite already used')) return 'Этот инвайт уже использован.';
  if (m.includes('invite expired')) return 'Инвайт просрочен. Попросите новый.';
  if (m.includes('invalid login credentials')) return 'Неверный email или пароль.';
  if (m.includes('profiles_username_uniq')) return 'Такой ник уже занят.';
  if (m.includes('user already registered')) return 'Эта почта уже зарегистрирована.';
  if (m.includes('failed to fetch') || m.includes('networkerror')) {
    return 'Нет соединения. Проверьте сеть и попробуйте снова.';
  }
  if (m.includes('password should be')) return 'Слишком короткий пароль.';
  return err?.message || 'Что-то пошло не так.';
}


/* ─── Исполнители ──────────────────────────────────────────────────────────── */

export async function artistDetail(artist) {
  const { data, error } = await supabase.rpc('artist_detail', { p_artist: artist });
  if (error) throw error;
  return data;
}

export async function artistsList(query = null) {
  const { data, error } = await supabase.rpc('artists_list', {
    p_query: query || null,
    p_limit: 60,
  });
  if (error) throw error;
  return data ?? [];
}

/* Уже заведённый релиз по паре источник+id. Нужен, чтобы карточка
   исполнителя и поиск не создавали дубли. */
export async function findReleaseBySource(source, sourceId) {
  const { data, error } = await supabase
    .from('releases')
    .select('id')
    .eq('source', source)
    .eq('source_id', String(sourceId))
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

/* Какие из перечисленных релизов уже в базе — одним запросом. */
export async function releasesInBase(ids) {
  if (!ids?.length) return new Set();
  const { data, error } = await supabase
    .from('releases')
    .select('source, source_id')
    .in('source_id', ids.map(String));
  if (error) throw error;
  return new Set((data ?? []).map((r) => `${r.source}:${r.source_id}`));
}

/* Завести релиз из каталога: если он уже есть — просто отдать его id,
   иначе вытянуть полную карточку с треклистом и сохранить. */
export async function addReleaseFromSource(source, sourceId) {
  const existing = await findReleaseBySource(source, sourceId);
  if (existing) return { release_id: existing, existed: true };

  const raw = await lookupRelease(source, sourceId);
  const detail = await fillPreviews(raw);
  const saved = await saveRelease(detail);
  return { release_id: saved?.release_id, existed: false };
}
