import { useEffect, useState } from 'react';

export function useTheme(): ['dark' | 'light', () => void] {
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#eef1f1' : '#0b0a0b');
  }, [theme]);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem('ma-theme', next);
    } catch {}
  };
  return [theme, toggle];
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function useMedia(q: string) {
  const [m, setM] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

let openDialogs = 0;
const dialogListeners = new Set<() => void>();
const setDialogs = (n: number) => {
  openDialogs = n;
  document.documentElement.classList.toggle('dialog-open', n > 0);
  dialogListeners.forEach((f) => f());
};

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    setDialogs(openDialogs + 1);
    return () => setDialogs(openDialogs - 1);
  }, [active]);
}

export function useDialogOpen() {
  const [open, setOpen] = useState(openDialogs > 0);
  useEffect(() => {
    const on = () => setOpen(openDialogs > 0);
    dialogListeners.add(on);
    on();
    return () => {
      dialogListeners.delete(on);
    };
  }, []);
  return open;
}
