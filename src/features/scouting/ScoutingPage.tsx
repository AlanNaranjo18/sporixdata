import { ROUTES } from '@/app/routes';
import { ButtonLink } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageTitle } from '@/components/PageTitle';
import { useMatchStore } from '@/store/matchStore';

/** Pantalla de registro en vivo: se construye en la Fase 3. */
export function ScoutingPage() {
  const match = useMatchStore((s) => s.match);
  const current = useMatchStore((s) => s.state?.currentSet ?? null);

  return (
    <>
      <PageTitle>Registro en vivo</PageTitle>
      {match === null ? (
        <>
          <Notice tone="info">No hay un partido en curso.</Notice>
          <ButtonLink to={ROUTES.home}>Ir al inicio</ButtonLink>
        </>
      ) : current === null ? (
        <>
          <Notice tone="info">No hay un set en juego.</Notice>
          <ButtonLink to={ROUTES.setStart}>Iniciar set</ButtonLink>
        </>
      ) : (
        <p className="text-lg">
          Set {current.setNumber} · NOSOTROS {current.score.us} – {current.score.them}{' '}
          {match.opponentName.toUpperCase()}
        </p>
      )}
    </>
  );
}
