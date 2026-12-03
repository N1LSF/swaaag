import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Avatar, Button } from './ui.jsx';
import ShaderBackground from './ShaderBackground.jsx';
import { signOut } from '../lib/api.js';
import { useSession } from '../lib/SessionContext.jsx';

function Header() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user, profile } = useSession();

  const nick = profile?.username ?? '';
  const initials = (profile?.display_name || nick || '—').slice(0, 2).toUpperCase();

  const NAV = [
    { to: '/', label: 'Лента' },
    { to: '/add', label: 'Добавить' },
    { to: nick ? `/u/${nick}` : '/login', label: 'Профиль' },
  ];

  async function logout() {
    setOpen(false);
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <header className="header">
      <Link to="/" className="brand" aria-label="SWAAAG, на главную">
        <img className="brand__mark" src="/brand/swag-logo-crop.svg" alt="" />
        <span className="brand__name">SWAAAG</span>
      </Link>

      <div className="header__search">
        <input
          className="input"
          type="search"
          placeholder="Название или артист"
          aria-label="Поиск по названию и артисту"
          onKeyDown={(e) => {
            if (e.key === 'Enter') navigate(`/?q=${encodeURIComponent(e.currentTarget.value)}`);
          }}
        />
      </div>

      <div className="header__actions">
        <Button size="sm" variant="primary" to="/add">
          Добавить
        </Button>

        {user ? (
          <div className="avatar-menu">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-haspopup="menu"
              aria-label="Меню профиля"
              style={{ background: 'none', border: 0, padding: 0, display: 'block' }}
            >
              <Avatar label={initials} src={profile?.avatar_url || undefined} />
            </button>

            {open && (
              <div className="menu" role="menu">
                <button
                  type="button"
                  className="menu__item"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    navigate(`/u/${nick}`);
                  }}
                >
                  Профиль
                </button>
                <button
                  type="button"
                  className="menu__item"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    navigate('/members');
                  }}
                >
                  Участники
                </button>
                <button
                  type="button"
                  className="menu__item"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    navigate('/about');
                  }}
                >
                  О клубе
                </button>
                <div className="menu__sep" />
                <button type="button" className="menu__item" role="menuitem" onClick={logout}>
                  Выйти
                </button>
              </div>
            )}
          </div>
        ) : (
          <Button size="sm" variant="outline" to="/login">Войти</Button>
        )}
      </div>
    </header>
  );
}

function BottomNav() {
  const { profile } = useSession();
  const nick = profile?.username ?? '';
  const NAV = [
    { to: '/', label: 'Лента' },
    { to: '/add', label: 'Добавить' },
    { to: nick ? `/u/${nick}` : '/login', label: 'Профиль' },
  ];

  return (
    <nav className="bottom-nav" aria-label="Основная навигация">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            `bottom-nav__item ${isActive ? 'bottom-nav__item--active' : ''}`
          }
        >
          <span className="bottom-nav__icon" aria-hidden="true" />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <span>© 2026 SWAAAG</span>
      <div className="footer__links">
        <Link to="/about">О клубе</Link>
        <Link to="/members">Участники</Link>
        <span className="mono">v1.0.0</span>
      </div>
    </footer>
  );
}

function Backdrop() {
  return (
    <>
      <ShaderBackground />
      <div className="bg-veil" aria-hidden="true" />
      <div className="grain-overlay" aria-hidden="true" />
    </>
  );
}

export function AppShell({ children }) {
  return (
    <>
      <Backdrop />
      <div className="shell">
        <Header />
        <main className="page">{children}</main>
        <BottomNav />
        <Footer />
      </div>
    </>
  );
}

export function AuthShell({ children }) {
  return (
    <>
      <Backdrop />
      <div className="auth">
        <div className="auth__main">{children}</div>
        <footer className="footer">
          <span>© 2026 SWAAAG</span>
          <span className="mono">v1.0.0</span>
        </footer>
      </div>
    </>
  );
}
