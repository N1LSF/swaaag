import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { TONES } from '../data.js';
import { Art, Button, Empty, ErrorBox, Section, Spinner } from '../components/ui.jsx';
import { artistDetail, artistsList, addReleaseFromSource, errorText } from '../lib/api.js';
import { lookupDeezerArtist, resolveDeezerArtist } from '../lib/music-search.js';
import { usePlayer, PlayButton } from '../components/Player.jsx';
import { usePageTitle } from '../lib/usePageTitle.js';

const TONE_KEYS = Object.keys(TONES);

function fallbackTones(id = '') {
  const idx = Math.abs([...id].reduce((a, c) => a + c.charCodeAt(0), 0)) % TONE_KEYS.length;
  return { tones: TONES[TONE_KEYS[idx]], light: 160 + (idx * 13) % 60 };
}

const plural = (n, one, few, many) => {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
};

function fmtDur(ms) {
  if (!ms) return null;
  const total = Math.round(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/* Релиз в клубе: строка со средним баллом, раскрывается в треклист. */
function ClubRelease({ r, player }) {
  const [open, setOpen] = useState(false);
  const fallback = fallbackTones(r.id);
  const tracks = r.tracks ?? [];

  return (
    <div className="club-release">
      <div className="list-row" style={{ borderBottom: open ? '0' : undefined }}>
        <Link to={`/release/${r.id}`} style={{ width: 64, flex: 'none', display: 'block' }}>
          {r.cover_url ? (
            <img
              src={r.cover_url}
              alt=""
              loading="lazy"
              style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 'var(--r-sm)' }}
            />
          ) : (
            <Art tones={fallback.tones} light={fallback.light} size="art-tile--sm" />
          )}
        </Link>
        <div style={{ minWidth: 0 }}>
          <Link to={`/release/${r.id}`} style={{ fontSize: 15, fontWeight: 500 }}>
            {r.title}
          </Link>
          <div className="tiny muted">
            {r.type} · {r.year}
            {r.tracks_count ? ` · ${r.tracks_count} ${plural(r.tracks_count, 'трек', 'трека', 'треков')}` : ''}
          </div>
          {tracks.length > 0 && (
            <button
              type="button"
              className="linkish tiny"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              style={{ marginTop: 6 }}
            >
              {open ? 'Скрыть треки' : `Треки (${tracks.length})`}
            </button>
          )}
        </div>
        <div style={{ textAlign: 'right', flex: 'none' }}>
          {r.avg != null ? (
            <>
              <div className="mono" style={{ fontSize: 17, fontWeight: 600 }}>
                {Number(r.avg).toFixed(1)}
              </div>
              <div className="tiny faint">
                {r.count} {plural(r.count, 'оценка', 'оценки', 'оценок')}
              </div>
            </>
          ) : (
            <span className="badge">без оценок</span>
          )}
        </div>
      </div>

      {open && (
        <div className="tracklist" style={{ padding: '4px 0 14px 80px' }}>
          {tracks.map((t) => (
            <div className="track" key={t.id ?? t.n}>
              <span className="track__num">{String(t.n).padStart(2, '0')}</span>
              <PlayButton
                track={{ ...t, preview_url: t.preview_url }}
                playing={player.playing}
                failed={player.failed}
                onToggle={player.toggle}
              />
              <span className="track__name">{t.name}</span>
              <span className="track__dur">{t.dur}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* Чужой альбом из Deezer: карточка с кнопкой «добавить в клуб». */
function CatalogAlbum({ a, inClub, onAdd, adding }) {
  return (
    <div className="aresult" style={{ cursor: 'default' }}>
      {a.coverUrl ? (
        <img
          src={a.coverUrl}
          alt=""
          loading="lazy"
          style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 'var(--r-sm)' }}
        />
      ) : (
        <div className="art-tile" aria-hidden="true" />
      )}
      <div>
        <div className="aresult__title">{a.title}</div>
        <div className="aresult__sub">
          {a.releaseDate ? a.releaseDate.slice(0, 4) : '—'}
          {a.trackCount ? ` · ${a.trackCount} ${plural(a.trackCount, 'трек', 'трека', 'треков')}` : ''}
        </div>
      </div>
      {inClub ? (
        <span className="badge badge--ok">уже в клубе</span>
      ) : (
        <Button size="sm" variant="outline" loading={adding} onClick={onAdd}>
          В клуб
        </Button>
      )}
    </div>
  );
}

export default function Artist() {
  const { name } = useParams();
  const [params] = useSearchParams();
  const deezerId = params.get('deezer');

  const [club, setClub] = useState(null);
  const [ext, setExt] = useState(null);
  const [others, setOthers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [extLoading, setExtLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addingId, setAddingId] = useState(null);
  const [added, setAdded] = useState(new Set());

  const player = usePlayer();

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setClub(null);

    Promise.all([artistDetail(name).catch(() => null), artistsList().catch(() => [])])
      .then(([detail, list]) => {
        if (!alive) return;
        setClub(detail ?? null);
        setOthers(
          (list ?? [])
            .filter((a) => a.artist.toLowerCase() !== name.toLowerCase())
            .slice(0, 8)
        );
      })
      .catch((e) => alive && setError(errorText(e)))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [name]);

  // Профиль в Deezer: картинка, дискография, популярные треки. Грузим отдельно,
  // чтобы страница клуба не ждала внешний каталог.
  useEffect(() => {
    let alive = true;
    setExtLoading(true);
    setExt(null);

    (async () => {
      try {
        const id = deezerId || (await resolveDeezerArtist(name))?.sourceId;
        if (!id) return;
        const profile = await lookupDeezerArtist(id);
        if (alive) setExt(profile);
      } catch {
        // Deezer недоступен — страница клуба работает и без него.
      } finally {
        if (alive) setExtLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [name, deezerId]);

  const clubByTitle = useMemo(() => {
    const map = new Set();
    for (const r of club?.releases ?? []) {
      map.add(`${r.title.toLowerCase()}|${(r.release_date ?? '').slice(0, 4)}`);
      map.add(r.title.toLowerCase());
    }
    return map;
  }, [club]);

  const isInClub = useCallback(
    (a) => {
      const year = (a.releaseDate ?? '').slice(0, 4);
      return (
        added.has(`${a.source}:${a.sourceId}`) ||
        clubByTitle.has(`${a.title.toLowerCase()}|${year}`) ||
        clubByTitle.has(a.title.toLowerCase())
      );
    },
    [clubByTitle, added]
  );

  async function addAlbum(a) {
    setAddingId(a.sourceId);
    try {
      await addReleaseFromSource(a.source, a.sourceId);
      setAdded((prev) => new Set(prev).add(`${a.source}:${a.sourceId}`));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setAddingId(null);
    }
  }

  usePageTitle(
    club?.artist ?? ext?.name ?? name,
    club
      ? `${club.artist} в клубе SWAAAG: ${club.release_count} релизов, средний балл ${club.avg_total ?? '—'} из 50.`
      : `${ext?.name ?? name} — дискография и треки.`
  );

  if (loading) return <Spinner />;
  if (!club && !ext && !extLoading) {
    return (
      <ErrorBox
        title="Исполнитель не найден"
        text="Ни в клубе, ни в Deezer такого имени нет. Проверьте написание или добавьте его релиз."
      />
    );
  }

  const displayName = club?.artist ?? ext?.name ?? name;
  const years =
    club?.first_release && club?.last_release
      ? club.first_release.slice(0, 4) === club.last_release.slice(0, 4)
        ? club.first_release.slice(0, 4)
        : `${club.first_release.slice(0, 4)}–${club.last_release.slice(0, 4)}`
      : null;

  const catalog = (ext?.albums ?? []).filter((a) => !isInClub(a));
  const topTracks = ext?.tracks ?? [];

  return (
    <>
      <div className="page-head">
        <div className="row" style={{ gap: 18, alignItems: 'center' }}>
          {ext?.imageUrl && (
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: '999px',
                overflow: 'hidden',
                flex: 'none',
                border: '1px solid var(--line-strong)',
              }}
            >
              <img
                src={ext.imageUrl}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          )}
          <div>
            <span className="eyebrow">Исполнитель</span>
            <h1 className="page-title" style={{ marginTop: 10 }}>{displayName}</h1>
            <p className="page-sub">
              {club
                ? `${club.release_count} ${plural(club.release_count, 'релиз', 'релиза', 'релизов')} в клубе`
                : 'в клубе релизов пока нет'}
              {years ? ` · ${years}` : ''}
              {club?.avg_total ? ` · средний балл ${Number(club.avg_total).toFixed(1)} из 50` : ''}
              {ext?.fans ? ` · ${ext.fans.toLocaleString('ru-RU')} слушателей в Deezer` : ''}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBox title="Не получилось" text={error} onRetry={() => setError(null)} retryLabel="Понятно" />
        </div>
      )}

      <Section title="Релизы в клубе">
        {club?.releases?.length ? (
          <div>
            {club.releases.map((r) => (
              <ClubRelease key={r.id} r={r} player={player} />
            ))}
          </div>
        ) : (
          <Empty
            title="Релизов пока нет"
            text="Возьмите любой альбом из дискографии ниже — он появится в клубе вместе с треклистом."
          />
        )}
      </Section>

      {topTracks.length > 0 && (
        <Section title="Популярные треки" aside={<span className="tiny faint">по версии Deezer</span>}>
          <div className="tracklist">
            {topTracks.map((t) => (
              <div className="track" key={t.id}>
                <span className="track__num">{String(t.position).padStart(2, '0')}</span>
                <PlayButton
                  track={{ ...t, preview_url: t.previewUrl, n: t.position, name: t.title }}
                  playing={player.playing}
                  failed={player.failed}
                  onToggle={player.toggle}
                />
                <span className="track__name">{t.title}</span>
                {t.album?.title && <span className="tiny faint">{t.album.title}</span>}
                <span className="track__dur">{fmtDur(t.durationMs)}</span>
              </div>
            ))}
          </div>
        </Section>
      )}

      {extLoading && !ext && (
        <Section title="Дискография">
          <div className="results-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="aresult" key={i} aria-hidden="true">
                <div className="sk" style={{ aspectRatio: '1/1' }} />
                <div className="sk" style={{ height: 12, width: '75%' }} />
                <div className="sk" style={{ height: 10, width: '45%' }} />
              </div>
            ))}
          </div>
        </Section>
      )}

      {catalog.length > 0 && (
        <Section
          title="Ещё в каталоге"
          aside={<span className="tiny faint">Deezer · {catalog.length}</span>}
        >
          <div className="results-grid">
            {catalog.map((a) => (
              <CatalogAlbum
                key={`${a.source}:${a.sourceId}`}
                a={a}
                inClub={isInClub(a)}
                adding={addingId === a.sourceId}
                onAdd={() => addAlbum(a)}
              />
            ))}
          </div>
        </Section>
      )}

      {others.length > 0 && (
        <Section title="Ещё в клубе">
          <div className="row row--wrap" style={{ gap: 8 }}>
            {others.map((a) => (
              <Link key={a.artist} to={`/artist/${encodeURIComponent(a.artist)}`} className="chip">
                {a.artist}
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
