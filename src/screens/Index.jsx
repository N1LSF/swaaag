import { Link } from 'react-router-dom';

const GROUPS = [
  {
    title: 'Вход в клуб',
    items: [
      { route: '/login', name: 'Вход', note: 'Email, пароль, ошибки входа' },
      { route: '/join', name: 'Регистрация по инвайту', note: 'Код, ник, имя, пароль; 3 экрана ошибок кода' },
    ],
  },
  {
    title: 'Основное',
    items: [
      { route: '/', name: 'Лента релизов', note: 'Карточки, сортировка, фильтры, пусто/загрузка/ошибка' },
      { route: '/release/glass-hour', name: 'Страница релиза', note: 'Сводка, треклист, оценки, рецензии' },
      { route: '/release/glass-hour/rate', name: 'Оценка релиза', note: '5 критериев, комментарий, живой подсчёт' },
      { route: '/release/glass-hour/review', name: 'Рецензия', note: 'Заголовок, текст, превью' },
      { route: '/add', name: 'Добавление релиза', note: 'Поиск, дубли, ручная форма' },
    ],
  },
  {
    title: 'Люди',
    items: [
      { route: '/u/deadbeat', name: 'Профиль', note: 'Свой и чужой, статистика, пусто' },
      { route: '/members', name: 'Участники', note: 'Список клуба' },
    ],
  },
  {
    title: 'Служебные',
    items: [
      { route: '/404', name: '404', note: 'Страница не найдена' },
      { route: '/403', name: 'Нет доступа', note: 'Для неавторизованных' },
      { route: '/offline', name: 'Ошибка сети', note: 'Повторить' },
      { route: '/skeletons', name: 'Скелетоны', note: 'Загрузка трёх базовых экранов' },
    ],
  },
];

export default function Index() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Каркас экранов</h1>
          <p className="page-sub">
            Все экраны клуба как серые заготовки: только структура и состояния, без дизайна.
            На каждом экране — панель «Состояние», чтобы пролистать варианты.
          </p>
        </div>
      </div>

      <div className="stack" style={{ gap: 28 }}>
        {GROUPS.map((g) => (
          <div key={g.title} className="stack" style={{ gap: 12 }}>
            <h2 className="section__title">{g.title}</h2>
            <div className="screen-map">
              {g.items.map((it) => (
                <Link to={it.route} className="screen-card" key={it.route}>
                  <span className="screen-card__route">{it.route}</span>
                  <span className="screen-card__name">{it.name}</span>
                  <span className="screen-card__note">{it.note}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
