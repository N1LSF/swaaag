import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CRITERIA, TONES } from '../data.js';
import {
  Art,
  Avatar,
  Button,
  CriteriaBars,
  Empty,
  ErrorBox,
  Section,
  Segmented,
  Spinner,
} from '../components/ui.jsx';
import { releaseDetail, errorText } from '../lib/api.js';
import { usePlayer, PlayButton, StreamLinks } from '../components/Player.jsx';
import { Markdown } from '../lib/markdown.jsx';
import { usePageTitle } from '../lib/usePageTitle.js';

const RATING_SORTS = [
  { key: 'score', label: 'По баллу' },
  { key: 'date', label: 'По дате' },
];

const TONE_KEYS = Object.keys(TONES);

function fallbackTones(id = '') {
  const idx = Math.abs([...id].reduce((a, c) => a + c.charCodeAt(0), 0)) % TONE_KEYS.length;
  return { tones: TONES[TONE_KEYS[idx]], light: 160 + (idx * 13) % 60 };
}

function RelHeader({ rel }) {
  const fallback = fallbackTones(rel.id);
  return (
    <div className="rel-header">
      <div className="rel-header__cover">
        {rel.cover_url ? (
          <img
            src={rel.cover_url}
            alt={`Обложка ${rel.title}`}
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }}
          />
        ) : (
          <Art tones={fallback.tones} light={fallback.light} label={rel.title} />
        )}
      </div>
      <div className="rel-header__body">
        <div className="row row--wrap" style={{ gap: 10 }}>
          <span className="tag">{rel.type}</span>
          <span className="faint tiny">·</span>
          <span className="tag">{rel.year}</span>
          {rel.tracks_count > 0 && (
            <>
              <span className="faint tiny">·</span>
              <span className="tag">
                {rel.tracks_count} {rel.tracks_count === 1 ? 'трек' : rel.tracks_count < 5 ? 'трека' : 'треков'}
              </span>
            </>
          )}
        </div>
        <h1 className="rel-title">{rel.title}</h1>
        <p className="rel-artist">
          <Link to={`/artist/${encodeURIComponent(rel.artist)}`} className="artist-link">
            {rel.artist}
          </Link>
        </p>
        <StreamLinks release={rel} artist={rel.artist} title={rel.title} />
      </div>
    </div>
  );
}

function SummaryBlock({ summary }) {
  const has = summary && summary.count > 0;
  return (
    <div className="summary">
      <div className="summary__score">
        <span className="eyebrow">Средний балл</span>
        <b>{has ? Number(summary.avg).toFixed(1) : '—'}</b>
        <span className="tiny muted">
          {has ? `из 50 · ${summary.count} оценок` : 'из 50 · оценок пока нет'}
        </span>
        {has && (
          <span className="badge" style={{ marginTop: 10 }}>
            мин {summary.min} · макс {summary.max} · разброс {summary.spread}
          </span>
        )}
      </div>

      {has ? (
        <CriteriaBars scores={summary.criteria} />
      ) : (
        <div className="empty" style={{ padding: '40px 20px' }}>
          <p className="empty__text">Критерии появятся с первой оценкой.</p>
        </div>
      )}
    </div>
  );
}

/* Пояснения к критериям: значение приходит объектом {flow: "текст", ...}.
   Показываем только заполненные и обязательно с названием критерия — иначе
   непонятно, к чему относится фраза. */
function CriterionNotes({ notes }) {
  if (!notes) return null;
  const filled = CRITERIA.filter((c) => {
    const v = notes[c.key];
    return typeof v === 'string' && v.trim();
  });
  if (!filled.length) return null;

  return (
    <ul className="crit-notes">
      {filled.map((c) => (
        <li key={c.key} className="crit-notes__item">
          <span className="crit-notes__label">{c.label}</span>
          <span className="crit-notes__text">{notes[c.key].trim()}</span>
        </li>
      ))}
    </ul>
  );
}

function MyRating({ mine, releaseId }) {
  if (!mine) {
    return (
      <div
        className="row row--wrap spread"
        style={{
          padding: 24,
          border: '1px solid var(--line-strong)',
          borderRadius: 'var(--r-xl)',
          background: 'rgba(0,0,0,0.38)',
          backdropFilter: 'blur(20px)',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, letterSpacing: '-0.02em' }}>
            Вы ещё не оценили этот релиз
          </div>
          <div className="small muted" style={{ marginTop: 4 }}>
            Можно оценить альбом целиком — или пройтись по трекам, и средняя станет вашей оценкой.
          </div>
        </div>
        <Button variant="primary" to={`/release/${releaseId}/rate`}>Оценить</Button>
      </div>
    );
  }

  return (
    <div className="summary" style={{ alignItems: 'start' }}>
      <div className="summary__score">
        <span className="eyebrow">Ваша оценка</span>
        <b>{mine.sum}</b>
        <span className="tiny muted">из 50</span>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {mine.mode === 'tracks' && (
            <span className="badge badge--accent">
              по трекам{mine.tracks_count ? ` · ${mine.tracks_count}` : ''}
            </span>
          )}
          <Button size="sm" to={`/release/${releaseId}/rate`}>Изменить</Button>
        </div>
        {mine.mode === 'tracks' && (
          <p className="tiny faint" style={{ marginTop: 8, maxWidth: 240 }}>
            Средняя по {mine.tracks_count} {mine.tracks_count === 1 ? 'треку' : 'трекам'}, которые вы оценили.
          </p>
        )}
      </div>
      <div className="stack" style={{ gap: 12 }}>
        <div className="rating-item__nums" style={{ fontSize: 12 }}>
          {CRITERIA.map((c, i) => (
            <span key={c.key}>
              {c.label} <b style={{ color: 'var(--text)' }}>{mine.scores[i]}</b>
            </span>
          ))}
        </div>
        <CriterionNotes notes={mine.notes} />
        {mine.comment && (
          <>
            <div className="divider" />
            <p className="small muted">{mine.comment}</p>
          </>
        )}
      </div>
    </div>
  );
}

/* Пояснения человека, который оценивал по трекам: показываем по каждому
   треку отдельно, с его названием — иначе непонятно, к чему относится фраза. */
function TrackNotes({ items }) {
  const [open, setOpen] = useState(false);
  const filled = (items ?? []).filter(
    (it) =>
      (typeof it.comment === 'string' && it.comment.trim()) ||
      Object.values(it.notes ?? {}).some((v) => typeof v === 'string' && v.trim())
  );
  if (!filled.length) return null;

  return (
    <div className="track-notes">
      <button
        type="button"
        className="linkish tiny"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? 'Скрыть пояснения по трекам' : `Пояснения по трекам (${filled.length})`}
      </button>
      {open && (
        <div className="stack" style={{ gap: 10, marginTop: 8 }}>
          {filled.map((it) => (
            <div key={it.track_id} className="track-notes__block">
              <div className="track-notes__track">
                <span className="mono tiny faint">{String(it.n ?? '').padStart(2, '0')}</span>
                <span>{it.name}</span>
              </div>
              <CriterionNotes notes={it.notes} />
              {it.comment?.trim() && <p className="small muted" style={{ margin: 0 }}>{it.comment.trim()}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RatingItem({ r }) {
  return (
    <div className="rating-item">
      <Avatar label={(r.nick || '—').slice(0, 2).toUpperCase()} src={r.avatar_url || undefined} />
      <div className="stack" style={{ gap: 8 }}>
        <div className="row row--wrap" style={{ gap: 8 }}>
          <Link to={`/u/${r.nick}`} className="mono" style={{ fontSize: 13, fontWeight: 500 }}>
            {r.nick}
          </Link>
          <span className="faint tiny">· {r.date}</span>
          {r.mode === 'tracks' && (
            <span className="badge badge--accent">
              по трекам{r.tracks_count ? ` · ${r.tracks_count}` : ''}
            </span>
          )}
        </div>
        <div className="rating-item__nums">
          {CRITERIA.map((c, i) => (
            <span key={c.key}>
              {c.label} <b style={{ color: 'var(--text-dim)' }}>{r.scores[i]}</b>
            </span>
          ))}
        </div>
        {r.mode === 'tracks' ? (
          <>
            <p className="tiny faint" style={{ margin: 0 }}>
              Каждый критерий — среднее по {r.tracks_count} {r.tracks_count === 1 ? 'треку' : 'трекам'}.
            </p>
            <TrackNotes items={r.track_notes} />
          </>
        ) : (
          <>
            <CriterionNotes notes={r.notes} />
            {r.comment && <p className="small muted">{r.comment}</p>}
          </>
        )}
      </div>
      <div className="rating-item__sum">{r.sum}</div>
    </div>
  );
}

function ReviewCard({ rv }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="review-card">
      <div className="row" style={{ gap: 10 }}>
        <Avatar label={(rv.nick || '—').slice(0, 2).toUpperCase()} size="avatar--sm" src={rv.avatar_url || undefined} />
        <Link to={`/u/${rv.nick}`} className="mono" style={{ fontSize: 13 }}>
          {rv.nick}
        </Link>
        <span className="faint tiny">· {rv.date}</span>
      </div>
      <h3 className="review-card__title">{rv.title}</h3>
      <div className={open ? 'small muted' : 'clamp-3'} style={{ overflow: 'hidden' }}>
        <Markdown text={rv.body} />
      </div>
      <div>
        <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
          {open ? 'Свернуть' : 'Читать целиком'}
        </Button>
      </div>
    </article>
  );
}

export default function Release() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ratingSort, setRatingSort] = useState('score');
  const player = usePlayer();

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    releaseDetail(id)
      .then((d) => {
        if (!d) setError('Релиз не найден или у вас нет доступа.');
        else setData(d);
      })
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(load, [load]);

  usePageTitle(
    data ? `${data.release.title} — ${data.release.artist}` : null,
    data
      ? `${data.release.title} (${data.release.year}) — оценки клуба: средний ${data.summary?.avg ?? '—'} из 50.`
      : null
  );

  if (loading) {
    return (
      <div className="stack" style={{ gap: 16 }}>
        <div className="sk" style={{ height: 260, borderRadius: 28 }} />
        <div className="sk" style={{ height: 200, borderRadius: 20 }} />
      </div>
    );
  }

  if (error) {
    return <ErrorBox title="Релиз не загрузился" text={error} onRetry={load} />;
  }

  const { release, tracks, summary, ratings, reviews, mine, track_ratings: trackRatings } = data;
  const hasRatings = summary?.count > 0;

  const sortedRatings = [...(ratings ?? [])].sort((a, b) =>
    ratingSort === 'score' ? b.sum - a.sum : new Date(b.created_at) - new Date(a.created_at)
  );

  return (
    <>
      <RelHeader rel={release} />

      <Section title="Сводка клуба">
        <SummaryBlock summary={summary} />
      </Section>

      {tracks?.length > 0 && (
        <Section title="Треклист">
          <details className="tracks" open>
            <summary>
              {tracks.length} {tracks.length === 1 ? 'трек' : tracks.length < 5 ? 'трека' : 'треков'}
            </summary>
            <div className="tracklist" style={{ marginTop: 10 }}>
              {tracks.map((t) => (
                <div className="track" key={t.n}>
                  <span className="track__num">{String(t.n).padStart(2, '0')}</span>
                  <PlayButton
                    track={t}
                    playing={player.playing}
                    failed={player.failed}
                    onToggle={player.toggle}
                  />
                  <span className="track__name">{t.name}</span>
                  <span className="track__dur">{t.dur}</span>
                </div>
              ))}
            </div>
          </details>
        </Section>
      )}

      <Section title="Моя оценка">
        <MyRating mine={mine} releaseId={release.id} />
      </Section>

      {mine?.mode === 'tracks' && trackRatings.length > 0 && (
        <Section
          title="Мои оценки по трекам"
          aside={<span className="tiny faint mono">{trackRatings.length} из {tracks.length}</span>}
        >
          <div>
            {trackRatings.map((tr) => {
              const track = tracks.find((t) => t.id === tr.track_id);
              return (
                <div className="rating-item" key={tr.track_id} style={{ gridTemplateColumns: '1fr auto' }}>
                  <div className="stack" style={{ gap: 8 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <span className="mono tiny faint">
                        {String(track?.n ?? '').padStart(2, '0')}
                      </span>
                      <span style={{ fontSize: 14 }}>{track?.name ?? 'Трек'}</span>
                    </div>
                    <div className="rating-item__nums">
                      {CRITERIA.map((c, i) => (
                        <span key={c.key}>
                          {c.label} <b style={{ color: 'var(--text-dim)' }}>{tr.scores[i]}</b>
                        </span>
                      ))}
                    </div>
                    <CriterionNotes notes={tr.notes} />
                    {tr.comment && <p className="small muted">{tr.comment}</p>}
                  </div>
                  <div className="rating-item__sum">{tr.sum}</div>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      <Section
        title="Оценки клуба"
        aside={
          <div className="row" style={{ gap: 12 }}>
            <span className="tiny faint mono">{ratings?.length ?? 0} оценок</span>
            {hasRatings && (
              <Segmented options={RATING_SORTS} value={ratingSort} onChange={setRatingSort} label="Сортировка оценок" />
            )}
          </div>
        }
      >
        {!hasRatings ? (
          <Empty
            icon="0"
            title="Оценок ещё нет"
            text="Вы можете стать первым — оценка сразу появится в сводке."
            action={<Button variant="primary" to={`/release/${release.id}/rate`}>Оценить первым</Button>}
          />
        ) : (
          <div>
            {sortedRatings.map((r) => (
              <RatingItem key={r.nick} r={r} />
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Рецензии"
        aside={<Button size="sm" to={`/release/${release.id}/review`}>Написать рецензию</Button>}
      >
        {!reviews?.length ? (
          <Empty icon="✎" title="Рецензий пока нет" text="Длинные тексты живут отдельно от оценок." />
        ) : (
          <div className="stack" style={{ gap: 14 }}>
            {reviews.map((rv) => (
              <ReviewCard key={rv.nick + rv.title} rv={rv} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
