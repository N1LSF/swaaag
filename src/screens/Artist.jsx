import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TONES } from '../data.js';
import { Art, Empty, ErrorBox, Section, Spinner } from '../components/ui.jsx';
import { artistDetail, artistsList, errorText } from '../lib/api.js';
import { usePageTitle } from '../lib/usePageTitle.js';

const TONE_KEYS = Object.keys(TONES);

function fallbackTones(id = '') {
  const idx = Math.abs([...id].reduce((a, c) => a + c.charCodeAt(0), 0)) % TONE_KEYS.length;
  return { tones: TONES[TONE_KEYS[idx]], light: 160 + (idx * 13) % 60 };
}

function ReleaseRow({ r }) {
  const fallback = fallbackTones(r.id);
  return (
    <Link to={`/release/${r.id}`} className="list-row">
      <div style={{ width: 64, flex: 'none' }}>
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
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 500 }}>{r.title}</div>
        <div className="tiny muted">
          {r.type} · {r.year}
          {r.tracks_count ? ` · ${r.tracks_count} треков` : ''}
        </div>
      </div>
      <div style={{ textAlign: 'right', flex: 'none' }}>
        {r.avg != null ? (
          <>
            <div className="mono" style={{ fontSize: 17, fontWeight: 600 }}>
              {Number(r.avg).toFixed(1)}
            </div>
            <div className="tiny faint">
              {r.count} {r.count === 1 ? 'оценка' : 'оценок'}
            </div>
          </>
        ) : (
          <span className="badge">без оценок</span>
        )}
      </div>
    </Link>
  );
}

export default function Artist() {
  const { name } = useParams();
  const [data, setData] = useState(null);
  const [others, setOthers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);

    Promise.all([artistDetail(name), artistsList()])
      .then(([detail, list]) => {
        if (!alive) return;
        if (!detail) setError('Такого исполнителя нет в базе клуба.');
        else setData(detail);
        setOthers((list ?? []).filter((a) => a.artist.toLowerCase() !== name.toLowerCase()).slice(0, 8));
      })
      .catch((e) => alive && setError(errorText(e)))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [name]);

  usePageTitle(
    data ? data.artist : null,
    data
      ? `${data.artist} в клубе SWAAAG: ${data.release_count} релизов, средний балл ${data.avg_total ?? '—'} из 50.`
      : null
  );

  if (loading) return <Spinner />;
  if (error) return <ErrorBox title="Исполнитель не загрузился" text={error} />;

  const years =
    data.first_release && data.last_release
      ? data.first_release.slice(0, 4) === data.last_release.slice(0, 4)
        ? data.first_release.slice(0, 4)
        : `${data.first_release.slice(0, 4)}–${data.last_release.slice(0, 4)}`
      : null;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Исполнитель</span>
          <h1 className="page-title" style={{ marginTop: 10 }}>{data.artist}</h1>
          <p className="page-sub">
            {data.release_count} {data.release_count === 1 ? 'релиз' : data.release_count < 5 ? 'релиза' : 'релизов'}
            {years ? ` · ${years}` : ''}
            {data.avg_total ? ` · средний балл ${Number(data.avg_total).toFixed(1)} из 50` : ''}
          </p>
        </div>
      </div>

      <Section title="Релизы в клубе">
        {data.releases?.length ? (
          <div>
            {data.releases.map((r) => (
              <ReleaseRow key={r.id} r={r} />
            ))}
          </div>
        ) : (
          <Empty title="Релизов пока нет" text="Добавьте первый релиз этого исполнителя." />
        )}
      </Section>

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
