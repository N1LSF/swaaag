import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase.js';

/* Одна сессия на всё приложение. Раньше каждый компонент вызывал
   getUser() сам — это давало десятки одинаковых запросов на страницу. */

const SessionContext = createContext({
  loading: true,
  user: null,
  profile: null,
  refresh: async () => {},
});

async function loadProfile(userId) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data;
}

export function SessionProvider({ children }) {
  const [state, setState] = useState({ loading: true, user: null, profile: null });

  const apply = useCallback(async (user) => {
    if (!user) {
      setState({ loading: false, user: null, profile: null });
      return;
    }
    const profile = await loadProfile(user.id);
    setState({ loading: false, user, profile });
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    await apply(data.user ?? null);
  }, [apply]);

  useEffect(() => {
    let alive = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      const user = data.session?.user ?? null;
      apply(user);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      apply(session?.user ?? null);
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [apply]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
