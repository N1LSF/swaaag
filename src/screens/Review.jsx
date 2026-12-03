import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Field, Spinner } from '../components/ui.jsx';
import { releaseDetail, upsertReview, errorText } from '../lib/api.js';
import { useSession } from '../lib/useSession.js';

export default function Review() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSession();

  const [release, setRelease] = useState(null);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    releaseDetail(id)
      .then((d) => {
        if (!d) return;
        setRelease(d.release);
        if (d.my_review) {
          setTitle(d.my_review.title ?? '');
          setBody(d.my_review.body ?? '');
        }
      })
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
  }, [id]);

  async function publish() {
    setTouched(true);
    if (!user || !body.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await upsertReview(user.id, id, title.trim() || null, body.trim());
      navigate(`/release/${id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner />;

  return (
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="page-head">
        <div>
          <div className="tiny faint">
            Рецензия{release ? ` · ${release.title} — ${release.artist}` : ''}
          </div>
          <h1 className="page-title" style={{ marginTop: 4 }}>Написать рецензию</h1>
        </div>
        <Link to={`/release/${id}`} className="small muted" style={{ textDecoration: 'underline' }}>
          К релизу
        </Link>
      </div>

      <div className="stack" style={{ gap: 16 }}>
        <Field
          label="Заголовок"
          hint={`${title.length} / 120`}
          error={touched && !title.trim() ? 'Заголовок не может быть пустым.' : null}
        >
          <input
            className={`input ${touched && !title.trim() ? 'input--error' : ''}`}
            maxLength={120}
            placeholder="О чём текст, одной строкой"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={saving}
          />
        </Field>

        {preview ? (
          <article className="review-card" style={{ padding: 22 }}>
            <h2 style={{ fontSize: 20, fontWeight: 650, letterSpacing: '-0.02em' }}>
              {title || 'Без заголовка'}
            </h2>
            <div className="divider" style={{ margin: '6px 0' }} />
            <div className="stack" style={{ gap: 12 }}>
              {body.split('\n\n').map((p, i) => (
                <p key={i} className="small" style={{ color: 'var(--muted)', lineHeight: 1.65 }}>
                  {p.replace(/\*\*/g, '')}
                </p>
              ))}
            </div>
          </article>
        ) : (
          <Field
            hint={`${body.length} символов · поддерживается **жирный**, *курсив*, абзацы`}
            error={touched && !body.trim() ? 'Текст рецензии не может быть пустым.' : null}
          >
            <textarea
              className={`textarea ${touched && !body.trim() ? 'input--error' : ''}`}
              style={{ minHeight: 320 }}
              placeholder="Начните с того, что почувствовали при первом прослушивании."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={saving}
            />
          </Field>
        )}

        {error && <p className="field__error">{error}</p>}

        <div className="row spread row--wrap" style={{ gap: 10 }}>
          <Button variant="ghost" onClick={() => setPreview((v) => !v)}>
            {preview ? '← К редактированию' : 'Превью'}
          </Button>
          <div className="row" style={{ gap: 8 }}>
            <Button variant="ghost" to={`/release/${id}`} disabled={saving}>Отмена</Button>
            <Button
              variant="primary"
              loading={saving}
              onClick={publish}
              disabled={!body.trim() || saving}
            >
              {saving ? 'Сохраняем…' : 'Опубликовать'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
