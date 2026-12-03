import { Link } from 'react-router-dom';
import { CRITERIA } from '../data.js';
import { Button, Section } from '../components/ui.jsx';
import { usePageTitle } from '../lib/usePageTitle.js';

export default function About() {
  usePageTitle(
    'О клубе',
    'Как устроен SWAAAG: пять критериев оценки, сумма из 50, разброс между участниками и рецензии.'
  );

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-head" style={{ paddingBottom: 26 }}>
        <div>
          <span className="eyebrow">О клубе</span>
          <h1 className="page-title" style={{ marginTop: 10 }}>
            Пять критериев вместо звёздочек
          </h1>
          <p className="page-sub">
            SWAAAG — закрытый клуб для друзей. Мы слушаем альбомы целиком и записываем,
            что о них думаем. Через год здесь будет архив, по которому видно, как менялся
            вкус и с кем из друзей совпадает.
          </p>
        </div>
      </div>

      <Section title="Как ставится оценка">
        <p className="small muted" style={{ marginBottom: 16 }}>
          Каждый критерий — от 1 до 10. Сумма пяти чисел даёт итог из 50. Пять десятков
          выбраны не из красоты: так оценка попадает в привычный диапазон, но остаётся
          место, куда расти.
        </p>

        <div className="stack" style={{ gap: 14 }}>
          {CRITERIA.map((c, i) => (
            <div key={c.key} className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
              <span
                className="mono"
                style={{ color: 'var(--text-faint)', fontSize: 12, paddingTop: 3, minWidth: 18 }}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{c.label}</div>
                <div className="small muted">{c.hint}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Почему не одна цифра">
        <p className="small muted">
          Одна оценка скрывает причину. Кто-то ставит восемь за биты и не замечает текста,
          кто-то наоборот. Пять чисел показывают, где вы разошлись, и спор идёт о конкретном
          критерии, а не о вкусе в целом.
        </p>
        <p className="small muted" style={{ marginTop: 12 }}>
          Поэтому на странице релиза рядом со средним баллом стоит разброс: насколько сильно
          участники расходятся. Релиз, где оценки от 30 до 48, интереснее обсуждать, чем тот,
          где все поставили ровно 38.
        </p>
      </Section>

      <Section title="Что ещё есть">
        <ul className="small muted" style={{ paddingLeft: 20, lineHeight: 1.8 }}>
          <li>Отрывки по 30 секунд у треков, чтобы вспомнить, о чём речь.</li>
          <li>Ссылки на Apple Music, YouTube и Spotify.</li>
          <li>Рецензии: длинный текст отдельно от оценки.</li>
          <li>Профили со средней оценкой и распределением по критериям.</li>
        </ul>
      </Section>

      <Section title="Как попасть">
        <p className="small muted">
          Аккаунт создаётся по инвайту: участник присылает ссылку, вы открываете её,
          придумываете ник и пароль. Почту подтверждать не нужно.
        </p>
        <div className="row row--wrap" style={{ gap: 10, marginTop: 18 }}>
          <Button variant="primary" to="/join">У меня есть инвайт</Button>
          <Button variant="ghost" to="/login">Уже в клубе</Button>
        </div>
      </Section>

      <p className="tiny faint" style={{ marginTop: 8 }}>
        Превью треков воспроизводятся с серверов Apple Music и Deezer. Мы их не храним.
      </p>
    </div>
  );
}
