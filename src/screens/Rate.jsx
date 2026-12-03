import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CRITERIA } from '../data.js';
import { Button, ErrorBox, Field, Segmented, Spinner } from '../components/ui.jsx';
import { releaseDetail, errorText } from '../lib/api.js';
import { supabase } from '../lib/supabase.js';
import { useSession } from '../lib/SessionContext.jsx';

const EMPTY = { flow: 0, beat: 0, text: 0, delivery: 0, charisma: 0 };

const MODES = [
  { key: 'album', label: 'Весь альбом' },
  { key: 'tracks', label: 'По трекам' },
];

const sum = (s) => CRITERIA.reduce((a, c) => a + (Number(s[c.key]) || 0), 0);
const filledAll = (s) => CRITERIA.every((c) => Number(s[c.key]) > 0);

/* Один вызов RPC на оценку: сервер сам решает, вставить или обновить.
   p_track_id = null — оценка релиза целиком. */
async function saveOne({ releaseId, trackId, scores, comment, notes }) {
  const { error } = await supabase.rpc('save_rating', {
    p_release_id: releaseId,
    p_track_id: trackId,
    p_flow: scores.flow,
    p_beat: scores.beat,
    p_text: scores.text,
    p_delivery: scores.delivery,
    p_charisma: scores.charisma,
    p_summary: comment,
    p_notes: notes ?? {},
  });
  if (error) throw error;
}

function CriteriaSlider({ criterion, value, onChange, disabled, invalid }) {
  return (
    <div className="crit-input">
      <div className="crit-input__head">
        <div>
          <div className="crit-input__name">{criterion.label}</div>
          <div className="crit-input__hint">{criterion.hint}</div>
        </div>
        <div className="crit-input__num">
          {value || '—'}
          <span className="faint" style={{ fontSize: 12 }}> /10</span>
        </div>
      </div>

      <input
        type="range"
        min="1"
        max="10"
        step="1"
        value={value || 1}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={criterion.label}
        disabled={disabled}
        className={invalid ? 'input--error' : ''}
        style={{ '--fill': `${((value || 1) - 1) / 9 * 100}%` }}
      />
    </div>
  );
}

function NoteField({ criterion, value, onChange, disabled, open, onOpen }) {
  if (!open) {
    return (
      <div style={{ marginTop: -4, marginBottom: 14 }}>
        <Button size="sm" variant="ghost" type="button" onClick={onOpen}>
          + пояснить оценку за «{criterion.label}»
        </Button>
      </div>
    );
  }

  return (
    <Field hint={`Пояснение к «${criterion.label}» — необязательно`}>
      <textarea
        className="textarea"
        style={{ minHeight: 64 }}
        placeholder={`Почему именно столько за «${criterion.label.toLowerCase()}»`}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </Field>
  );
}

/* Оценка одного трека: свёрнута до строки, раскрывается по клику. */
function TrackRow({ track, draft, onToggle, onChange, onScore, onComment, disabled, savedSum }) {
  const total = sum(draft.scores);
  const started = CRITERIA.some((c) => Number(draft.scores[c.key]) > 0);

  return (
    <div className={`track-rate ${draft.open ? 'track-rate--open' : ''}`}>
      <button
        type="button"
        className="track-rate__head"
        onClick={onToggle}
        aria-expanded={draft.open}
      >
        <span className="track-rate__num">{String(track.n).padStart(2, '0')}</span>
        <span className="track-rate__name">{track.name}</span>
        <span className="track-rate__meta">
          {savedSum != null && !started && (
            <span className="badge badge--accent mono">сохранено {savedSum}</span>
          )}
          {started && (
            <span className={`badge ${total > 0 ? 'badge--accent' : ''} mono`}>{total}</span>
          )}
          <span className="track-rate__chevron" aria-hidden="true">
            {draft.open ? '−' : '+'}
          </span>
        </span>
      </button>

      {draft.open && (
        <div className="track-rate__body">
          {CRITERIA.map((c) => (
            <div key={c.key}>
              <CriteriaSlider
                criterion={c}
                value={draft.scores[c.key]}
                onChange={(v) => onScore(c.key, v)}
                disabled={disabled}
              />
              <NoteField
                criterion={c}
                value={draft.notes[c.key]}
                onChange={(v) => onChange({ notes: { ...draft.notes, [c.key]: v } })}
                disabled={disabled}
                open={!!draft.notesOpen[c.key] || !!draft.notes[c.key]}
                onOpen={() => onChange({ notesOpen: { ...draft.notesOpen, [c.key]: true } })}
              />
            </div>
          ))}

          <Field label="Комментарий к треку" hint="Необязательно">
            <textarea
              className="textarea"
              style={{ minHeight: 60 }}
              placeholder="Чем этот трек отличается от остальных"
              value={draft.comment}
              onChange={(e) => onComment(e.target.value)}
              disabled={disabled}
            />
          </Field>

          <div className="row spread" style={{ marginTop: 4 }}>
            <span className="tiny faint">
              {filledAll(draft.scores)
                ? 'Готово к сохранению'
                : `Заполнено ${CRITERIA.filter((c) => draft.scores[c.key] > 0).length} из 5`}
            </span>
            <span className="mono small">{total} / 50</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Rate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSession();

  const [release, setRelease] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [mine, setMine] = useState(null);
  const [loading, setLoading] = useState(true);

  const [mode, setMode] = useState('album');

  // Оценка альбома целиком.
  const [scores, setScores] = useState(EMPTY);
  const [comment, setComment] = useState('');
  const [notes, setNotes] = useState({});
  const [notesOpen, setNotesOpen] = useState({});

  // Оценки по трекам: { [trackId]: { open, scores, notes, notesOpen, comment } }
  const [drafts, setDrafts] = useState({});
  const [savedTrackSums, setSavedTrackSums] = useState({});

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    let alive = true;
    releaseDetail(id)
      .then((d) => {
        if (!alive || !d) return;
        setRelease(d.release);
        setTracks(d.tracks ?? []);
        setMine(d.mine);

        // Заполняем черновик альбома только из настоящей оценки альбома:
        // у трековой оценки mine.scores — уже усреднённые значения, и
        // подставлять их в слайдеры значило бы выдать чужое за своё.
        if (d.mine?.mode === 'album') {
          const [flow, beat, text, delivery, charisma] = d.mine.scores;
          setScores({ flow, beat, text, delivery, charisma });
          setComment(d.mine.comment ?? '');
          setNotes(d.mine.notes ?? {});
        }
        if (d.mine?.mode === 'tracks') setMode('tracks');

        // Уже сохранённые оценки треков: подставляем в черновики и суммы.
        const saved = {};
        const sums = {};
        for (const tr of d.track_ratings ?? []) {
          const [flow, beat, text, delivery, charisma] = tr.scores;
          saved[tr.track_id] = {
            open: false,
            scores: { flow, beat, text, delivery, charisma },
            notes: tr.notes ?? {},
            notesOpen: {},
            comment: tr.comment ?? '',
          };
          sums[tr.track_id] = tr.sum;
        }
        setDrafts(saved);
        setSavedTrackSums(sums);
      })
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  const total = useMemo(() => sum(scores), [scores]);

  const filledTrackDrafts = useMemo(
    () =>
      Object.entries(drafts)
        .filter(([, d]) => filledAll(d.scores))
        .map(([trackId, d]) => ({ trackId, ...d })),
    [drafts]
  );

  /* Средняя по трекам считается так же, как на сервере (вьюха
     user_release_scores): сначала среднее по каждому критерию, потом сумма.
     Иначе число на экране расходилось бы с тем, что попадёт в сводку. */
  const tracksAverage = useMemo(() => {
    if (!filledTrackDrafts.length) return 0;
    return CRITERIA.reduce((total, c) => {
      const avg =
        filledTrackDrafts.reduce((a, d) => a + (Number(d.scores[c.key]) || 0), 0) /
        filledTrackDrafts.length;
      return total + Math.round(avg);
    }, 0);
  }, [filledTrackDrafts]);

  const albumReady = filledAll(scores) && comment.trim().length > 0;
  const canSave =
    !saving && (mode === 'album' ? albumReady : filledTrackDrafts.length > 0);

  function draftFor(trackId) {
    return (
      drafts[trackId] ?? {
        open: false,
        scores: { ...EMPTY },
        notes: {},
        notesOpen: {},
        comment: '',
      }
    );
  }

  function updateDraft(trackId, patch) {
    setDrafts((d) => ({ ...d, [trackId]: { ...draftFor(trackId), ...patch } }));
  }

  /* У человека одна итоговая оценка релиза: либо альбом целиком, либо
     среднее по трекам. Поэтому сохранение в одном режиме убирает оценки
     другого — иначе старая оценка альбома перекрывала бы свежую по трекам. */
  async function clearOtherMode(keepMode) {
    let q = supabase.from('ratings').delete().eq('release_id', id).eq('user_id', user.id);
    q = keepMode === 'album' ? q.not('track_id', 'is', null) : q.is('track_id', null);
    const { error } = await q;
    if (error) throw error;
  }

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    if (!canSave || !user) return;

    // Не стираем чужой труд молча: спрашиваем, только если он есть.
    const willDrop =
      mode === 'album'
        ? Object.keys(savedTrackSums).length > 0
        : mine?.mode === 'album';
    if (willDrop) {
      const question =
        mode === 'album'
          ? 'Оценка альбома целиком заменит ваши оценки по трекам. Продолжить?'
          : 'Средняя по трекам заменит вашу оценку альбома целиком. Продолжить?';
      if (!window.confirm(question)) return;
    }

    setSaving(true);
    setError(null);
    try {
      await clearOtherMode(mode);

      if (mode === 'album') {
        const cleaned = Object.fromEntries(
          Object.entries(notes).filter(([, v]) => v && v.trim())
        );
        await saveOne({
          releaseId: id,
          trackId: null,
          scores,
          comment: comment.trim(),
          notes: cleaned,
        });
      } else {
        for (const d of filledTrackDrafts) {
          const cleaned = Object.fromEntries(
            Object.entries(d.notes).filter(([, v]) => v && v.trim())
          );
          await saveOne({
            releaseId: id,
            trackId: d.trackId,
            scores: d.scores,
            comment: d.comment.trim(),
            notes: cleaned,
          });
        }
      }
      navigate(`/release/${id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  /* Удаляем только то, что показано в текущем режиме: оценку альбома или
     набор трековых. Чужой режим не трогаем — иначе «Удалить» в треках
     стирало бы и оценку альбома. */
  async function remove() {
    if (!user) return;
    setSaving(true);
    try {
      let q = supabase.from('ratings').delete().eq('release_id', id).eq('user_id', user.id);
      q = mode === 'album' ? q.is('track_id', null) : q.not('track_id', 'is', null);
      const { error } = await q;
      if (error) throw error;
      navigate(`/release/${id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner />;
  if (!release) return <ErrorBox title="Релиз не найден" text={error ?? ''} />;

  const hasAny = mode === 'album' ? !!mine?.comment || mine?.mode === 'album' : Object.keys(savedTrackSums).length > 0;

  return (
    <form className="page--narrow" style={{ maxWidth: 760, margin: '0 auto' }} onSubmit={submit}>
      <div className="page-head" style={{ paddingBottom: 18 }}>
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

      <div className="mode-switch">
        <Segmented options={MODES} value={mode} onChange={setMode} label="Как оцениваем" />
        <p className="mode-switch__hint">
          {mode === 'album'
            ? 'Одна оценка на весь релиз. Быстрее всего.'
            : 'Оценка по каждому треку. Средняя по трекам станет вашей оценкой альбома.'}
        </p>
      </div>

      {error && (
        <div style={{ marginBottom: 20 }}>
          <ErrorBox title="Не удалось сохранить" text={error} onRetry={() => setError(null)} retryLabel="Понятно" />
        </div>
      )}

      {mode === 'album' && (
        <>
          <div>
            {CRITERIA.map((c) => (
              <div key={c.key}>
                <CriteriaSlider
                  criterion={c}
                  value={scores[c.key]}
                  onChange={(v) => setScores((s) => ({ ...s, [c.key]: v }))}
                  disabled={saving}
                  invalid={touched && !scores[c.key]}
                />
                <NoteField
                  criterion={c}
                  value={notes[c.key]}
                  onChange={(v) => setNotes((n) => ({ ...n, [c.key]: v }))}
                  disabled={saving}
                  open={!!notesOpen[c.key] || !!notes[c.key]}
                  onOpen={() => setNotesOpen((o) => ({ ...o, [c.key]: true }))}
                />
              </div>
            ))}
          </div>

          <div className="crit-input" style={{ borderTop: '1px solid var(--line)', paddingTop: 22 }}>
            <Field
              label="Общий комментарий"
              hint={`${comment.length} / 600 символов · обязателен`}
              error={touched && !comment.trim() ? 'Комментарий обязателен — без него оценка не сохранится.' : null}
            >
              <textarea
                className={`textarea ${touched && !comment.trim() ? 'input--error' : ''}`}
                style={{ minHeight: 120 }}
                maxLength={600}
                placeholder="Что зацепило, что нет. Коротко — тут не место для рецензии."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                disabled={saving}
              />
            </Field>
          </div>

          {!filledAll(scores) && (
            <p className="field__error" style={{ marginTop: 14 }}>
              Оцените все пять критериев — сейчас заполнено{' '}
              {CRITERIA.filter((c) => scores[c.key] > 0).length} из 5.
            </p>
          )}
        </>
      )}

      {mode === 'tracks' && (
        <>
          {tracks.length === 0 ? (
            <p className="small muted">У этого релиза нет треклиста — оцените его целиком.</p>
          ) : (
            <div className="track-rate-list">
              {tracks.map((t) => (
                <TrackRow
                  key={t.id}
                  track={t}
                  draft={{ ...draftFor(t.id), open: draftFor(t.id).open }}
                  savedSum={savedTrackSums[t.id]}
                  onToggle={() => updateDraft(t.id, { open: !draftFor(t.id).open })}
                  onChange={(patch) => updateDraft(t.id, patch)}
                  onScore={(key, v) =>
                    updateDraft(t.id, {
                      scores: { ...draftFor(t.id).scores, [key]: v },
                    })
                  }
                  onComment={(v) => updateDraft(t.id, { comment: v })}
                  disabled={saving}
                />
              ))}
            </div>
          )}

          <p className="tiny faint" style={{ marginTop: 12 }}>
            Оценивать все треки не обязательно — сохранятся только те, где заполнены
            все пять критериев.
          </p>
        </>
      )}

      <div className="counter-bar" style={{ marginTop: 22 }}>
        <div>
          <div className="tiny faint" style={{ marginBottom: 2 }}>
            {mode === 'album' ? 'Ваша сумма' : `Средняя по ${filledTrackDrafts.length} трекам`}
          </div>
          <div className="counter-bar__total">
            {mode === 'album' ? total : tracksAverage}
            <span> из 50</span>
          </div>
        </div>
        <div className="row row--wrap" style={{ gap: 8 }}>
          {hasAny && (
            <Button variant="danger" type="button" disabled={saving} onClick={remove}>
              Удалить
            </Button>
          )}
          <Button variant="ghost" to={`/release/${id}`} disabled={saving}>Отмена</Button>
          <Button variant="primary" type="submit" loading={saving} disabled={!canSave}>
            {saving
              ? 'Сохраняем…'
              : mode === 'tracks'
                ? `Сохранить ${filledTrackDrafts.length || ''}`.trim()
                : 'Сохранить'}
          </Button>
        </div>
      </div>
    </form>
  );
}
