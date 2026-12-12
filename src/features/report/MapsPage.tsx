import { useMemo, useState } from 'react';
import { ButtonLink } from '@/components/Button';
import { Notice } from '@/components/Notice';
import { PageTitle } from '@/components/PageTitle';
import { ROUTES } from '@/app/routes';
import { setterDistribution } from '@/domain/reports/attackStats';
import { filterActions } from '@/domain/reports/filter';
import { zoneMap } from '@/domain/reports/maps';
import type { Match, MatchState } from '@/domain/types';
import { playerName, teamName } from '@/features/scouting/labels';
import { useMatchStore } from '@/store/matchStore';
import { CourtMap } from './CourtMap';
import { HelpTip } from './HelpTip';
import { ExportButtons, FilterSelect, PrintHeader, Section } from './ReportControls';
import { ZoneBars } from './ZoneBars';
import { setOptions } from './setOptions';

export type MapSkill = 'S' | 'A';
const SKILL_OPTIONS: { value: MapSkill; label: string }[] = [
  { value: 'A', label: 'Ataque' },
  { value: 'S', label: 'Saque' },
];
const COLORS: Record<MapSkill, string> = { A: '#ef4444', S: '#0b74de' };

/** `fixed`: el mapa va dentro del PDF, con ese set y fundamento y sin controles. */
export function Maps({
  match,
  state,
  fixed,
}: {
  match: Match;
  state: MatchState;
  fixed?: { setNumber: number | null; skill: MapSkill };
}) {
  const [chosenSet, setSetNumber] = useState<number | null>(null);
  const [chosenSkill, setSkill] = useState<MapSkill>('A');
  const [chosenPlayer, setPlayerId] = useState<string | null>(null);
  const setNumber = fixed ? fixed.setNumber : chosenSet;
  const skill = fixed ? fixed.skill : chosenSkill;
  const playerId = fixed ? null : chosenPlayer;

  const actions = useMemo(
    () => filterActions(state.actions, { setNumber, rotation: null }),
    [state, setNumber],
  );
  const playerOptions = useMemo(() => {
    const ids = new Set(
      actions.filter((a) => a.event.skill === skill).map((a) => a.event.playerId),
    );
    return [...ids]
      .filter((id) => id !== null)
      .map((id) => ({ value: id, label: playerName(match, id) }));
  }, [actions, skill, match]);
  const activePlayer = playerOptions.some((o) => o.value === playerId) ? playerId : null;
  const map = useMemo(
    () => zoneMap(actions, { skill, playerId: activePlayer }),
    [actions, skill, activePlayer],
  );
  const distribution = useMemo(() => setterDistribution(actions), [actions]);
  const skillLabel = skill === 'A' ? 'Ataque' : 'Saque';
  const filterText = `${setNumber === null ? 'Todos los sets' : `Set ${setNumber}`} · ${skillLabel}${
    activePlayer === null ? '' : ` · ${playerName(match, activePlayer)}`
  }`;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 print:gap-2">
      <PrintHeader match={match} title="Mapas" filters={filterText} />
      {!fixed && (
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <div className="mr-auto">
            <PageTitle>Mapas</PageTitle>
            <p className="-mt-3 text-slate-600">
              {teamName(match)} vs {match.opponentName} · {match.date}
            </p>
          </div>
          <FilterSelect
            label="Set"
            value={setNumber}
            options={setOptions(state)}
            onChange={setSetNumber}
          />
          <FilterSelect
            label="Fundamento"
            allLabel={null}
            value={skill}
            options={SKILL_OPTIONS}
            onChange={(v) => setSkill(v ?? 'A')}
          />
          <FilterSelect
            label="Jugador"
            value={activePlayer}
            options={playerOptions}
            onChange={setPlayerId}
          />
          <ExportButtons />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem] print:grid-cols-[1fr_16rem]">
        <Section title={`${skillLabel}: destino y trayectorias`}>
          <div className="mb-2 grid grid-cols-2 text-center text-xs font-bold tracking-wider text-slate-500">
            <span>{teamName(match).toUpperCase()} (zona de inicio)</span>
            <span>{match.opponentName.toUpperCase()} (zona de destino)</span>
          </div>
          <CourtMap map={map} color={COLORS[skill]} />
          <p className="mt-2 text-sm text-slate-600" data-testid="map-summary">
            {map.total} {skill === 'A' ? 'ataques' : 'saques'} · {map.total - map.withoutZone} con
            zona de destino · {map.arrows.reduce((n, a) => n + a.count, 0)} con trayectoria completa
          </p>
          {map.total > 0 && map.withoutZone === map.total && (
            <p className="mt-1 text-sm text-slate-500">
              Para ver el mapa, marca las zonas después de cada saque o ataque (o agrégalas desde el editor de eventos).
            </p>
          )}
        </Section>
        <Section
          title="Distribución del armador"
          help={<HelpTip formula="setter" label="Distribución del armador" />}
        >
          <ZoneBars zones={distribution.all} />
        </Section>
      </div>
    </div>
  );
}

/** Pestaña Mapas (docs/03 §6). */
export function MapsPage() {
  const match = useMatchStore((s) => s.match);
  const state = useMatchStore((s) => s.state);
  if (match === null || state === null) {
    return (
      <>
        <PageTitle>Mapas</PageTitle>
        <Notice tone="info">No hay un partido en curso.</Notice>
        <ButtonLink to={ROUTES.home}>Ir al inicio</ButtonLink>
      </>
    );
  }
  return <Maps match={match} state={state} />;
}
