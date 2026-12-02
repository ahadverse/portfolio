"use client";

import React, { useRef } from "react";
import { useTheme } from "./TailwindThemeProvider";
import { MdDarkMode, MdLightMode } from "react-icons/md";

const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <button
      ref={buttonRef}
      // The new theme spreads out from this button across the whole page.
      onClick={() => toggleTheme(buttonRef.current)}
      className='p-2 rounded-full bg-theme-secondary border border-theme hover:bg-theme transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500'
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      {theme === "light" ? (
        <MdDarkMode className='w-5 h-5 text-theme-primary' />
      ) : (
        <MdLightMode className='w-5 h-5 text-theme-primary' />
      )}
    </button>
  );
};

export default ThemeToggle;
