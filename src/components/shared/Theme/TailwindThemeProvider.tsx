"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";

/** How long the circular reveal takes, in ms. */
const REVEAL_MS = 700;

interface ThemeContextType {
  theme: Theme;
  /**
   * Switch theme. Pass the element that was clicked and the new theme is
   * revealed as a circle growing out of it (View Transitions API); without it,
   * or where that is unsupported, the switch is instant. The circle is the
   * chosen design: star, sun and moon shapes were tried and rejected.
   */
  toggleTheme: (origin?: HTMLElement | null) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a TailwindThemeProvider");
  }
  return context;
};

interface TailwindThemeProviderProps {
  children: React.ReactNode;
}

export const TailwindThemeProvider: React.FC<TailwindThemeProviderProps> = ({
  children,
}) => {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  // Resolve from localStorage / system preference, exactly like the inline
  // script in the document head. Do not read the class off <html> instead:
  // React strips it while hydrating, so it is not a reliable source of truth.
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const system = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";

    setTheme(stored === "light" || stored === "dark" ? stored : system);
    setMounted(true);
  }, []);

  // Re-apply the class after hydration, since React drops what the inline
  // script set.
  useEffect(() => {
    if (mounted) {
      const root = document.documentElement;
      root.classList.remove("light", "dark");
      root.classList.add(theme);
    }
  }, [theme, mounted]);

  // Only an explicit toggle is persisted. Writing on mount would let a value
  // derived from the system preference overwrite a real user choice.
  const toggleTheme = (origin?: HTMLElement | null) => {
    const nextTheme: Theme = theme === "light" ? "dark" : "light";
    const root = document.documentElement;
    localStorage.setItem("theme", nextTheme);

    // Commit the new theme to the DOM synchronously: a view transition takes
    // its "after" snapshot as soon as this callback returns.
    const apply = () => {
      flushSync(() => setTheme(nextTheme));
      root.classList.remove("light", "dark");
      root.classList.add(nextTheme);
    };

    const canAnimate =
      !!origin &&
      typeof document.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!canAnimate) {
      apply();
      return;
    }

    // Circle centred on the button, big enough to reach the farthest corner.
    const rect = origin.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    document
      .startViewTransition(apply)
      .ready.then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: REVEAL_MS,
            easing: "ease-in-out",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      // A newer toggle can skip this transition; the theme is applied either way.
      .catch(() => {});
  };

  // Always provide context, but use mounted state to prevent hydration issues
  const contextValue = {
    theme: mounted ? theme : "light", // Default to light during SSR
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};
