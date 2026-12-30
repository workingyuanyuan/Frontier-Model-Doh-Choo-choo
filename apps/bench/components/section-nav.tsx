'use client';

import { useEffect, useState } from 'react';

/** The page's three sections, in reading order. */
export const PAGE_SECTIONS = [
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'dimensions', label: 'Dimensions' },
  { id: 'cost', label: 'Cost' },
] as const;

export type PageSectionId = (typeof PAGE_SECTIONS)[number]['id'];

/**
 * Links to the three sections. The one at the middle of the window is marked
 * current, so a reader far down the page can tell where they are.
 */
export function SectionNav() {
  const [current, setCurrent] = useState<PageSectionId>('leaderboard');

  useEffect(() => {
    let frame = 0;
    // Looked up on every pass: a section is rebuilt when the preset changes,
    // so an element kept from an earlier pass may have left the page.
    const update = () => {
      frame = 0;
      const { scrollHeight } = document.documentElement;
      // At the end of the page the last section may still sit below the
      // middle of a tall window.
      const line =
        window.innerHeight + window.scrollY >= scrollHeight - 2 &&
        window.scrollY > 0
          ? window.innerHeight
          : window.innerHeight / 2;
      const reached = PAGE_SECTIONS.filter(({ id }) => {
        const section = document.getElementById(id);
        return section && section.getBoundingClientRect().top <= line;
      }).at(-1);
      setCurrent(reached?.id ?? PAGE_SECTIONS[0].id);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Rows that open or a longer table move the sections without a scroll.
    const layout = new ResizeObserver(schedule);
    layout.observe(document.body);
    return () => {
      layout.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <nav className="section-nav" aria-label="Sections">
      {PAGE_SECTIONS.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={current === id ? 'true' : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
