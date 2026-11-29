"use client";

import { ArrowUpRight, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export function Navbar() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-foreground/[0.08] bg-background/50 backdrop-blur-xl supports-[backdrop-filter]:bg-background/40">
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
        <div className="flex items-center gap-2 font-mono text-sm tracking-tight text-foreground">
          <a
            href="https://yuluowo.com"
            className="inline-flex items-center gap-2 transition-opacity hover:opacity-80"
          >
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-foreground" />
            <span>yuluo</span>
          </a>
          <span className="text-muted-foreground/55">/</span>
          <Link
            href="/"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            comments
          </Link>
        </div>

        <nav className="flex items-center gap-4">
          <a
            href="https://yuluowo.com"
            className="inline-flex items-center gap-1 font-mono text-[12px] tracking-wide text-muted-foreground transition-colors duration-200 hover:text-foreground"
          >
            <span>yuluowo.com</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>

          <div className="h-3.5 w-px bg-foreground/12" aria-hidden="true" />

          <div className="flex items-center gap-1.5">
            <a
              href="https://github.com/YuLuowo"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
            >
              <span className="sr-only">GitHub</span>
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
              </svg>
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
