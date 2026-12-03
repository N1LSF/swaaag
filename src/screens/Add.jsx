import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Empty, ErrorBox, Field, Segmented } from '../components/ui.jsx';
import { saveRelease, feed, errorText } from '../lib/api.js';
import { searchReleases, lookupRelease } from '../lib/music-search.js';

const KINDS = [
  { key: 'all', label: 'Всё' },
  { key: 'albums', label: 'Альбомы' },
  { key: 'tracks', label: 'Треки' },
];

const TYPES = ['Альбом', 'EP', 'Сингл', 'Микстейп'];
const RU_TO_KIND = { 'Альбом': 'album', 'EP': 'ep', 'Сингл': 'single', 'Микстейп': 'mixtape' };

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
        </span>
        {r.inBase && <span className="badge badge--ok">уже в базе</span>}
      </div>
    </button>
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
  const [kind, setKind] = useState('all');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null); // null — ещё не искали
  const [selected, setSelected] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [existing, setExisting] = useState(new Set());
  const reqId = useRef(0);

  // Какие из наших релизов уже есть в базе — по source_id.
  useEffect(() => {
    feed({ limit: 500 })
      .then(() => {})
      .catch(() => {});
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
      const found = await searchReleases(term);
      if (my !== reqId.current) return;

      // Помечаем то, что уже в базе: спрашиваем у Supabase по source_id.
      const { supabase } = await import('../lib/supabase.js');
      const ids = found.map((r) => r.sourceId);
      let inBase = new Set();
      if (ids.length) {
        const { data } = await supabase
          .from('releases')
          .select('source, source_id')
          .in('source_id', ids);
        inBase = new Set((data ?? []).map((r) => `${r.source}:${r.source_id}`));
      }
      setExisting(inBase);
      setResults(
        found
          .filter((r) => {
            if (kind === 'albums') return r.trackCount !== 1;
            if (kind === 'tracks') return r.trackCount === 1;
            return true;
          })
          .map((r) => ({ ...r, inBase: inBase.has(`${r.source}:${r.sourceId}`) }))
      );
    } catch (err) {
      if (my === reqId.current) setError(errorText(err));
    } finally {
      if (my === reqId.current) setSearching(false);
    }
  }

  async function addSelected() {
    if (!selected) return;
    if (selected.inBase) {
      const { supabase } = await import('../lib/supabase.js');
      const { data } = await supabase
        .from('releases')
        .select('id')
        .eq('source', selected.source)
        .eq('source_id', selected.sourceId)
        .maybeSingle();
      if (data?.id) navigate(`/release/${data.id}`);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const detail = await lookupRelease(selected.source, selected.sourceId);
      const result = await saveRelease(detail);
      navigate(`/release/${result.release_id}`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Добавить релиз</h1>
          <p className="page-sub">Найдите в каталоге или заведите вручную, если поиск не нашёл.</p>
        </div>
      </div>

      <form className="toolbar" style={{ paddingTop: 0 }} onSubmit={search}>
        <input
          className="input toolbar__search"
          type="search"
          placeholder="Название или артист"
          aria-label="Название или артист"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Segmented options={KINDS} value={kind} onChange={setKind} label="Что ищем" />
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
          title="Введите название"
          text="Начните печатать название релиза или имя артиста — ищем в iTunes и Deezer."
        />
      )}

      {!error && !searching && results !== null && results.length === 0 && (
        <div className="stack" style={{ gap: 20 }}>
          <Empty
            icon="∅"
            title="Ничего не нашли"
            text="Проверьте написание или заведите релиз вручную — он попадёт в базу клуба."
          />
          <div className="preview" style={{ display: 'block' }}>
            <ManualForm onSaved={(id) => navigate(`/release/${id}`)} />
          </div>
        </div>
      )}

      {!error && !searching && results !== null && results.length > 0 && (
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

          {selected && (
            <div className="preview">
              <div style={{ width: 88, flex: 'none' }}>
                {selected.coverUrl ? (
                  <img
                    src={selected.coverUrl}
                    alt=""
                    style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 'var(--r-sm)' }}
                  />
                ) : (
                  <div className="art-tile" aria-hidden="true" />
                )}
              </div>
              <div style={{ flex: 1, minWidth: 180 }}>
                <div className="tiny faint" style={{ marginBottom: 4 }}>
                  Превью перед сохранением
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, letterSpacing: '-0.02em' }}>
                  {selected.title}
                </div>
                <div className="small muted">
                  {selected.artist} · {selected.releaseDate ? selected.releaseDate.slice(0, 4) : '—'} ·{' '}
                  {selected.trackCount > 1 ? `${selected.trackCount} треков` : 'сингл'}
                </div>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <Button variant="ghost" onClick={() => setSelected(null)}>Отмена</Button>
                <Button variant="primary" loading={saving} onClick={addSelected}>
                  {selected.inBase ? 'Открыть существующий' : 'Добавить в клуб'}
                </Button>
              </div>
            </div>
          )}

          {selected?.inBase && (
            <p className="tiny faint">
              Этот релиз уже есть в базе — кнопка откроет существующую карточку, дубль не создастся.
            </p>
          )}
        </div>
      )}

      {!error && !searching && results !== null && results.length > 0 && (
        <div style={{ marginTop: 26 }}>
          <ManualForm onSaved={(id) => navigate(`/release/${id}`)} />
        </div>
      )}
    </>
  );
}
