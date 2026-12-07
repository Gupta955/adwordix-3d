'use client';

import { useEffect, useRef, useState } from 'react';
import { experience, subscribe, setActiveMarket } from '@/animations/experienceStore';

/**
 * Custom cursor + market info.
 * - Ring follows the pointer with inertia; expands into a scanner over the globe.
 * - Hovering a market shows its card next to the cursor.
 * - Clicking a market pins a detail card (tap on touch devices).
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(experience.hoveredMarket);
  const [active, setActive] = useState(experience.activeMarket);
  const [fine, setFine] = useState(false);

  useEffect(() => subscribe(() => (setHovered(experience.hoveredMarket), setActive(experience.activeMarket))), []);

  useEffect(() => {
    const isFine = window.matchMedia('(pointer: fine)').matches;
    setFine(isFine);
    if (!isFine) return;
    document.documentElement.classList.add('has-cursor');
    let x = innerWidth / 2,
      y = innerHeight / 2,
      rx = x,
      ry = y,
      raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
    };
    const tick = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      const r = ring.current,
        d = dot.current;
      if (r && d) {
        d.style.transform = `translate3d(${x}px,${y}px,0)`;
        r.style.transform = `translate3d(${rx}px,${ry}px,0)`;
        const overLink = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest('a,button,input,select,textarea');
        r.dataset.state = experience.hoveringInteractive ? 'target' : overLink ? 'link' : experience.xrayTarget > 0 ? 'scan' : 'idle';
        r.dataset.hold = experience.xrayTarget >= 1 ? '1' : '0';
      }
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', move, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);

  return (
    <>
      {fine && (
        <>
          <div ref={ring} className="cursor-ring" aria-hidden>
            <span className="cursor-label">X-RAY</span>
            {hovered && (
              <div className="cursor-card">
                <strong>{hovered.name}</strong>
                <span>{hovered.searches}</span>
                <em>Click to focus market</em>
              </div>
            )}
          </div>
          <div ref={dot} className="cursor-dot" aria-hidden />
        </>
      )}
      {active && (
        <aside className="market-card" aria-live="polite">
          <div className="market-card__eyebrow">DIGITAL MARKET // FOCUSED</div>
          <h3>{active.name}</h3>
          <p className="market-card__tag">{active.searches}</p>
          <p>{active.insight}</p>
          <p className="market-card__note">Illustrative market notes — not client data.</p>
          <button type="button" onClick={() => setActiveMarket(null)}>
            Release focus ✕
          </button>
        </aside>
      )}
    </>
  );
}
