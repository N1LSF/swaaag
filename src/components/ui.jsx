import { Link } from 'react-router-dom';
import { CRITERIA, TONES } from '../data.js';

const DEFAULT_TONES = TONES.lilac;

/* Обложка: четыре приглушённых тона по длинной диагонали + своё зерно.
   Пока настоящих картинок нет, это читается как расфокусированный кадр,
   а не как серая заглушка. */
export function Art({ tones = DEFAULT_TONES, light = 165, size = '', label, className = '' }) {
  const [t1, t2, t3, t4] = tones;
  return (
    <div
      className={`art-tile ${size} ${className}`}
      style={{
        '--t1': t1,
        '--t2': t2,
        '--t3': t3,
        '--t4': t4,
        backgroundImage: `linear-gradient(${light}deg, ${t1} 0%, ${t2} 34%, ${t3} 68%, ${t4} 100%)`,
      }}
      role="img"
      aria-label={label || 'Обложка релиза'}
    >
      {label && <span className="art-tile__label">{label}</span>}
    </div>
  );
}

export function Avatar({ label = '—', size = '', src, alt = '' }) {
  return (
    <div className={`avatar ${size}`}>
      {src ? <img src={src} alt={alt} /> : <span aria-hidden="true">{label}</span>}
    </div>
  );
}

export function Button({ children, variant, size, loading, block, to, className = '', ...rest }) {
  const cls = [
    'btn',
    variant && `btn--${variant}`,
    size && `btn--${size}`,
    block && 'btn--block',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button className={cls} disabled={loading || rest.disabled} {...rest}>
      {loading && <span className="btn__spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children, htmlFor }) {
  return (
    <div className="field">
      {label && (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}

export function StateBar({ label = 'Состояние', states, value, onChange }) {
  if (!states?.length) return null;
  return (
    <div className="statebar" role="group" aria-label="Переключение состояния экрана">
      <span className="statebar__label">{label}</span>
      {states.map((s) => (
        <button
          key={s.key}
          type="button"
          className={`statebar__btn ${value === s.key ? 'statebar__btn--active' : ''}`}
          onClick={() => onChange(s.key)}
          aria-pressed={value === s.key}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ title, text, action, icon = '∅' }) {
  return (
    <div className="empty">
      <div className="empty__icon" aria-hidden="true">
        {icon}
      </div>
      <p className="empty__title">{title}</p>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  );
}

export function ErrorBox({ title = 'Не удалось загрузить', text, onRetry, retryLabel = 'Повторить' }) {
  return (
    <div className="errorbox" role="alert">
      <div className="errorbox__icon" aria-hidden="true">
        !
      </div>
      <p className="errorbox__title">{title}</p>
      {text && <p className="errorbox__text">{text}</p>}
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export function Section({ title, aside, children, className = '' }) {
  return (
    <section className={`section ${className}`}>
      {(title || aside) && (
        <div className="section__head">
          {title && <h2 className="section__title">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          className={`seg__item ${value === o.key ? 'seg__item--active' : ''}`}
          onClick={() => onChange(o.key)}
          aria-pressed={value === o.key}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Spinner({ label = 'Загружаем…' }) {
  return (
    <div className="empty" role="status" aria-live="polite">
      <span className="btn__spinner" aria-hidden="true" style={{ width: 22, height: 22 }} />
      <p className="empty__text">{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rcard" aria-hidden="true">
      <div className="sk" style={{ aspectRatio: '1 / 1', borderRadius: 0 }} />
      <div className="rcard__body">
        <div className="sk" style={{ height: 10, width: 70 }} />
        <div className="sk" style={{ height: 18, width: '78%' }} />
        <div className="sk" style={{ height: 12, width: '48%' }} />
        <div className="sk" style={{ height: 34, marginTop: 8 }} />
      </div>
    </div>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="list-row">
          <div className="sk" style={{ width: 52, height: 52 }} />
          <div className="stack" style={{ gap: 8 }}>
            <div className="sk" style={{ height: 13, width: `${55 + ((i * 17) % 35)}%` }} />
            <div className="sk" style={{ height: 11, width: '36%' }} />
          </div>
          <div className="sk" style={{ width: 40, height: 20 }} />
        </div>
      ))}
    </div>
  );
}

export function CriteriaBars({ scores, showRange = true }) {
  return (
    <div>
      {CRITERIA.map((c) => {
        const v = scores[c.key];
        return (
          <div className="crit" key={c.key}>
            <div className="crit__top">
              <span className="crit__name">{c.label}</span>
              <span className="crit__val">
                {v.avg.toFixed(1)}
                <span className="faint"> / 10</span>
              </span>
            </div>
            <div className="bar">
              <div className="bar__fill" style={{ width: `${v.avg * 10}%` }} />
            </div>
            {showRange && (
              <span className="crit__range">
                {v.min}–{v.max} · разброс
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
