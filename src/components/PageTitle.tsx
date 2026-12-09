import { useEffect } from 'react';

interface PageTitleProps {
  children: string;
}

/** Título visible de la pantalla y de la pestaña del navegador. */
export function PageTitle({ children }: PageTitleProps) {
  useEffect(() => {
    document.title = `${children} · SporixData`;
  }, [children]);

  return <h1 className="mb-4 text-2xl font-bold">{children}</h1>;
}
