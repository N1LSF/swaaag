import { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { getMyProfile } from './api.js';

/* Сессия и профиль. Пока не ответили — loading, чтобы экран не мигнул
   формой входа до того, как станет известно, вошёл ли человек. */
export function useSession() {
  const [state, setState] = useState({ loading: true, user: null, profile: null });

  useEffect(() => {
    let alive = true;

    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user ?? null;
      if (!user) {
        if (alive) setState({ loading: false, user: null, profile: null });
        return;
      }
      try {
        const profile = await getMyProfile();
        if (alive) setState({ loading: false, user, profile });
      } catch {
        if (alive) setState({ loading: false, user, profile: null });
      }
    }

    load();

    const { data: sub } = supabase.auth.onAuthStateChange(() => load());

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return state;
}
