import { useState } from 'react';

const CANDIDATES = ['logo.svg', 'logo.png'] as const;

/**
 * Logo de la marca: intenta public/logo.svg y luego public/logo.png.
 * Si ninguno existe, muestra solo el texto "SporixData".
 */
export function Logo() {
  const [candidateIndex, setCandidateIndex] = useState(0);
  const file = CANDIDATES[candidateIndex];

  return (
    <span className="flex items-center gap-2">
      {file !== undefined && (
        <img
          src={`${import.meta.env.BASE_URL}${file}`}
          alt=""
          className="h-9 w-9 rounded-lg"
          data-testid="brand-logo"
          onError={() => setCandidateIndex((i) => i + 1)}
        />
      )}
      <span className="text-lg font-extrabold tracking-tight">
        <span className="sr-only">SporixData</span>
        <span aria-hidden="true">
          Sporix<span className="brand-text">Data</span>
        </span>
      </span>
    </span>
  );
}
