/**
 * Поиск релизов, исполнителей и превью во внешних базах.
 *
 * iTunes отвечает прямо в браузер: дата релиза, треклист, превью, русский
 * каталог. Deezer каталогом богаче (по «джекес» у него 50 альбомов против
 * двух у iTunes), но CORS не отдаёт — ходим к нему через JSONP.
 */

const ITUNES = 'https://itunes.apple.com';
const DEEZER = 'https://api.deezer.com';

/* Deezer сам называет вид релиза (record_type), и это точнее, чем угадывать
   по числу треков: у сборников и мини-альбомов разметка бывает обманчивой. */
function kindFromRecordType(recordType, trackCount, title) {
  if (recordType === 'single') return 'single';
  if (recordType === 'ep') return 'ep';
  if (recordType === 'album' || recordType === 'compile') return 'album';
  return inferKind(trackCount, title);
}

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

/* Deezer не отдаёт Access-Control-Allow-Origin, поэтому fetch из браузера
   упирается в CORS. Но у Deezer есть JSONP (output=jsonp&callback=…): ответ
   приходит как <script>, и CORS его не касается. Это единственный способ
   получить Deezer из браузера — серверный прокси не годится, потому что
   pg_net отправляет запрос только при коммите транзакции, а RPC ждёт ответа
   внутри неё и всегда падает по таймауту. */
let jsonpSeq = 0;

function jsonp(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const name = `__dz${Date.now()}_${++jsonpSeq}`;
    const script = document.createElement('script');
    let done = false;

    const cleanup = () => {
      if (script.parentNode) script.parentNode.removeChild(script);
      try {
        delete window[name];
      } catch {
        window[name] = undefined;
      }
    };

    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      cleanup();
      reject(new Error('deezer timeout'));
    }, timeoutMs);

    window[name] = (data) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cleanup();
      reject(new Error('deezer unavailable'));
    };

    script.src = `${url}${url.includes('?') ? '&' : '?'}output=jsonp&callback=${name}`;
    document.head.appendChild(script);
  });
}

async function deezerGet(path, timeoutMs = 8000) {
  const data = await jsonp(`${DEEZER}${path}`, timeoutMs);
  if (data?.error) throw new Error(data.error.message || 'deezer error');
  return data;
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

/* В русском каталоге у части релизов превью нет вообще, хотя в US/GB/DE
   они есть. Поэтому: сначала RU (там правильные даты и названия для нашего
   каталога), а если превью не хватает — переспрашиваем другие регионы и
   добираем оттуда. */
const PREVIEW_REGIONS = ['us', 'gb', 'de'];

async function lookupRegion(collectionId, country) {
  const url = `${ITUNES}/lookup?id=${encodeURIComponent(collectionId)}&entity=song&country=${country}`;
  const data = await getJson(url);
  return data.results ?? [];
}

export async function lookupItunes(collectionId) {
  const results = await lookupRegion(collectionId, 'ru');

  const album = results.find((r) => r.wrapperType === 'collection');
  if (!album) throw new Error('релиз не найден в iTunes');

  let tracks = itunesTracks(results);

  if (tracks.some((t) => !t.previewUrl)) {
    for (const country of PREVIEW_REGIONS) {
      try {
        const alt = itunesTracks(await lookupRegion(collectionId, country));
        if (!alt.length) continue;

        const byTitle = new Map(alt.filter((t) => t.previewUrl).map((t) => [t.title, t.previewUrl]));
        const byPos = new Map(alt.filter((t) => t.previewUrl).map((t) => [t.position, t.previewUrl]));

        tracks = tracks.map((t) => ({
          ...t,
          previewUrl: t.previewUrl ?? byTitle.get(t.title) ?? byPos.get(t.position) ?? null,
        }));

        if (tracks.every((t) => t.previewUrl)) break;
      } catch {
        // Регион не ответил — пробуем следующий.
      }
    }
  }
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
  const data = await deezerGet(`/search/album?q=${encodeURIComponent(term)}&limit=${limit}`);

  return (data.data ?? []).map((r) => {
    const trackCount = r.nb_tracks ?? null;
    return {
      title: r.title,
      artist: r.artist?.name ?? '',
      artistId: r.artist?.id ? String(r.artist.id) : null,
      kind: kindFromRecordType(r.record_type, trackCount, r.title),
      releaseDate: r.release_date ?? null,
      coverUrl: r.cover_xl ?? null,
      trackCount,
      source: 'deezer',
      sourceId: String(r.id),
      appleUrl: null,
    };
  });
}

/* Исполнители в Deezer — с картинкой и числом альбомов, поэтому профили
   берём оттуда. iTunes в entity=musicArtist картинок не отдаёт вовсе. */
export async function searchDeezerArtists(term, limit = 20) {
  if (!term.trim()) return [];
  const data = await deezerGet(`/search/artist?q=${encodeURIComponent(term)}&limit=${limit}`);

  return (data.data ?? []).map((a) => ({
    name: a.name,
    imageUrl: a.picture_xl ?? a.picture_big ?? null,
    albumCount: a.nb_album ?? null,
    fans: a.nb_fan ?? null,
    source: 'deezer',
    sourceId: String(a.id),
  }));
}

export async function lookupDeezer(albumId) {
  const data = await deezerGet(`/album/${encodeURIComponent(albumId)}`);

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
    artistId: data.artist?.id ? String(data.artist.id) : null,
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

/* Карточка исполнителя из Deezer: дискография и популярные треки.
   Дискографию берём одним запросом (до 100 позиций), треки — из /top,
   потому что полный список треков артиста там не отдаётся вовсе. */
export async function lookupDeezerArtist(artistId) {
  const [artist, albums, top] = await Promise.all([
    deezerGet(`/artist/${encodeURIComponent(artistId)}`),
    deezerGet(`/artist/${encodeURIComponent(artistId)}/albums?limit=100`),
    deezerGet(`/artist/${encodeURIComponent(artistId)}/top?limit=25`),
  ]);

  return {
    name: artist.name,
    imageUrl: artist.picture_xl ?? artist.picture_big ?? null,
    albumCount: artist.nb_album ?? null,
    fans: artist.nb_fan ?? null,
    albums: (albums.data ?? []).map((a) => {
      const trackCount = a.nb_tracks ?? null;
      return {
        title: a.title,
        kind: kindFromRecordType(a.record_type, trackCount, a.title),
        releaseDate: a.release_date ?? null,
        coverUrl: a.cover_xl ?? a.cover_big ?? null,
        trackCount,
        source: 'deezer',
        sourceId: String(a.id),
        appleUrl: null,
      };
    }),
    tracks: (top.data ?? []).map((t, i) => ({
      id: String(t.id),
      position: i + 1,
      title: t.title,
      durationMs: t.duration ? t.duration * 1000 : null,
      previewUrl: t.preview ?? null,
      album: t.album ? { title: t.album.title, coverUrl: t.album.cover_small ?? null } : null,
    })),
  };
}

function normalize(s) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/* Насколько карточка похожа на то, что искали.
   Главное: если артист совпадает с запросом, это его релиз, а не чужой
   сингл с феатом. Без этого iTunes по «Скриптонит» выдаёт чужие треки,
   где он просто гостевой куплет, и настоящие альбомы тонут в выдаче. */
function relevance(r, term) {
  const q = normalize(term);
  const artist = normalize(r.artist);
  const title = normalize(r.title);

  let score = 0;

  if (artist === q) score += 100;
  else if (artist.startsWith(q)) score += 80;
  else if (artist.includes(q)) score += 60;
  else if (q.includes(artist) && artist.length > 2) score += 40;

  if (title === q) score += 70;
  else if (title.startsWith(q)) score += 50;
  else if (title.includes(q)) score += 30;

  // Свои полноценные альбомы выше синглов и фитов.
  if (r.kind === 'album') score += 25;
  else if (r.kind === 'mixtape') score += 20;
  else if (r.kind === 'ep') score += 15;
  else if (r.kind === 'single') score -= 5;

  // «feat.» в названии — почти всегда чужая пластинка.
  if (/feat\.|featuring|&/i.test(r.title)) score -= 25;

  // Больше треков — вероятнее настоящий альбом, а не промо-сингл.
  if ((r.trackCount ?? 0) >= 8) score += 12;
  else if ((r.trackCount ?? 0) >= 5) score += 6;

  // Свежие релизы чуть выше: люди чаще ищут актуальное.
  if (r.releaseDate) {
    const year = Number(r.releaseDate.slice(0, 4));
    if (year >= 2020) score += 4;
  }

  return score;
}

/* Источник не должен задерживать всю выдачу: если он не ответил за отведённое
   время, отдаём пустой список и показываем то, что успело прийти. */
function withDeadline(promise, ms, fallback) {
  let timer;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

export async function searchReleases(term) {
  const [itunes, deezer] = await Promise.allSettled([
    withDeadline(searchItunes(term, 50), 7000, []),
    withDeadline(searchDeezer(term, 50), 7000, []),
  ]);

  const primary = itunes.status === 'fulfilled' ? itunes.value : [];
  const secondary = deezer.status === 'fulfilled' ? deezer.value : [];

  // Один и тот же альбом в двух базах не должен занимать две карточки.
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

  return merged
    .map((r) => ({ ...r, _score: relevance(r, term) }))
    .sort((a, b) => b._score - a._score)
    .map(({ _score, ...r }) => r);
}

export async function lookupRelease(source, sourceId) {
  return source === 'itunes' ? lookupItunes(sourceId) : lookupDeezer(sourceId);
}

/* Из имени артиста в его карточку Deezer. У одного имени там бывает
   несколько профилей (пустой дубль и настоящий), поэтому среди одинаково
   подходящих берём того, у кого больше альбомов. */
export async function resolveDeezerArtist(name) {
  const list = await searchDeezerArtists(name, 10);
  if (!list.length) return null;

  const q = normalize(name);
  const rank = (a) => {
    const n = normalize(a.name);
    if (n === q) return 3;
    if (n.startsWith(q)) return 2;
    if (n.includes(q)) return 1;
    return 0;
  };

  return [...list].sort(
    (a, b) => rank(b) - rank(a) || (b.albumCount ?? 0) - (a.albumCount ?? 0)
  )[0];
}

/* iTunes отдаёт превью не для всех релизов (корейские, часть лейблов).
   Deezer почти всегда знает тот же альбом и отдаёт отрывок у каждого трека,
   поэтому недостающие превью добираем оттуда по совпадению названий. */
export async function fillPreviews(detail) {
  const missing = (detail.tracks ?? []).filter((t) => !t.previewUrl);
  if (missing.length === 0) return detail;

  const norm = (s) =>
    s
      .toLowerCase()
      .replace(/\(feat[^)]*\)|\[[^\]]*\]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();

  try {
    const candidates = await searchDeezer(`${detail.artist} ${detail.title}`, 10);
    if (!candidates.length) return detail;

    // Берём альбом Deezer с тем же названием и артистом.
    const target = candidates.find(
      (c) => norm(c.title) === norm(detail.title) || norm(c.title).includes(norm(detail.title))
    );
    if (!target) return detail;

    const full = await lookupDeezer(target.sourceId);
    const byTitle = new Map(full.tracks.map((t) => [norm(t.title), t.previewUrl]));

    const tracks = detail.tracks.map((t) => {
      if (t.previewUrl) return t;
      const hit = byTitle.get(norm(t.title));
      return hit ? { ...t, previewUrl: hit } : t;
    });

    const filled = tracks.filter((t) => t.previewUrl).length;
    if (filled === 0) return detail;

    return { ...detail, tracks };
  } catch {
    // Deezer недоступен — отдаём как есть, без превью.
    return detail;
  }
}

/* Ссылка на YouTube-поиск — надёжнее, чем пытаться угадать видео.
   Открывается в новой вкладке и всегда что-то находит. */
export function youtubeSearchUrl(artist, title) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title}`)}`;
}

export function spotifySearchUrl(artist, title) {
  return `https://open.spotify.com/search/${encodeURIComponent(`${artist} ${title}`)}`;
}
