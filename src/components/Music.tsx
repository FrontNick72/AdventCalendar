import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';

export function Music({ hidden, track = '/audio/winter-house.m4a' }: { hidden: boolean; track?: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const attempt = useRef(0);
  const startOnInteraction = useRef(true);
  const pending = useRef(false);
  const [status, setStatus] = useState<'off' | 'loading' | 'playing'>('off');
  const [error, setError] = useState(false);

  const start = useCallback((automatic: boolean) => {
    if (document.hidden) return;
    const player = audio.current!;
    const current = ++attempt.current;
    pending.current = true;
    setError(false);
    if (!player.getAttribute('src')) player.src = track;
    setStatus('loading');
    void player.play().then(() => {
      if (attempt.current !== current) return;
      pending.current = false;
      startOnInteraction.current = false;
      setStatus(player.paused ? 'off' : 'playing');
    }).catch((reason: unknown) => {
      if (attempt.current !== current) return;
      pending.current = false;
      setStatus('off');
      // Autoplay policy is expected on Safari: retry inside the first real tap.
      if (automatic && reason instanceof DOMException && reason.name === 'NotAllowedError') return;
      startOnInteraction.current = false;
      setError(true);
      // A new tap can retry a failed network request.
      player.removeAttribute('src');
      player.load();
    });
  }, [track]);

  const stop = useCallback(() => {
    attempt.current++;
    startOnInteraction.current = false;
    pending.current = false;
    audio.current?.pause();
    setStatus('off');
  }, []);

  useEffect(() => {
    const player = audio.current!;
    startOnInteraction.current = true;
    start(true);
    const onInteraction = (event: MouseEvent | KeyboardEvent) => {
      if (!startOnInteraction.current || pending.current || document.hidden) return;
      if (event.target instanceof Element && event.target.closest('.music-toggle')) return;
      if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
      // Keep play() directly in the gesture handler for iOS Safari.
      start(true);
    };
    const onVisibility = () => { if (document.hidden) stop(); };
    document.addEventListener('click', onInteraction, true);
    document.addEventListener('keydown', onInteraction, true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', stop);
    return () => {
      attempt.current++;
      player.pause();
      pending.current = false;
      document.removeEventListener('click', onInteraction, true);
      document.removeEventListener('keydown', onInteraction, true);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', stop);
    };
  }, [start, stop]);

  function toggle() {
    startOnInteraction.current = false;
    if (status !== 'off') stop();
    else start(false);
  }

  return <>
    <audio ref={audio} loop preload="none" playsInline
      onPlaying={() => setStatus('playing')}
      onPause={() => setStatus('off')}
      onError={() => {
        if (!audio.current?.getAttribute('src')) return;
        attempt.current++;
        startOnInteraction.current = false;
        pending.current = false;
        setStatus('off');
        setError(true);
        audio.current.removeAttribute('src');
        audio.current.load();
      }} />
    <div className="music-controls" hidden={hidden}>
      <button className="music-toggle icon-button" onClick={toggle}
        aria-pressed={status !== 'off'}
        aria-label={status === 'loading' ? 'Отменить загрузку музыки' : status === 'playing' ? 'Выключить музыку' : 'Включить музыку'}
        title={status === 'off' ? 'Включить музыку' : 'Выключить музыку'}>
        <Icon name="music" />
        {status !== 'off' && <span className="music-dot" aria-hidden="true" />}
      </button>
      <span className="visually-hidden" role="status">{status === 'loading' ? 'Музыка загружается.' : status === 'playing' ? 'Музыка играет.' : ''}</span>
      {error && <p className="music-error" role="status">Музыка не включилась. Нажми на ноту ещё раз.</p>}
    </div>
  </>;
}
