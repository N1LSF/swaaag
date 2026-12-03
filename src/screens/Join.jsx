import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../components/shell.jsx';
import { Avatar, Button, Field, Spinner } from '../components/ui.jsx';
import { supabase } from '../lib/supabase.js';
import { checkInvite, errorText as humanError } from '../lib/api.js';

const REASONS = {
  not_found: {
    title: 'Код не найден',
    text: 'Такого инвайта нет. Проверьте ссылку — возможно, в ней опечатка или лишний символ.',
  },
  expired: {
    title: 'Код просрочен',
    text: 'Инвайты живут 30 дней. Попросите у того, кто вас звал, новый.',
  },
  used: {
    title: 'Код уже использован',
    text: 'Каждый инвайт одноразовый. Попросите новый у участника клуба.',
  },
};

function InvalidCode({ reason, onRetry }) {
  const copy = REASONS[reason] ?? REASONS.not_found;
  return (
    <div className="auth__card">
      <div className="empty__icon" aria-hidden="true" style={{ margin: '0 auto' }}>!</div>
      <h1 className="auth__title" style={{ textAlign: 'center' }}>{copy.title}</h1>
      <p className="auth__sub" style={{ textAlign: 'center' }}>{copy.text}</p>
      <div className="stack" style={{ gap: 10 }}>
        <Button block to="/login">Войти с существующим аккаунтом</Button>
        <Button block variant="ghost" onClick={onRetry}>Ввести код вручную</Button>
      </div>
    </div>
  );
}

export default function Join() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [code, setCode] = useState(params.get('code') ?? '');
  const [invite, setInvite] = useState(null); // { inviter, valid, reason }
  const [checking, setChecking] = useState(false);

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function verify(value) {
    if (!value.trim()) return;
    setChecking(true);
    try {
      const result = await checkInvite(value.trim());
      setInvite(result);
    } catch (e) {
      setError(humanError(e));
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    const fromLink = params.get('code');
    if (fromLink) verify(fromLink);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          invite_code: code.trim(),
          username: username.trim().toLowerCase(),
          display_name: displayName.trim() || username.trim(),
        },
      },
    });
    setLoading(false);
    if (error) {
      setError(humanError(error));
      return;
    }
    navigate('/', { replace: true });
  }

  if (invite && !invite.valid) {
    return (
      <AuthShell>
        <InvalidCode
          reason={invite.reason}
          onRetry={() => {
            setInvite(null);
            setCode('');
          }}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="auth__card">
        <div className="auth__brand">
          <h1 className="auth__title">Регистрация по инвайту</h1>
          <p className="auth__sub">Шаг 1 из 1. Подтверждение почты не нужно.</p>
        </div>

        {checking && <Spinner label="Проверяем код…" />}

        {invite?.valid && (
          <div className="invite-note">
            <Avatar label={(invite.inviter || 'КИ').slice(0, 2).toUpperCase()} size="avatar--sm" />
            <span>
              Вас пригласил <b style={{ color: 'var(--text)' }}>{invite.inviter}</b>
            </span>
          </div>
        )}

        <form className="stack" onSubmit={submit} style={{ gap: 14 }}>
          <Field
            label="Инвайт-код"
            hint={invite?.valid ? 'Код принят' : 'Пришёл в ссылке — поле заполнено автоматически'}
            error={invite && !invite.valid ? 'Код не подошёл' : null}
          >
            <input
              className="input mono"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onBlur={(e) => verify(e.target.value)}
              placeholder="dc7a3f15…"
              required
              disabled={loading}
            />
          </Field>

          <Field label="Ник" hint="Латиница, цифры, подчёркивание. Уникальный, изменить нельзя">
            <input
              className="input mono"
              placeholder="deadbeat"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              pattern="[a-z0-9_]{3,24}"
              title="3–24 символа: латиница в нижнем регистре, цифры, подчёркивание"
              required
              disabled={loading}
            />
          </Field>

          <Field label="Отображаемое имя">
            <input
              className="input"
              placeholder="Как вас зовут"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={loading}
            />
          </Field>

          <Field label="Email">
            <input
              className="input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </Field>

          <Field label="Пароль" hint="Минимум 6 символов" error={error}>
            <input
              className={`input ${error ? 'input--error' : ''}`}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
              disabled={loading}
            />
          </Field>

          <Button variant="primary" block loading={loading} type="submit">
            {loading ? 'Создаём аккаунт…' : 'Создать аккаунт'}
          </Button>
        </form>

        <p className="auth__alt">
          Уже есть аккаунт — <Link to="/login">войти</Link>
        </p>
      </div>
    </AuthShell>
  );
}
