import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Empty, ErrorBox, Field, Segmented } from '../components/ui.jsx';
import {
  addReleaseFromSource,
  errorText,
  findReleaseBySource,
  releasesInBase,
  saveRelease,
  artistsList,
} from '../lib/api.js';
import { searchReleases, searchDeezerArtists } from '../lib/music-search.js';

const KINDS = [
  { key: 'all', label: 'Всё' },
  { key: 'albums', label: 'Альбомы' },
  { key: 'tracks', label: 'Треки' },
];

const SCOPES = [
  { key: 'releases', label: 'Релизы' },
  { key: 'artists', label: 'Исполнители' },
];

const TYPES = ['Альбом', 'EP', 'Сингл', 'Микстейп'];
const RU_TO_KIND = { 'Альбом': 'album', 'EP': 'ep', 'Сингл': 'single', 'Микстейп': 'mixtape' };

const SOURCE_LABEL = { itunes: 'iTunes', deezer: 'Deezer' };

/* Ссылка на карточку исполнителя: страница сама подтянет профиль из Deezer
   и покажет дискографию, поэтому отдельный адрес не нужен. */
function artistLink(artist) {
  return `/artist/${encodeURIComponent(artist)}`;
}

function ResultCard({ r, selected, onSelect }) {
  return (
    <button
      type="button"
      className={`aresult ${selected ? 'aresult--selected' : ''} ${r.inBase ? 'aresult--disabled' : ''}`}
      onClick={() => onSelect(r)}
      aria-pressed={selected}
    >
      {r.coverUrl ? (
        <img
          src={r.coverUrl}
          alt=""
          loading="lazy"
          style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 'var(--r-sm)' }}
        />
      ) : (
        <div className="art-tile" aria-hidden="true" />
      )}
      <div>
        <div className="aresult__title">{r.title}</div>
        <div className="aresult__sub">
          {r.artist} · {r.releaseDate ? r.releaseDate.slice(0, 4) : '—'}
        </div>
      </div>
      <div className="row spread">
        <span className="tiny faint mono">
          {r.trackCount > 1 ? `${r.trackCount} треков` : '1 трек'}
          {SOURCE_LABEL[r.source] ? ` · ${SOURCE_LABEL[r.source]}` : ''}
        </span>
        {r.inBase && <span className="badge badge--ok">уже в базе</span>}
      </div>
    </button>
  );
}

/* Карточка исполнителя в выдаче: картинка из Deezer, число альбомов и
   переход в профиль, где видно треки. */
function ArtistCard({ a, club }) {
  return (
    <Link
      to={artistLink(a.name)}
      className="aresult"
      style={{ textDecoration: 'none' }}
      aria-label={`Открыть профиль ${a.name}`}
    >
      <div
        style={{
          width: '100%',
          aspectRatio: '1/1',
          borderRadius: '999px',
          overflow: 'hidden',
          background: 'var(--surface-2)',
        }}
      >
        {a.imageUrl ? (
          <img
            src={a.imageUrl}
            alt=""
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div
            aria-hidden="true"
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--font-display)',
              fontSize: 34,
              color: 'var(--text-faint)',
            }}
          >
            {a.name.slice(0, 1).toUpperCase()}
          </div>
        )}
      </div>
      <div>
        <div className="aresult__title">{a.name}</div>
        <div className="aresult__sub">
          {a.albumCount ? `${a.albumCount} альбомов` : 'исполнитель'}
          {SOURCE_LABEL[a.source] ? ` · ${SOURCE_LABEL[a.source]}` : ''}
        </div>
      </div>
      <div className="row spread">
        {club ? (
          <span className="badge badge--ok">
            {club.release_count}{' '}
            {club.release_count === 1 ? 'релиз' : club.release_count < 5 ? 'релиза' : 'релизов'} в клубе
          </span>
        ) : (
          <span className="badge">нет в клубе</span>
        )}
        <span className="tiny faint">Профиль →</span>
      </div>
    </Link>
  );
}

function ManualForm({ onSaved }) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [type, setType] = useState('Альбом');
  const [year, setYear] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = await saveRelease({
        title: title.trim(),
        artist: artist.trim(),
        kind: RU_TO_KIND[type],
        releaseDate: year ? `${year}-01-01` : null,
        coverUrl: coverUrl.trim() || null,
        source: 'manual',
        sourceId: null,
        tracks: [],
      });
      onSaved(result.release_id);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="stack" style={{ gap: 14 }} onSubmit={save}>
      <div className="row spread">
        <h3 className="section__title">Добавить вручную</h3>
        <span className="tiny faint">Поиск не нашёл — заводим сами</span>
      </div>
      <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <Field label="Название">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </Field>
        <Field label="Артист">
          <input className="input" value={artist} onChange={(e) => setArtist(e.target.value)} required />
        </Field>
        <Field label="Тип">
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <Field label="Год">
          <input
            className="input mono"
            inputMode="numeric"
            placeholder="2025"
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
        </Field>
      </div>
      <Field label="Ссылка на обложку" hint="Необязательно — можно вставить URL картинки">
        <input
          className="input"
          type="url"
          placeholder="https://…"
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
        />
      </Field>
      {error && <p className="field__error">{error}</p>}
      <div className="row" style={{ gap: 8 }}>
        <Button variant="primary" type="submit" loading={saving}>Сохранить релиз</Button>
      </div>
    </form>
  );
}

export default function Add() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [scope, setScope] = useState(params.get('scope') === 'artists' ? 'artists' : 'releases');
  const [kind, setKind] = useState('all');
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [results, setResults] = useState(null); // null — ещё не искали
  const [selected, setSelected] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const reqId = useRef(0);
  const autoSearched = useRef(false);

  // Переход с ленты («найти исполнителя в Deezer») приносит запрос в адресе:
  // сразу ищем, чтобы человек не жал кнопку второй раз.
  useEffect(() => {
    if (autoSearched.current) return;
    if (params.get('q')?.trim()) {
      autoSearched.current = true;
      search();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function search(e) {
    e?.preventDefault();
    const term = query.trim();
    if (!term) return;

    const my = ++reqId.current;
    setSearching(true);
    setError(null);
    setSelected(null);
    try {
      if (scope === 'artists') {
        // Два источника сразу: артисты клуба (всегда доступны) и Deezer
        // (картинки, дискография). Если Deezer не ответил — остаются свои.
        const [deezerRes, club] = await Promise.all([
          searchDeezerArtists(term, 30).catch(() => []),
          artistsList(term).catch(() => []),
        ]);
        if (my !== reqId.current) return;

        const clubByName = new Map((club ?? []).map((a) => [a.artist.toLowerCase(), a]));
        const merged = [];
        const seen = new Set();

        // Сначала те, кто уже в клубе: их и открывать полезнее всего.
        for (const a of club ?? []) {
          seen.add(a.artist.toLowerCase());
          merged.push({
            name: a.artist,
            imageUrl: a.cover_url,
            albumCount: a.release_count,
            source: 'club',
            sourceId: a.artist,
            club: a,
          });
        }
        for (const a of deezerRes) {
          const key = a.name.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          merged.push({ ...a, club: clubByName.get(key) ?? null });
        }

        setResults(merged);
      } else {
        const found = await searchReleases(term);
        if (my !== reqId.current) return;

        // Оба источника сразу: если Deezer не ответил, сверка с базой всё
        // равно нужна для того, что пришло из iTunes.
        const inBase = await releasesInBase(found.map((r) => r.sourceId)).catch(() => new Set());
        if (my !== reqId.current) return;

        setResults(
          found
            .filter((r) => {
              if (kind === 'albums') return r.trackCount !== 1;
              if (kind === 'tracks') return r.trackCount === 1;
              return true;
            })
            .map((r) => ({ ...r, inBase: inBase.has(`${r.source}:${r.sourceId}`) }))
        );
      }
    } catch (err) {
      if (my === reqId.current) setError(errorText(err));
    } finally {
      if (my === reqId.current) setSearching(false);
    }
  }

  async function addSelected() {
    if (!selected) return;
    if (selected.inBase) {
      const id = await findReleaseBySource(selected.source, selected.sourceId);
      if (id) navigate(`/release/${id}`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const { release_id } = await addReleaseFromSource(selected.source, selected.sourceId);
      navigate(`/release/${release_id}`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  const placeholder =
    scope === 'artists' ? 'Имя исполнителя' : 'Название релиза или артист';

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Добавить</h1>
          <p className="page-sub">
            Найдите релиз или исполнителя в каталоге — или заведите вручную, если поиск не нашёл.
          </p>
        </div>
      </div>

      <form className="toolbar" style={{ paddingTop: 0 }} onSubmit={search}>
        <input
          className="input toolbar__search"
          type="search"
          placeholder={placeholder}
          aria-label={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Segmented
          options={SCOPES}
          value={scope}
          onChange={(v) => {
            setScope(v);
            setResults(null);
            setSelected(null);
            setError(null);
          }}
          label="Что ищем"
        />
        {scope === 'releases' && (
          <Segmented options={KINDS} value={kind} onChange={setKind} label="Тип релиза" />
        )}
        <Button type="submit" loading={searching}>{searching ? 'Ищем…' : 'Найти'}</Button>
      </form>

      {error && (
        <ErrorBox
          title="Каталог недоступен"
          text={error}
          onRetry={() => search()}
        />
      )}

      {!error && searching && (
        <div className="results-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="aresult" key={i} aria-hidden="true">
              <div className="sk" style={{ aspectRatio: '1/1' }} />
              <div className="sk" style={{ height: 12, width: '80%' }} />
              <div className="sk" style={{ height: 10, width: '55%' }} />
            </div>
          ))}
        </div>
      )}

      {!error && !searching && results === null && (
        <Empty
          icon="⌕"
          title={scope === 'artists' ? 'Введите имя исполнителя' : 'Введите название'}
          text={
            scope === 'artists'
              ? 'Ищем в Deezer — карточка покажет дискографию и треки, а также что из этого уже есть в клубе.'
              : 'Начните печатать название релиза или имя артиста — ищем в iTunes и Deezer.'
          }
        />
      )}

      {!error && !searching && results !== null && results.length === 0 && (
        <div className="stack" style={{ gap: 20 }}>
          <Empty
            icon="∅"
            title="Ничего не нашли"
            text={
              scope === 'artists'
                ? 'Попробуйте другое написание — или добавьте его релиз, он появится в клубе как исполнитель.'
                : 'Проверьте написание или заведите релиз вручную — он попадёт в базу клуба.'
            }
          />
          {scope === 'releases' && (
            <div className="preview" style={{ display: 'block' }}>
              <ManualForm onSaved={(id) => navigate(`/release/${id}`)} />
            </div>
          )}
        </div>
      )}

      {!error && !searching && results !== null && results.length > 0 && scope === 'releases' && (
        <div className="stack" style={{ gap: 22 }}>
          <div className="results-grid">
            {results.map((r) => (
              <ResultCard
                key={`${r.source}:${r.sourceId}`}
                r={r}
                selected={selected?.sourceId === r.sourceId && selected?.source === r.source}
                onSelect={setSelected}
              />
            ))}
          </div>

          {selected?.inBase && (
            <p className="tiny faint">
              Этот релиз уже есть в базе — кнопка откроет существующую карточку, дубль не создастся.
            </p>
          )}
        </div>
      )}

      {!error && !searching && results !== null && results.length > 0 && scope === 'artists' && (
        <div className="results-grid">
          {results.map((a) => (
            <ArtistCard key={`${a.source}:${a.sourceId}`} a={a} club={a.club} />
          ))}
        </div>
      )}

      {!error && !searching && results !== null && results.length > 0 && scope === 'releases' && (
        <div style={{ marginTop: 26 }}>
          <ManualForm onSaved={(id) => navigate(`/release/${id}`)} />
        </div>
      )}

      {selected && scope === 'releases' && (
        <div className="picker-bar" role="region" aria-label="Выбранный релиз">
          <div className="picker-bar__inner">
            <div className="picker-bar__cover">
              {selected.coverUrl ? (
                <img
                  src={selected.coverUrl}
                  alt=""
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <div className="art-tile" aria-hidden="true" />
              )}
            </div>
            <div className="picker-bar__text">
              <div className="picker-bar__title">{selected.title}</div>
              <div className="picker-bar__sub">
                {selected.artist} · {selected.releaseDate ? selected.releaseDate.slice(0, 4) : '—'}
                {selected.inBase ? ' · уже в базе' : ''}
              </div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>Отмена</Button>
              <Button variant="primary" loading={saving} onClick={addSelected}>
                {selected.inBase ? 'Открыть' : 'Добавить в клуб'}
              </Button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
