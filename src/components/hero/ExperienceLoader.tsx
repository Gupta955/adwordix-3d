'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

// Three.js is code-split: the HTML story renders and is readable immediately.
const Experience = dynamic(() => import('@/three/Experience'), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function ExperienceLoader() {
  const [mode, setMode] = useState<'pending' | 'webgl' | 'fallback'>('pending');

  useEffect(() => {
    const forced = new URLSearchParams(location.search).has('nowebgl');
    const ok = !forced && hasWebGL();
    setMode(ok ? 'webgl' : 'fallback');
    document.documentElement.dataset.webgl = ok ? 'on' : 'off';
  }, []);

  return (
    <div className="stage" aria-hidden>
      {mode === 'webgl' && <Experience />}
      {/* Fallback / first paint: a static, CSS-only planet so the page never looks empty */}
      <div className={`stage-fallback ${mode === 'webgl' ? 'is-hidden' : ''}`}>
        <div className="fallback-orb" />
      </div>
    </div>
  );
}
