"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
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
  const toggleTheme = () => {
    setTheme((prevTheme) => {
      const nextTheme = prevTheme === "light" ? "dark" : "light";
      localStorage.setItem("theme", nextTheme);
      return nextTheme;
    });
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
