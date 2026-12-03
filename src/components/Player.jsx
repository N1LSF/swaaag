import { useEffect, useRef, useState } from 'react';

/* Один <audio> на всю страницу: играет только один трек за раз, повторное
   нажатие останавливает. Источник — официальное 30-секундное превью Apple
   или Deezer; файл не хранится и не раздаётся. */
export function usePlayer() {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(null); // номер трека
  const [failed, setFailed] = useState(new Set());

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;

    const onEnd = () => setPlaying(null);
    const onError = () => {
      setFailed((prev) => new Set(prev).add(playing));
      setPlaying(null);
    };

    audio.addEventListener('ended', onEnd);
    audio.addEventListener('error', onError);
    return () => {
      audio.pause();
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('error', onError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggle(track) {
    const audio = audioRef.current;
    if (!audio || !track.preview_url) return;

    if (playing === track.n) {
      audio.pause();
      audio.currentTime = 0;
      setPlaying(null);
      return;
    }

    audio.pause();
    audio.src = track.preview_url;
    audio.play().then(() => setPlaying(track.n)).catch(() => {
      setFailed((prev) => new Set(prev).add(track.n));
      setPlaying(null);
    });
  }

  function stop() {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlaying(null);
  }

  return { playing, toggle, stop, failed };
}

export function PlayButton({ track, playing, failed, onToggle }) {
  if (!track.preview_url) return <span className="track__play track__play--off" aria-hidden="true" />;
  if (failed.has(track.n)) {
    return (
      <span className="track__play track__play--off" title="Отрывок недоступен" aria-label="Отрывок недоступен">
        !
      </span>
    );
  }

  const active = playing === track.n;
  return (
    <button
      type="button"
      className={`track__play ${active ? 'track__play--active' : ''}`}
      onClick={() => onToggle(track)}
      aria-label={active ? `Остановить ${track.name}` : `Послушать отрывок ${track.name}`}
      aria-pressed={active}
    >
      {active ? (
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
          <path d="M8 5v14l11-7z" />
        </svg>
      )}
    </button>
  );
}

export function StreamLinks({ release, artist, title }) {
  const links = [];
  if (release.apple_url) links.push({ label: 'Apple Music', href: release.apple_url });
  if (release.spotify_url) links.push({ label: 'Spotify', href: release.spotify_url });

  return (
    <div className="row row--wrap" style={{ gap: 8, marginTop: 8 }}>
      {links.map((l) => (
        <a
          key={l.label}
          className="btn btn--outline btn--sm"
          href={l.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {l.label} ↗
        </a>
      ))}
      <a
        className="btn btn--outline btn--sm"
        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${artist} ${title}`)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        YouTube ↗
      </a>
      <a
        className="btn btn--ghost btn--sm"
        href={`https://open.spotify.com/search/${encodeURIComponent(`${artist} ${title}`)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Найти в Spotify ↗
      </a>
    </div>
  );
}
