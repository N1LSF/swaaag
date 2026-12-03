import { CRITERIA, TONES } from '../data.js';
import { Art, Avatar, Button, Segmented, StateBar } from '../components/ui.jsx';

const COLORS = [
  { name: '--bg', val: '#000000', note: 'низ палитры, фон' },
  { name: '--plum', val: '#555584', note: 'тень шейдера' },
  { name: '--lavender', val: '#8080BC', note: 'середина, акцент' },
  { name: '--white', val: '#FFFFFF', note: 'верх, баллы и кнопки' },
  { name: '--text', val: '#F3F2F8', note: 'основной текст' },
  { name: '--text-dim', val: 'rgba(243,242,248,.62)', note: 'вторичный текст' },
  { name: '--line', val: 'rgba(128,128,188,.18)', note: 'границы' },
];

const TYPE = [
  { label: 'Jambilee — вордмарк, только латиница', css: 'wordmark', size: 56, weight: 400, text: 'SWAAAG' },
  { label: 'KoniBlack — заголовки, кириллица', css: 'heading', size: 44, weight: 400, text: 'Что слушал клуб.' },
  { label: 'Display 72 / 200 — цифры', css: 'display', size: 72, weight: 200 },
  { label: 'H1 44 / 200', css: 'display', size: 44, weight: 200 },
  { label: 'H2 20 / 400', css: 'display', size: 20, weight: 400 },
  { label: 'Body 15 / 400', css: 'body', size: 15, weight: 400 },
  { label: 'Mono 11 / 500', css: 'mono', size: 11, weight: 500 },
];

const RADII = [
  { name: '--r-sm', v: 8 },
  { name: '--r', v: 14 },
  { name: '--r-lg', v: 20 },
  { name: '--r-xl', v: 28 },
  { name: '--r-pill', v: 999 },
];

export default function DesignSystem() {
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Дизайн-система · v0.2</span>
          <h1 className="page-title" style={{ marginTop: 10 }}>
            Перламутр и стекло.
          </h1>
          <p className="page-sub">
            Палитра взята из flow-шейдера, типографика — тонкий Manrope с широкими
            трекингами, поверхности — полупрозрачное стекло с зерном. Обложки
            собираются из четырёх приглушённых тонов одной семьи.
          </p>
        </div>
      </div>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Цвет</h2>
          <span className="tiny faint mono">4 базовых · 3 служебных</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 14 }}>
          {COLORS.map((c) => (
            <div key={c.name} className="stat" style={{ gap: 10 }}>
              <div
                style={{
                  height: 64,
                  borderRadius: 10,
                  background: c.val,
                  border: '1px solid var(--line-strong)',
                }}
              />
              <div>
                <div className="mono small">{c.name}</div>
                <div className="tiny faint">{c.val}</div>
                <div className="tiny faint">{c.note}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Логотип</h2>
          <span className="tiny faint mono">/brand/swag-logo-crop.svg · 836×801</span>
        </div>
        <div className="row row--wrap" style={{ gap: 28, alignItems: 'flex-end' }}>
          <div className="row" style={{ gap: 18 }}>
            <img src="/brand/swag-logo-crop.svg" alt="" style={{ width: 96, height: 'auto' }} />
            <span style={{ fontFamily: 'var(--font-wordmark)', fontSize: 64, lineHeight: 0.8, paddingTop: 6 }}>
              SWAAAG
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20 }}>
            {[24, 34, 56].map((s) => (
              <div key={s} style={{ display: 'grid', gap: 6, justifyItems: 'center' }}>
                <img src="/brand/swag-logo-crop.svg" alt="" style={{ width: s, height: 'auto' }} />
                <span className="tiny faint mono">{s}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="tiny faint" style={{ maxWidth: '62ch' }}>
          Знак — «пластинка + конверт + вспышка», палитра совпадает с шейдером.
          Вордмарк — Jambilee (только латиница). Заголовки — KoniBlack, у него
          есть кириллица. Основной текст и цифры — тонкий Manrope.
        </p>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Типографика</h2>
          <span className="tiny faint mono">Manrope + IBM Plex Mono + Jambilee + KoniBlack</span>
        </div>
        <div className="stack" style={{ gap: 18 }}>
          {TYPE.map((t) => (
            <div key={t.label} className="row spread" style={{ alignItems: 'baseline', gap: 20 }}>
              <span
                style={{
                  fontFamily:
                    t.css === 'mono'
                      ? 'var(--font-mono)'
                      : t.css === 'wordmark'
                        ? 'var(--font-wordmark)'
                        : t.css === 'heading'
                          ? 'var(--font-heading)'
                          : 'var(--font-display)',
                  fontSize: Math.min(t.size, 44),
                  fontWeight: t.weight,
                  letterSpacing:
                    t.css === 'mono' ? '0.14em' : t.css === 'body' ? '0' : '-0.01em',
                  textTransform: t.css === 'mono' ? 'uppercase' : 'none',
                  lineHeight: t.css === 'wordmark' ? 0.85 : 1.1,
                }}
              >
                {t.text ?? (t.css === 'mono' ? 'Средний балл клуба' : 'Что слушал клуб.')}
              </span>
              <span className="tiny faint mono" style={{ whiteSpace: 'nowrap' }}>{t.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Радиусы</h2>
        </div>
        <div className="row row--wrap" style={{ gap: 16 }}>
          {RADII.map((r) => (
            <div key={r.name} style={{ display: 'grid', gap: 8, justifyItems: 'center' }}>
              <div
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: r.v === 999 ? 999 : r.v,
                  border: '1px solid var(--line-strong)',
                  background: 'var(--surface-2)',
                }}
              />
              <span className="tiny faint mono">{r.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Компоненты</h2>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          <div className="row row--wrap" style={{ gap: 10 }}>
            <Button variant="primary">Основная</Button>
            <Button>Обычная</Button>
            <Button variant="outline">Контурная</Button>
            <Button variant="ghost">Призрачная</Button>
            <Button variant="danger">Удалить</Button>
            <Button variant="primary" loading>Загрузка</Button>
          </div>

          <div className="row row--wrap" style={{ gap: 10 }}>
            <span className="chip chip--active">Все</span>
            <span className="chip">Альбом</span>
            <span className="chip">EP</span>
            <span className="badge badge--accent mono">ваша 38</span>
            <span className="badge badge--warn">не оценён</span>
            <span className="badge badge--ok">уже в базе</span>
            <Avatar label="ДЕ" />
            <Avatar label="ПО" size="avatar--sm" />
          </div>

          <Segmented
            options={[
              { key: 'a', label: 'Новые' },
              { key: 'b', label: 'По среднему' },
              { key: 'c', label: 'По обсуждению' },
            ]}
            value="a"
            onChange={() => {}}
            label="Пример сортировки"
          />

          <div className="row row--wrap" style={{ gap: 14, alignItems: 'flex-start' }}>
            {Object.entries(TONES).map(([name, tones]) => (
              <div key={name} style={{ display: 'grid', gap: 6 }}>
                <Art tones={tones} light={168} className="art-tile--md" />
                <span className="tiny faint mono">{name}</span>
              </div>
            ))}
          </div>

          <div style={{ maxWidth: 520 }}>
            {CRITERIA.slice(0, 2).map((c, i) => (
              <div className="crit" key={c.key}>
                <div className="crit__top">
                  <span className="crit__name">{c.label}</span>
                  <span className="crit__val">{[8.4, 8.9][i]} / 10</span>
                </div>
                <div className="bar">
                  <div className="bar__fill" style={{ width: `${[84, 89][i]}%` }} />
                </div>
                <span className="crit__range">{i === 0 ? '6–10' : '7–10'} · разброс</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Служебное</h2>
          <span className="tiny faint">панель состояний, скелетон, пусто</span>
        </div>
        <StateBar
          states={[
            { key: 'a', label: 'Обычное' },
            { key: 'b', label: 'Загрузка' },
            { key: 'c', label: 'Пусто' },
            { key: 'd', label: 'Ошибка' },
          ]}
          value="a"
          onChange={() => {}}
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
          <div className="sk" style={{ height: 120 }} />
          <div className="empty" style={{ padding: 28 }}>
            <p className="empty__title">Пусто</p>
            <p className="empty__text">Пример пустого состояния.</p>
          </div>
          <div className="errorbox" style={{ padding: 28 }}>
            <p className="errorbox__title">Ошибка</p>
            <p className="errorbox__text">Пример состояния ошибки.</p>
          </div>
        </div>
      </section>
    </>
  );
}
