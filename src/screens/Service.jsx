import { Link } from 'react-router-dom';
import { Button, Empty, ErrorBox, Section, SkeletonCard, SkeletonRows } from '../components/ui.jsx';

export function NotFound() {
  return (
    <div style={{ padding: '80px 0', maxWidth: 560, margin: '0 auto', textAlign: 'center' }}>
      <div className="mono faint" style={{ fontSize: 64, fontWeight: 650, letterSpacing: '-0.04em', lineHeight: 1 }}>
        404
      </div>
      <h1 style={{ fontSize: 22, fontWeight: 650, marginTop: 14 }}>Страница не найдена</h1>
      <p className="small muted" style={{ marginTop: 8, marginBottom: 22 }}>
        Возможно, ссылка устарела или в ней опечатка. Релизы и профили живут по своим адресам.
      </p>
      <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
        <Button variant="primary" to="/">В ленту</Button>
        <Button variant="ghost" to="/members">Участники</Button>
      </div>
    </div>
  );
}

export function Forbidden() {
  return (
    <div style={{ padding: '80px 0', maxWidth: 560, margin: '0 auto' }}>
      <Empty
        icon="✕"
        title="Нужен вход"
        text="Клуб закрытый: оценки, рецензии и профили доступны только участникам с инвайтом."
        action={
          <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
            <Button variant="primary" to="/login">Войти</Button>
            <Button variant="ghost" to="/join">У меня есть инвайт</Button>
          </div>
        }
      />
    </div>
  );
}

export function NetworkError() {
  return (
    <div style={{ padding: '80px 0', maxWidth: 620, margin: '0 auto' }}>
      <ErrorBox
        title="Не удалось загрузить"
        text="Похоже, пропала сеть. Проверьте соединение и повторите — введённые данные не потеряны."
        onRetry={() => {}}
      />
    </div>
  );
}

export function Skeletons() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Скелетоны</h1>
          <p className="page-sub">Три базовых экрана в состоянии загрузки: лента, релиз, профиль.</p>
        </div>
      </div>

      <Section title="Лента релизов">
        <div className="grid-releases">
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </Section>

      <Section title="Страница релиза">
        <div className="rel-header">
          <div className="rel-header__cover">
            <div className="sk" style={{ aspectRatio: '1/1' }} />
          </div>
          <div className="rel-header__body">
            <div className="sk" style={{ height: 12, width: 150 }} />
            <div className="sk" style={{ height: 30, width: '52%' }} />
            <div className="sk" style={{ height: 16, width: '26%' }} />
          </div>
        </div>
        <div className="summary">
          <div className="sk" style={{ height: 110 }} />
          <div className="stack" style={{ gap: 12 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="sk" style={{ height: 16 }} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Профиль">
        <SkeletonRows rows={4} />
      </Section>

      <p className="tiny faint" style={{ paddingTop: 8 }}>
        Это референс-страница: сами скелетоны живут на своих экранах.{' '}
        <Link to="/" style={{ textDecoration: 'underline' }}>Лента →</Link>
      </p>
    </>
  );
}
