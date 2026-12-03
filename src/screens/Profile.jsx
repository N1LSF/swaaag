import { useEffect, useState } from 'react';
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
  Spinner,
} from '../components/ui.jsx';
import { profile, signOut, errorText } from '../lib/api.js';
import { usePageTitle } from '../lib/usePageTitle.js';
import ProfileEditor from '../components/ProfileEditor.jsx';
import { useSession } from '../lib/SessionContext.jsx';

const TONE_KEYS = Object.keys(TONES);

function fallbackTones(id = '') {
  const idx = Math.abs([...id].reduce((a, c) => a + c.charCodeAt(0), 0)) % TONE_KEYS.length;
  return { tones: TONES[TONE_KEYS[idx]], light: 160 + (idx * 13) % 60 };
}

function criteriaForBars(criteria) {
  return Object.fromEntries(
    CRITERIA.map((c) => [
      c.key,
      { avg: criteria?.[c.key] != null ? Number(criteria[c.key]) : 0, min: 0, max: 10 },
    ])
  );
}

export default function Profile() {
  const { username } = useParams();
  const { user, profile: me, refresh } = useSession();
  const [editing, setEditing] = useState(false);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    profile(username)
      .then((d) => {
        if (!alive) return;
        if (!d) setError('Такого участника нет.');
        else setData(d);
      })
      .catch((e) => alive && setError(errorText(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [username]);

  usePageTitle(
    data ? `${data.name} (@${data.nick})` : null,
    data
      ? `Профиль ${data.name} в клубе SWAAAG: ${data.count} оценок, средний балл ${data.avg ?? '—'} из 50.`
      : null
  );

  const own = me?.username === username;

  if (loading) return <Spinner />;
  if (error) return <ErrorBox title="Профиль не загрузился" text={error} />;

  const hasRatings = data.count > 0;

  return (
    <>
      <div className="profile-head">
        <Avatar
          label={(data.nick || '—').slice(0, 2).toUpperCase()}
          size="avatar--xl"
          src={data.avatar_url || undefined}
        />
        <div className="profile-head__body">
          <h1 className="profile-name">{data.name}</h1>
          <div className="row row--wrap" style={{ gap: 8 }}>
            <span className="mono small muted">@{data.nick}</span>
            <span className="badge">{data.role}</span>
          </div>
          <div className="tiny faint">В клубе с {data.joined}</div>
        </div>
        {own && (
          <div className="row" style={{ gap: 8 }}>
            <Button size="sm" onClick={() => setEditing((v) => !v)}>
              {editing ? 'Свернуть' : 'Редактировать'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => signOut().then(() => (window.location.href = '/login'))}
            >
              Выйти
            </Button>
          </div>
        )}
      </div>

      {own && editing && me && (
        <Section title="Редактирование профиля">
          <ProfileEditor
            profile={me}
            onClose={() => setEditing(false)}
            onSaved={async () => {
              await refresh();
              setEditing(false);
            }}
          />
        </Section>
      )}

      <Section title="Статистика">
        <div className="stats">
          <div className="stat">
            <span className="stat__val">{data.count}</span>
            <span className="stat__label">оценок</span>
          </div>
          <div className="stat">
            <span className="stat__val">{data.avg != null ? Number(data.avg).toFixed(1) : '—'}</span>
            <span className="stat__label">средний балл из 50</span>
          </div>
          <div className="stat">
            <span className="stat__val">{data.reviews_count}</span>
            <span className="stat__label">рецензий</span>
          </div>
        </div>
      </Section>

      <Section title="Распределение по критериям">
        {hasRatings ? (
          <div style={{ maxWidth: 520 }}>
            <CriteriaBars scores={criteriaForBars(data.criteria)} showRange={false} />
          </div>
        ) : (
          <div className="w hatch" style={{ minHeight: 160 }}>
            полоски появятся с первой оценкой
          </div>
        )}
      </Section>

      <Section title="Оценки" aside={<span className="tiny faint">по дате</span>}>
        {data.ratings?.length ? (
          <div>
            {data.ratings.map((r) => {
              const fallback = fallbackTones(r.release_id);
              return (
                <div className="list-row" key={r.release_id}>
                  <div style={{ width: 56 }}>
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
                  </div>
                  <div>
                    <Link to={`/release/${r.release_id}`} style={{ fontSize: 14, fontWeight: 500 }}>
                      {r.title}
                    </Link>
                    <div className="tiny muted">{r.artist}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="mono" style={{ fontSize: 16, fontWeight: 600 }}>{r.sum}</div>
                    <div className="tiny faint">{r.date}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty
            title="Оценок пока нет"
            text={own ? 'Оцените первый релиз — статистика сразу оживёт.' : 'Этот участник ещё ничего не оценил.'}
            action={own ? <Button variant="primary" to="/">Смотреть ленту</Button> : null}
          />
        )}
      </Section>

      <Section title="Рецензии">
        {data.reviews?.length ? (
          <div className="stack" style={{ gap: 12 }}>
            {data.reviews.map((rv) => (
              <article className="review-card" key={rv.release_id + rv.title}>
                <div className="tiny faint" style={{ marginBottom: 6 }}>
                  <Link to={`/release/${rv.release_id}`} style={{ textDecoration: 'underline' }}>
                    {rv.release_title}
                  </Link>
                  {' · '}{rv.date}
                </div>
                <h3 className="review-card__title">{rv.title}</h3>
                <p className="clamp-3">{rv.body}</p>
              </article>
            ))}
          </div>
        ) : (
          <Empty title="Рецензий пока нет" text="Длинные тексты появятся здесь, когда будут." />
        )}
      </Section>
    </>
  );
}
