import { useEffect, useState } from 'react';

/* The Illuminaite sparkle, large and still, with a slow breath while loading. */
export function SparkleMark({ className = 'wl-mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable="false">
      <path className="wl-mark-main" d="M11 2c.5 5.6 3 8.1 8.6 8.6-5.6.5-8.1 3-8.6 8.6-.5-5.6-3-8.1-8.6-8.6C8 10.1 10.5 7.6 11 2Z" />
      <path className="wl-mark-small" d="M19.2 15.4c.2 2.1 1.1 3 3.2 3.2-2.1.2-3 1.1-3.2 3.2-.2-2.1-1.1-3-3.2-3.2 2.1-.2 3-1.1 3.2-3.2Z" />
    </svg>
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
      <SparkleMark />
      <p className="wl-greet">{greet}, {first}</p>
      <p className="wl-msg" key={i}>{steps[i]}</p>
      <span className="wl-bar" aria-hidden><span /></span>
    </div>
  );
}
