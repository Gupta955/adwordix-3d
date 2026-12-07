'use client';

import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { experience } from '@/animations/experienceStore';

gsap.registerPlugin(ScrollTrigger);

/**
 * Wires the DOM to the 3D world:
 *  - Lenis smooth scrolling, synced with GSAP's ticker and ScrollTrigger
 *  - Scroll progress per scene → experience store → camera / shaders
 *  - Pointer position → parallax and particle repulsion
 *  - Cinematic text reveals for the hero and story panels
 */
export function StoryController() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    experience.reducedMotion = reduced;
    document.documentElement.classList.add('js');

    let lenis: Lenis | null = null;
    const raf = (time: number) => lenis?.raf(time * 1000);
    if (!reduced) {
      lenis = new Lenis({ duration: 1.25, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      // ---- camera stages: hero→01, 01→02, 02→exit -----------------------
      const stages = [0, 0, 0];
      const sync = () => (experience.scroll = (stages[0] + stages[1] + stages[2]) / 3);
      const stage = (i: number, trigger: string, start: string, end: string) =>
        ScrollTrigger.create({
          trigger,
          start,
          end,
          scrub: true,
          onUpdate: (self) => {
            stages[i] = self.progress;
            if (i === 2) experience.scene.exit = self.progress;
            sync();
          },
        });
      stage(0, '#hero', 'top top', 'bottom top');
      stage(1, '#scene-search', 'top bottom', 'top top');
      stage(2, '#scene-exit', 'top bottom', 'top top');

      // ---- per-scene progress (drives arcs, shells, beams, scan) ---------
      ScrollTrigger.create({
        trigger: '#scene-world',
        start: 'top 60%',
        end: 'bottom bottom',
        onUpdate: (s) => (experience.scene.world = s.progress),
      });
      ScrollTrigger.create({
        trigger: '#scene-search',
        start: 'top 70%',
        end: 'bottom bottom',
        onUpdate: (s) => (experience.scene.search = s.progress),
      });

      // ---- hero intro typography ----------------------------------------
      if (!reduced) {
        const tl = gsap.timeline({ delay: 1.6 });
        tl.from('.hero-status', { opacity: 0, y: 10, duration: 0.6, ease: 'power2.out' })
          .from('.hero-line > span', { yPercent: 115, duration: 1.2, ease: 'expo.out', stagger: 0.12 }, '-=0.2')
          .from('.hero-copy', { opacity: 0, y: 20, duration: 0.9, ease: 'power3.out' }, '-=0.7')
          .from('.hero-cta > *', { opacity: 0, y: 16, duration: 0.7, ease: 'power3.out', stagger: 0.1 }, '-=0.6')
          .from('.hero-hint, .site-header', { opacity: 0, duration: 0.8 }, '-=0.4');

        // hero copy drifts away as the camera moves
        gsap.to('.hero-inner', {
          yPercent: -18,
          opacity: 0,
          ease: 'none',
          scrollTrigger: { trigger: '#hero', start: 'top top', end: '70% top', scrub: true },
        });

        // story panels: reveal in, hold, fade out (they are CSS sticky = pinned)
        gsap.utils.toArray<HTMLElement>('.story-panel').forEach((panel) => {
          const parts = panel.querySelectorAll('[data-reveal]');
          gsap
            .timeline({
              scrollTrigger: { trigger: panel.parentElement, start: 'top 75%', end: 'bottom bottom', scrub: true },
            })
            .fromTo(parts, { opacity: 0, y: 50, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', stagger: 0.08, duration: 0.25, ease: 'power2.out' })
            .to(parts, { opacity: 1, duration: 0.5 })
            .to(parts, { opacity: 0, y: -40, stagger: 0.04, duration: 0.2, ease: 'power1.in' });
        });

        // exit: fade to the next chapter
        gsap.fromTo(
          '.exit-veil',
          { opacity: 0 },
          { opacity: 1, ease: 'none', scrollTrigger: { trigger: '#scene-exit', start: 'top 40%', end: 'top top', scrub: true } },
        );
      }
    });

    // ---- pointer ----------------------------------------------------------
    const onMove = (e: PointerEvent) => {
      experience.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      experience.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    // anchor links go through Lenis for a cinematic glide
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a || !lenis) return;
      const el = document.querySelector(a.getAttribute('href')!);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el as HTMLElement, { duration: 2.2 });
    };
    document.addEventListener('click', onClick);

    return () => {
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis?.destroy();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('click', onClick);
    };
  }, []);

  return null;
}
