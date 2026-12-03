import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, ErrorBox, Section, Spinner } from '../components/ui.jsx';
import InvitesPanel from '../components/InvitesPanel.jsx';
import { useSession } from '../lib/SessionContext.jsx';
import { usePageTitle } from '../lib/usePageTitle.js';
import { members, errorText } from '../lib/api.js';

export default function Members() {
  usePageTitle('Участники', 'Кто в клубе, сколько оценок у каждого и средний балл.');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const { profile: me } = useSession();
  const isAdmin = me?.role === 'admin';

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      members(query.trim() || null)
        .then((data) => alive && setRows(data))
        .catch((e) => alive && setError(errorText(e)))
        .finally(() => alive && setLoading(false));
    }, query ? 300 : 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query]);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Участники</h1>
          <p className="page-sub">{rows.length} человек в клубе</p>
        </div>
        <input
          className="input"
          style={{ maxWidth: 260 }}
          placeholder="Поиск по нику"
          aria-label="Поиск по нику"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="row spread tiny faint" style={{ padding: '0 0 6px' }}>
        <span>участник</span>
        <span style={{ display: 'flex', gap: 28 }}>
          <span>оценок</span>
          <span>средний</span>
        </span>
      </div>

      {error && <ErrorBox title="Не удалось загрузить" text={error} onRetry={() => setQuery((q) => q)} />}

      {!error && loading && <Spinner />}

      {!error && !loading && rows.length === 0 && (
        <p className="small muted">Никого не нашлось.</p>
      )}

      {!error && !loading && (
        <div>
          {rows.map((m) => (
            <Link to={`/u/${m.nick}`} className="member-row" key={m.nick}>
              <Avatar label={(m.nick || '—').slice(0, 2).toUpperCase()} size="avatar--sm" src={m.avatar_url || undefined} />
              <div>
                <div className="row" style={{ gap: 8 }}>
                  <span className="mono small" style={{ fontWeight: 600 }}>@{m.nick}</span>
                  {m.role === 'админ' && <span className="badge">админ</span>}
                </div>
                <div className="tiny muted">{m.name} · с {m.joined}</div>
              </div>
              <span className="mono small">{m.count}</span>
              <span className="mono small" style={{ minWidth: 42, textAlign: 'right' }}>
                {m.avg != null ? Number(m.avg).toFixed(1) : '—'}
              </span>
            </Link>
          ))}
        </div>
      )}

      {isAdmin && (
        <Section title="Инвайты" aside={<span className="tiny faint">только для админа</span>}>
          <InvitesPanel />
        </Section>
      )}
    </>
  );
}
