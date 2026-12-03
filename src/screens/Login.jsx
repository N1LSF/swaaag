import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthShell } from '../components/shell.jsx';
import { Button, Field } from '../components/ui.jsx';
import { supabase } from '../lib/supabase.js';
import { errorText as humanError } from '../lib/api.js';

export default function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError(humanError(error));
      return;
    }
    navigate(params.get('next') || '/', { replace: true });
  }

  return (
    <AuthShell>
      <div className="auth__card">
        <div className="auth__brand">
          <div className="brand">
            <img className="brand__mark" src="/brand/swag-logo-crop.svg" alt="" />
            <span className="brand__name">SWAAAG</span>
          </div>
          <h1 className="auth__title">Вход</h1>
          <p className="auth__sub">Клуб закрытый. Аккаунт — только по инвайту.</p>
        </div>

        <form className="stack" onSubmit={submit} style={{ gap: 16 }}>
          <Field label="Email" htmlFor="email">
            <input
              id="email"
              className={`input ${error ? 'input--error' : ''}`}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </Field>

          <Field label="Пароль" htmlFor="password" error={error}>
            <input
              id="password"
              className={`input ${error ? 'input--error' : ''}`}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </Field>

          <Button variant="primary" block loading={loading} type="submit">
            {loading ? 'Входим…' : 'Войти'}
          </Button>
        </form>

        <p className="auth__alt">
          У меня есть инвайт — <Link to="/join">зарегистрироваться</Link>
        </p>
      </div>
    </AuthShell>
  );
}
