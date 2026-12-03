import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CRITERIA } from '../data.js';
import { Button, ErrorBox, Field, Spinner } from '../components/ui.jsx';
import { releaseDetail, upsertRating, deleteRating, errorText } from '../lib/api.js';
import { useSession } from '../lib/SessionContext.jsx';

const EMPTY = { flow: 0, beat: 0, text: 0, delivery: 0, charisma: 0 };

export default function Rate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSession();

  const [release, setRelease] = useState(null);
  const [mine, setMine] = useState(null);
  const [loading, setLoading] = useState(true);

  const [scores, setScores] = useState(EMPTY);
  const [comment, setComment] = useState('');
  const [notes, setNotes] = useState({});
  const [notesOpen, setNotesOpen] = useState({});

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    let alive = true;
    releaseDetail(id)
      .then((d) => {
        if (!alive || !d) return;
        setRelease(d.release);
        setMine(d.mine);
        if (d.mine) {
          const [flow, beat, text, delivery, charisma] = d.mine.scores;
          setScores({ flow, beat, text, delivery, charisma });
          setComment(d.mine.comment ?? '');
          setNotes(d.mine.notes ?? {});
        }
      })
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  const total = useMemo(
    () => CRITERIA.reduce((a, c) => a + (Number(scores[c.key]) || 0), 0),
    [scores]
  );

  const filled = CRITERIA.every((c) => scores[c.key] > 0);
  const commentOk = comment.trim().length > 0;
  const canSave = filled && commentOk && !saving;

  function setScore(key, v) {
    setScores((s) => ({ ...s, [key]: Number(v) }));
  }

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    if (!canSave || !user) return;

    setSaving(true);
    setError(null);
    try {
      const cleaned = Object.fromEntries(
        Object.entries(notes).filter(([, v]) => v && v.trim())
      );
      await upsertRating(user.id, id, scores, comment.trim(), cleaned);
      navigate(`/release/${id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!user) return;
    setSaving(true);
    try {
      await deleteRating(user.id, id);
      navigate(`/release/${id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner />;
  if (!release) return <ErrorBox title="Релиз не найден" text={error ?? ''} />;

  return (
    <form className="page--narrow" style={{ maxWidth: 760, margin: '0 auto' }} onSubmit={submit}>
      <div className="page-head" style={{ paddingBottom: 22 }}>
        <div className="row" style={{ gap: 14 }}>
          <div style={{ width: 58, flex: 'none' }}>
            {release.cover_url ? (
              <img
                src={release.cover_url}
                alt=""
                style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 'var(--r-sm)' }}
              />
            ) : null}
          </div>
          <div>
            <div className="tiny faint">{mine ? 'Изменить оценку' : 'Оценка релиза'}</div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 200, letterSpacing: '-0.03em' }}>
              {release.title}
            </h1>
            <div className="small muted">{release.artist} · {release.year}</div>
          </div>
        </div>
        <Link to={`/release/${id}`} className="small muted" style={{ textDecoration: 'underline' }}>
          К релизу
        </Link>
      </div>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBox title="Не удалось сохранить" text={error} onRetry={() => setError(null)} retryLabel="Понятно" />
        </div>
      )}

      <div>
        {CRITERIA.map((c) => (
          <div className="crit-input" key={c.key}>
            <div className="crit-input__head">
              <div>
                <div className="crit-input__name">{c.label}</div>
                <div className="crit-input__hint">{c.hint}</div>
              </div>
              <div className="crit-input__num">
                {scores[c.key] || '—'}
                <span className="faint" style={{ fontSize: 12 }}> /10</span>
              </div>
            </div>

            <input
              type="range"
              min="1"
              max="10"
              step="1"
              value={scores[c.key] || 1}
              onChange={(e) => setScore(c.key, e.target.value)}
              aria-label={c.label}
              disabled={saving}
              className={touched && !scores[c.key] ? 'input--error' : ''}
              style={{ '--fill': `${((scores[c.key] || 1) - 1) / 9 * 100}%` }}
            />

            {notesOpen[c.key] ? (
              <Field>
                <textarea
                  className="textarea"
                  style={{ minHeight: 68 }}
                  placeholder="Пояснение к критерию — необязательно"
                  value={notes[c.key] ?? ''}
                  onChange={(e) => setNotes((n) => ({ ...n, [c.key]: e.target.value }))}
                  disabled={saving}
                />
              </Field>
            ) : (
              <div>
                <Button
                  size="sm"
                  variant="ghost"
                  type="button"
                  onClick={() => setNotesOpen((o) => ({ ...o, [c.key]: true }))}
                >
                  + добавить пояснение
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="crit-input" style={{ borderTop: '1px solid var(--line)', paddingTop: 22 }}>
        <Field
          label="Общий комментарий"
          hint={`${comment.length} / 600 символов · обязателен`}
          error={touched && !commentOk ? 'Комментарий обязателен — без него оценка не сохранится.' : null}
        >
          <textarea
            className={`textarea ${touched && !commentOk ? 'input--error' : ''}`}
            style={{ minHeight: 120 }}
            maxLength={600}
            placeholder="Что зацепило, что нет. Коротко — тут не место для рецензии."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={saving}
          />
        </Field>
      </div>

      {!filled && (
        <p className="field__error" style={{ marginTop: 14 }}>
          Оцените все пять критериев — сейчас заполнено {CRITERIA.filter((c) => scores[c.key] > 0).length} из 5.
        </p>
      )}

      <div className="counter-bar" style={{ marginTop: 22 }}>
        <div>
          <div className="tiny faint" style={{ marginBottom: 2 }}>Ваша сумма</div>
          <div className="counter-bar__total">
            {total}
            <span> из 50</span>
          </div>
        </div>
        <div className="row row--wrap" style={{ gap: 8 }}>
          {mine && (
            <Button variant="danger" type="button" disabled={saving} onClick={remove}>
              Удалить
            </Button>
          )}
          <Button variant="ghost" to={`/release/${id}`} disabled={saving}>Отмена</Button>
          <Button variant="primary" type="submit" loading={saving} disabled={!canSave}>
            {saving ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </div>
      </div>
    </form>
  );
}
