/**
 * Поиск релизов и превью во внешних базах. Работает прямо из браузера:
 * iTunes и Deezer отдают Access-Control-Allow-Origin: *, сервер не нужен.
 *
 * iTunes — основной источник: дата релиза, треклист, превью, русский каталог.
 * Deezer — запасной: у него есть то, чего нет в iTunes, и обложки 1000px.
 */

const ITUNES = 'https://itunes.apple.com';
const DEEZER = 'https://api.deezer.com';

function inferKind(trackCount, title) {
  const lower = title.toLowerCase();
  if (lower.includes('mixtape') || lower.includes('микстейп')) return 'mixtape';
  if (trackCount === 1 || lower.endsWith('- single') || lower.includes('single')) return 'single';
  if (trackCount !== null && trackCount <= 6) return 'ep';
  return 'album';
}

function upscaleItunesArtwork(url) {
  if (!url) return null;
  return url.replace(/\/\d+x\d+bb\.(jpg|png)$/, '/1000x1000bb.$1');
}

/* iTunes отдаёт треки с диском и номером. Приводим к плоской нумерации,
   чтобы 2-дисковые релизы не схлопывались. */
function itunesTracks(results) {
  const tracks = results
    .filter((r) => r.wrapperType === 'track' && r.trackName)
    .map((r) => ({
      disc: r.discNumber ?? 1,
      position: r.trackNumber ?? 0,
      title: r.trackName,
      durationMs: r.trackTimeMillis ?? null,
      previewUrl: r.previewUrl ?? null,
    }))
    .sort((a, b) => (a.disc - b.disc) || (a.position - b.position));

  return tracks.map((t, i) => ({
    position: i + 1,
    title: t.title,
    durationMs: t.durationMs,
    previewUrl: t.previewUrl,
  }));
}

async function getJson(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function searchItunes(term, limit = 20) {
  if (!term.trim()) return [];
  const url =
    `${ITUNES}/search?term=${encodeURIComponent(term)}` +
    `&entity=album&limit=${limit}&country=ru`;
  const data = await getJson(url);

  return (data.results ?? [])
    .filter((r) => r.wrapperType === 'collection' && r.collectionId && r.collectionName)
    .map((r) => {
      const title = r.collectionName;
      const trackCount = r.trackCount ?? null;
      return {
        title,
        artist: r.artistName ?? '',
        kind: inferKind(trackCount, title),
        releaseDate: r.releaseDate ? r.releaseDate.slice(0, 10) : null,
        coverUrl: upscaleItunesArtwork(r.artworkUrl100),
        trackCount,
        source: 'itunes',
        sourceId: String(r.collectionId),
        appleUrl: r.collectionViewUrl ?? null,
      };
    });
}

export async function lookupItunes(collectionId) {
  const url = `${ITUNES}/lookup?id=${encodeURIComponent(collectionId)}&entity=song&country=ru`;
  const data = await getJson(url);
  const results = data.results ?? [];

  const album = results.find((r) => r.wrapperType === 'collection');
  if (!album) throw new Error('релиз не найден в iTunes');

  const tracks = itunesTracks(results);
  const title = album.collectionName ?? '';
  const trackCount = album.trackCount ?? tracks.length;

  return {
    title,
    artist: album.artistName ?? '',
    kind: inferKind(trackCount, title),
    releaseDate: album.releaseDate ? album.releaseDate.slice(0, 10) : null,
    coverUrl: upscaleItunesArtwork(album.artworkUrl100),
    trackCount,
    source: 'itunes',
    sourceId: String(album.collectionId),
    appleUrl: album.collectionViewUrl ?? null,
    spotifyUrl: null,
    youtubeUrl: null,
    tracks,
  };
}

export async function searchDeezer(term, limit = 20) {
  if (!term.trim()) return [];
  const url = `${DEEZER}/search/album?q=${encodeURIComponent(term)}&limit=${limit}`;
  const data = await getJson(url);

  return (data.data ?? []).map((r) => {
    const trackCount = r.nb_tracks ?? null;
    return {
      title: r.title,
      artist: r.artist?.name ?? '',
      kind: inferKind(trackCount, r.title),
      releaseDate: r.release_date ?? null,
      coverUrl: r.cover_xl ?? null,
      trackCount,
      source: 'deezer',
      sourceId: String(r.id),
      appleUrl: null,
    };
  });
}

export async function lookupDeezer(albumId) {
  const data = await getJson(`${DEEZER}/album/${encodeURIComponent(albumId)}`);

  const tracks = (data.tracks?.data ?? []).map((t, i) => ({
    position: t.track_position ?? i + 1,
    title: t.title,
    durationMs: t.duration ? t.duration * 1000 : null,
    previewUrl: t.preview ?? null,
  }));

  const trackCount = data.nb_tracks ?? tracks.length;

  return {
    title: data.title,
    artist: data.artist?.name ?? '',
    kind: inferKind(trackCount, data.title),
    releaseDate: data.release_date ?? null,
    coverUrl: data.cover_xl ?? null,
    trackCount,
    source: 'deezer',
    sourceId: String(data.id),
    appleUrl: null,
    spotifyUrl: null,
    youtubeUrl: null,
    tracks,
  };
}

function normalize(s) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export async function searchReleases(term) {
  const [itunes, deezer] = await Promise.allSettled([
    searchItunes(term),
    searchDeezer(term),
  ]);

  const primary = itunes.status === 'fulfilled' ? itunes.value : [];
  const secondary = deezer.status === 'fulfilled' ? deezer.value : [];

  const seen = new Set(primary.map((r) => `${normalize(r.artist)}|${normalize(r.title)}`));
  const merged = [...primary];

  for (const r of secondary) {
    const key = `${normalize(r.artist)}|${normalize(r.title)}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(r);
    }
  }

  if (itunes.status === 'rejected' && deezer.status === 'rejected') {
    throw new Error('оба источника недоступны');
  }

  return merged;
}

export async function lookupRelease(source, sourceId) {
  return source === 'itunes' ? lookupItunes(sourceId) : lookupDeezer(sourceId);
}

/* Ссылка на YouTube-поиск — надёжнее, чем пытаться угадать видео.
   Открывается в новой вкладке и всегда что-то находит. */
export function youtubeSearchUrl(artist, title) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title}`)}`;
}

export function spotifySearchUrl(artist, title) {
  return `https://open.spotify.com/search/${encodeURIComponent(`${artist} ${title}`)}`;
}
