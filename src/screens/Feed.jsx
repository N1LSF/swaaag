import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Art, Button, Empty, ErrorBox, Segmented, SkeletonCard } from '../components/ui.jsx';
import { feed, artistsList, errorText } from '../lib/api.js';
import { usePageTitle } from '../lib/usePageTitle.js';
import { TONES } from '../data.js';

const SORTS = [
  { key: 'new', label: 'Новые' },
  { key: 'avg', label: 'По среднему' },
  { key: 'discuss', label: 'По обсуждению' },
];

const TYPE_FILTERS = [
  { label: 'Все', kind: null },
  { label: 'Альбом', kind: 'album' },
  { label: 'EP', kind: 'ep' },
  { label: 'Сингл', kind: 'single' },
  { label: 'Микстейп', kind: 'mixtape' },
];

const TONE_KEYS = Object.keys(TONES);

/* Заглушка обложки: если у релиза нет cover_url, берём семью тонов по id,
   чтобы карточка выглядела так же, как в макете. */
function coverFor(r) {
  const idx = Math.abs(
    [...r.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  ) % TONE_KEYS.length;
  return { tones: TONES[TONE_KEYS[idx]], light: 160 + (idx * 13) % 60 };
}

function ReleaseCard({ r }) {
  const fallback = coverFor(r);
  return (
    <Link to={`/release/${r.id}`} className="rcard">
      <div className="rcard__art">
        {r.cover_url ? (
          <img
            src={r.cover_url}
            alt={`Обложка ${r.title}`}
            loading="lazy"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `linear-gradient(${fallback.light}deg, ${fallback.tones[0]} 0%, ${fallback.tones[1]} 34%, ${fallback.tones[2]} 68%, ${fallback.tones[3]} 100%)`,
            }}
            aria-hidden="true"
          />
        )}
      </div>

      <div className="rcard__body">
        <div className="rcard__meta">
          <span className="tag">{r.type}</span>
          <span className="faint tiny">·</span>
          <span className="tag">{r.year}</span>
        </div>
        <div>
          <div className="rcard__title">{r.title}</div>
          <div className="rcard__artist">{r.artist}</div>
        </div>
        <div className="rcard__score">
          <div>
            <div className="score-big">
              {r.avg != null ? Number(r.avg).toFixed(1) : '—'}
              <span> / 50</span>
            </div>
            <div className="tiny faint mono" style={{ marginTop: 6 }}>
              {r.count} {r.count === 1 ? 'оценка' : r.count > 1 && r.count < 5 ? 'оценки' : 'оценок'}
              {r.spread != null ? ` · разброс ${r.spread}` : ''}
            </div>
          </div>
          {r.mine == null ? (
            <span className="badge badge--warn">не оценён</span>
          ) : (
            <span className="badge badge--accent mono">ваша {r.mine}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function Feed() {
  usePageTitle('Лента релизов', 'Альбомы и EP, которые оценивает клуб. Средний балл из 50 и разброс между участниками.');
  const [params, setParams] = useSearchParams();
  const [sort, setSort] = useState('new');
  const [type, setType] = useState('Все');
  const [onlyUnrated, setOnlyUnrated] = useState(false);
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [year, setYear] = useState('');

  const [rows, setRows] = useState([]);
  const [artistHits, setArtistHits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const kind = TYPE_FILTERS.find((t) => t.label === type)?.kind ?? null;

  // Поиск из шапки приходит как /?q=… — подхватываем его и в поле, и в запрос.
  useEffect(() => {
    const fromUrl = params.get('q') ?? '';
    if (fromUrl !== query) setQuery(fromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    const term = query.trim();

    const timer = setTimeout(() => {
      // Вместе с релизами ищем исполнителей: по запросу «Скриптонит» человек
      // чаще хочет его карточку с треками, а не отдельный сингл с феатом.
      Promise.all([
        feed({
          sort,
          kind,
          onlyUnrated,
          year: year ? Number(year) : null,
          query: term || null,
        }),
        term && !kind && !year && !onlyUnrated
          ? artistsList(term).catch(() => [])
          : Promise.resolve([]),
      ])
        .then(([data, artists]) => {
          if (!alive) return;
          setRows(data);
          setArtistHits((artists ?? []).slice(0, 6));
        })
        .catch((e) => {
          if (alive) setError(errorText(e));
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    }, query ? 350 : 0);

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [sort, kind, onlyUnrated, year, query]);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Клуб релизов</span>
          <h1 className="page-title" style={{ marginTop: 10 }}>Что слушал клуб.</h1>
          <p className="page-sub">
            Каждый релиз получает оценку по пяти критериям. Средний балл — из 50,
            разброс показывает, насколько клуб разошёлся.
          </p>
        </div>
        <div className="row row--wrap" style={{ gap: 10 }}>
          <Button variant="primary" to="/add">Добавить релиз</Button>
          <Button variant="outline" to="/members">Участники</Button>
        </div>
      </div>

      <div className="toolbar">
        <input
          className="input toolbar__search"
          type="search"
          placeholder="Поиск по названию и артисту"
          aria-label="Поиск по названию и артисту"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Segmented options={SORTS} value={sort} onChange={setSort} label="Сортировка" />
      </div>

      <div className="row row--wrap" style={{ paddingBottom: 28, gap: 8 }}>
        {TYPE_FILTERS.map((t) => (
          <button
            key={t.label}
            type="button"
            className={`chip ${type === t.label ? 'chip--active' : ''}`}
            onClick={() => setType(t.label)}
          >
            {t.label}
          </button>
        ))}
        <select
          className="select"
          style={{ width: 'auto', minHeight: 34, fontSize: 13, borderRadius: 999 }}
          aria-label="Год"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          <option value="">Все годы</option>
          {[2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015].map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <button
          type="button"
          className={`chip ${onlyUnrated ? 'chip--active' : ''}`}
          onClick={() => setOnlyUnrated((v) => !v)}
          aria-pressed={onlyUnrated}
        >
          Только неоценённые мной
        </button>
      </div>

      {error && (
        <ErrorBox
          title="Лента не загрузилась"
          text={error}
          onRetry={() => setSort((s) => s)}
        />
      )}

      {!error && loading && (
        <div className="grid-releases">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {!error && !loading && artistHits.length > 0 && (
        <div style={{ paddingBottom: 26 }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>Исполнители</div>
          <div className="row row--wrap" style={{ gap: 8 }}>
            {artistHits.map((a) => (
              <Link
                key={a.artist}
                to={`/artist/${encodeURIComponent(a.artist)}`}
                className="chip chip--artist"
              >
                {a.cover_url && <img src={a.cover_url} alt="" className="chip__thumb" />}
                <span>{a.artist}</span>
                <span className="tiny faint">
                  {a.release_count} {a.release_count === 1 ? 'релиз' : 'релиза'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {!error && !loading && rows.length === 0 && (
        <Empty
          title={query || kind || onlyUnrated || year ? 'Ничего не нашлось' : 'Пока ничего нет'}
          text={
            query || kind || onlyUnrated || year
              ? artistHits.length
                ? 'Релизов по этому запросу нет, но есть карточка исполнителя — откройте её выше или загляните в каталог.'
                : 'Попробуйте снять фильтры или поискать по другому названию. Или найдите исполнителя в каталоге.'
              : 'В клубе ещё ни одного релиза. Добавьте первый — остальные подтянутся.'
          }
          action={
            <div className="row row--wrap" style={{ gap: 8, justifyContent: 'center' }}>
              <Button variant="primary" to="/add">Добавить релиз</Button>
              {query.trim() && (
                <Button
                  variant="outline"
                  to={`/add?scope=artists&q=${encodeURIComponent(query.trim())}`}
                >
                  Найти исполнителя в Deezer
                </Button>
              )}
            </div>
          }
        />
      )}

      {!error && !loading && rows.length > 0 && (
        <>
          <div className="grid-releases">
            {rows.map((r) => (
              <ReleaseCard key={r.id} r={r} />
            ))}
          </div>
          <div className="end-of-list">
            <span>{rows.length} {rows.length === 1 ? 'релиз' : rows.length < 5 ? 'релиза' : 'релизов'}</span>
          </div>
        </>
      )}
    </>
  );
}
