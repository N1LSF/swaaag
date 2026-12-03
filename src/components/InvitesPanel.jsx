import { useEffect, useState } from 'react';
import { Button, Field, Spinner } from './ui.jsx';
import { supabase } from '../lib/supabase.js';
import { createInvite, errorText } from '../lib/api.js';

function fmtDate(iso) {
  if (!iso) return 'бессрочно';
  return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function InvitesPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [days, setDays] = useState('30');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(null);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase.rpc('my_invites');
    if (error) setError(errorText(error));
    else setRows(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await createInvite(note.trim() || null, days === 'never' ? null : Number(days));
      setNote('');
      await load();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function copy(code) {
    const link = `${window.location.origin}/join?code=${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(code);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Буфер может быть недоступен — показываем ссылку для ручного копирования.
      window.prompt('Скопируйте ссылку', link);
    }
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <form onSubmit={create} className="stack" style={{ gap: 14 }}>
        <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <Field label="Пометка" hint="Для кого — видно только вам">
            <input
              className="input"
              placeholder="для Паши"
              value={note}
              maxLength={60}
              onChange={(e) => setNote(e.target.value)}
              disabled={busy}
            />
          </Field>
          <Field label="Срок">
            <select className="select" value={days} onChange={(e) => setDays(e.target.value)} disabled={busy}>
              <option value="7">7 дней</option>
              <option value="30">30 дней</option>
              <option value="90">90 дней</option>
              <option value="never">Бессрочный</option>
            </select>
          </Field>
        </div>
        <div>
          <Button variant="primary" type="submit" loading={busy}>Создать инвайт</Button>
        </div>
      </form>

      {error && <p className="field__error">{error}</p>}

      {loading ? (
        <Spinner label="Загружаем инвайты…" />
      ) : rows.length === 0 ? (
        <p className="small muted">Инвайтов пока нет. Создайте первый — ссылку можно сразу отправить другу.</p>
      ) : (
        <div>
          {rows.map((inv) => (
            <div className="list-row" key={inv.code}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row" style={{ gap: 8 }}>
                  <span className="mono small" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {inv.code}
                  </span>
                  {inv.used_by_name ? (
                    <span className="badge badge--ok">использован · {inv.used_by_name}</span>
                  ) : (
                    <span className="badge">свободен</span>
                  )}
                </div>
                <div className="tiny faint">
                  {inv.note ? `${inv.note} · ` : ''}до {fmtDate(inv.expires_at)}
                </div>
              </div>
              <Button
                size="sm"
                variant={copied === inv.code ? 'primary' : 'outline'}
                onClick={() => copy(inv.code)}
                disabled={!!inv.used_by_name}
              >
                {copied === inv.code ? 'Скопировано' : 'Скопировать ссылку'}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
