import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../lib/SessionContext.jsx';
import { Spinner } from './ui.jsx';

/* Закрытый клуб: без входа только /login и /join. */
export default function RequireAuth({ children }) {
  const { loading, user } = useSession();
  const location = useLocation();

  if (loading) return <Spinner />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children;
}
