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
 * Links to the three sections. The one crossing the middle of the window is
 * marked current, so a reader far down the page can tell where they are.
 */
export function SectionNav() {
  const [current, setCurrent] = useState<PageSectionId>('leaderboard');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.find((entry) => entry.isIntersecting);
        if (entered) setCurrent(entered.target.id as PageSectionId);
      },
      // A line across the middle of the window: one section crosses it at a time.
      { rootMargin: '-50% 0px -50% 0px' },
    );
    for (const { id } of PAGE_SECTIONS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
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
