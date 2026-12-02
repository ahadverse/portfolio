"use client";

import { useState } from "react";
import Link from "next/link";
import { useScrollFrame } from "../useScrollFrame";

/** Page sections the nav points at, in the order they appear on the page. */
const LINKS = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
];

/**
 * Header links with a scroll-spy: the link of the section you are currently
 * reading gets an underline that slides in. A section counts as current once
 * its top has passed about a third of the way down the screen.
 */
export default function HeaderNav() {
  const [active, setActive] = useState<string | null>(null);

  useScrollFrame(() => {
    const line = window.innerHeight * 0.35;
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 4;

    let current: string | null = null;
    for (const { id } of LINKS) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= line) current = id;
    }
    // A short last section may never reach the line: the end of the page wins.
    if (atBottom && document.getElementById(LINKS[LINKS.length - 1].id)) {
      current = LINKS[LINKS.length - 1].id;
    }
    setActive(current);
  });

  return (
    <ul className='flex sm:space-x-6 space-x-2 text-theme-primary text-sm'>
      {LINKS.map(({ id, label }) => {
        const isActive = active === id;
        return (
          <li
            key={id}
            className='relative text-center hover:text-theme-secondary cursor-pointer'
          >
            <Link
              href={`/#${id}`}
              className='sm:text-sm text-xs'
              aria-current={isActive ? "location" : undefined}
            >
              {label}
            </Link>
            <span
              aria-hidden='true'
              className={`bg-primary absolute inset-x-0 -bottom-1 h-0.5 origin-center rounded-full transition-transform duration-300 ${
                isActive ? "scale-x-100" : "scale-x-0"
              }`}
            />
          </li>
        );
      })}
    </ul>
  );
}
