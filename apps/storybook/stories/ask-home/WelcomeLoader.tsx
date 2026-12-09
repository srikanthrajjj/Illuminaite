import { useEffect, useRef, useState } from 'react';
import heroMp4 from './assets/hero.mp4';
import heroWebm from './assets/hero.webm';
import heroPoster from './assets/hero-poster.webp';

/* The ribbon waves, small, as a welcome while the workspace loads. Paused for reduced motion. */
export function Waves({ className = 'wl-waves' }: { className?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const sync = () => { const el = v.current; if (!el) return; if (mq?.matches) el.pause(); else el.play().catch(() => {}); };
    sync(); mq?.addEventListener?.('change', sync);
    return () => mq?.removeEventListener?.('change', sync);
  }, []);
  return (
    <video ref={v} className={className} poster={heroPoster} muted loop playsInline autoPlay aria-hidden tabIndex={-1} width={200} height={100}>
      <source src={heroWebm} type="video/webm" />
      <source src={heroMp4} type="video/mp4" />
    </video>
  );
}

export interface WelcomeLoaderProps { first: string; steps: string[] }

/* "Welcome back, Aisha" + a short rotating status while the home loads. */
export function WelcomeLoader({ first, steps }: WelcomeLoaderProps) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => Math.min(n + 1, steps.length - 1)), 520);
    return () => window.clearInterval(t);
  }, [steps.length]);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="wl" role="status" aria-live="polite">
      <Waves />
      <p className="wl-greet">{greet}, {first}</p>
      <p className="wl-msg" key={i}>{steps[i]}</p>
      <span className="wl-bar" aria-hidden><span /></span>
    </div>
  );
}
