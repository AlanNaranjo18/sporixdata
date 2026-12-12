import { useEffect } from 'react';

interface PageTitleProps {
  children: string;
}

/** Título visible de la pantalla y de la pestaña del navegador. */
export function PageTitle({ children }: PageTitleProps) {
  useEffect(() => {
    document.title = `${children} · SporixData`;
  }, [children]);

  return (
    <h1 className="mb-5 flex items-center gap-3 text-3xl font-bold uppercase text-brand-ink before:h-7 before:w-1.5 before:rounded-full before:brand-gradient">
      {children}
    </h1>
  );
}
