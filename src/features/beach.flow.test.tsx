import { act as reactAct, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import { ROUTES } from '@/app/routes';
import type { Evaluation, Skill } from '@/domain/types';
import { ROSTER_KEY } from '@/storage/rosterStorage';
import { useMatchStore } from '@/store/matchStore';
import { useRosterStore } from '@/store/rosterStore';

const ROSTER = [
  { id: 'p1', number: 1, name: 'Ana', role: 'S' },
  { id: 'p2', number: 2, name: 'Bea', role: 'OH' },
  { id: 'p5', number: 5, name: 'Eva', role: 'OH' },
];

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(ROSTER_KEY, JSON.stringify(ROSTER));
  useRosterStore.getState().hydrate();
  useMatchStore.getState().hydrate();
});

const state = () => useMatchStore.getState().state;

async function createBeachMatch(user: UserEvent) {
  renderAt(ROUTES.newMatch);
  await user.click(screen.getByRole('radio', { name: 'Playa' }));
  await user.type(screen.getByLabelText('Rival'), 'Delfines');
  await user.click(screen.getByRole('button', { name: 'Crear partido' }));
  expect(screen.getByText('Elige los dos jugadores de la pareja')).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('Jugador 1'), '#2 Bea');
  await user.selectOptions(screen.getByLabelText('Jugador 2'), '#5 Eva');
  await user.click(screen.getByRole('button', { name: 'Crear partido' }));
}

/** Las zonas se piden siempre tras saque y ataque; aquí se omiten (no cuentan como toques del registro). */
async function skipZones(user: UserEvent) {
  for (let i = 0; i < 2 && screen.queryByRole('button', { name: 'Omitir' }); i++)
    await user.click(screen.getByRole('button', { name: 'Omitir' }));
}

async function tap(user: UserEvent, skill: Skill, player: string, e: Evaluation) {
  await skipZones(user);
  const chip = screen.getByRole('button', { name: new RegExp(`^${player}`) });
  if (chip.getAttribute('aria-pressed') !== 'true') await user.click(chip);
  const skills = within(screen.getByRole('group', { name: 'Fundamento' }));
  const skillButton = skills.getAllByRole('button').find((b) => b.textContent?.startsWith(skill));
  if (skillButton && skillButton.getAttribute('aria-pressed') !== 'true')
    await user.click(skillButton);
  await user.click(
    within(screen.getByRole('group', { name: 'Evaluación' })).getByRole('button', {
      name: new RegExp(`^\\${e} `),
    }),
  );
}

describe('Playa desde la interfaz', () => {
  it('partido nuevo con la pareja, inicio de set y E13 registrado a toques', async () => {
    const user = userEvent.setup();
    await createBeachMatch(user);
    const match = useMatchStore.getState().match;
    expect(match?.modality).toBe('beach');
    expect(match?.setPoints).toBe(21);
    expect(match?.players.map((p) => p.id)).toEqual(['p2', 'p5']);

    expect(screen.getByText('Pareja: #2 Bea y #5 Eva')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '#2 Bea' }));
    await user.click(screen.getByRole('button', { name: 'Nosotros' }));
    await user.click(screen.getByRole('button', { name: 'Iniciar set 1' }));
    expect(state()?.servingOrder).toEqual(['p2', 'p5']);

    // Registro: 2 jugadores, sin Cambio ni Líbero.
    expect(screen.getByRole('button', { name: '#2 Bea, saca' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '#5 Eva' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '⇄ Cambio' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Líbero' })).not.toBeInTheDocument();
    expect(screen.getByTestId('server')).toHaveTextContent('Saca #2 Bea');

    // E13: S n2 #, S n2 =, R n5 #, E n2 +, A n5 #, S n5 =, ER.
    await tap(user, 'S', '#2 Bea', '#');
    await tap(user, 'S', '#2 Bea', '=');
    await tap(user, 'R', '#5 Eva', '#');
    // Sugerencia de playa: el armado queda para la compañera de quien recibió.
    expect(screen.getByRole('button', { name: '#2 Bea' })).toHaveAttribute('aria-pressed', 'true');
    await tap(user, 'E', '#2 Bea', '+');
    await tap(user, 'A', '#5 Eva', '#');
    expect(screen.getByTestId('server')).toHaveTextContent('Saca #5 Eva');
    await tap(user, 'S', '#5 Eva', '=');
    await user.click(
      within(screen.getByRole('toolbar', { name: 'Acciones del partido' })).getByRole('button', {
        name: 'Error rival',
      }),
    );
    expect(state()?.currentSet?.score).toEqual({ us: 3, them: 2 });
    expect(state()?.server).toBe('p2');
    expect(state()?.diagnostics).toEqual([]);
  });

  it('aviso grande de cambio de cancha y tiempo técnico; se cierra con un toque', async () => {
    const user = userEvent.setup();
    await createBeachMatch(user);
    await user.click(screen.getByRole('button', { name: '#2 Bea' }));
    await user.click(screen.getByRole('button', { name: 'Rival' }));
    await user.click(screen.getByRole('button', { name: 'Iniciar set 1' }));
    reactAct(() => {
      useMatchStore.getState().addEvent({ type: 'scoreCorrection', us: 10, them: 10 });
    });
    await user.click(
      within(screen.getByRole('toolbar', { name: 'Acciones del partido' })).getByRole('button', {
        name: 'Error rival',
      }),
    );
    const notice = screen.getByRole('button', { name: /Tiempo técnico y Cambio de cancha/ });
    expect(notice).toHaveTextContent('11–10');
    await user.click(notice);
    expect(screen.queryByRole('button', { name: /Cambio de cancha/ })).not.toBeInTheDocument();
    // El rival sacaba: al ganar el saque empieza el primero del orden.
    expect(screen.getByTestId('server')).toHaveTextContent('Saca #2 Bea');

    // Corregir el orden de saque.
    await user.click(screen.getByRole('button', { name: 'Más ▾' }));
    expect(screen.queryByRole('menuitem', { name: 'Cambiar armador' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: 'Corregir orden de saque' }));
    const dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Saca primero en la pareja'), '#5 Eva');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(state()?.servingOrder).toEqual(['p5', 'p2']);
  });

  it('reporte de playa: sacadores en lugar de rotaciones', async () => {
    const user = userEvent.setup();
    await createBeachMatch(user);
    await user.click(screen.getByRole('button', { name: '#2 Bea' }));
    await user.click(screen.getByRole('button', { name: 'Nosotros' }));
    await user.click(screen.getByRole('button', { name: 'Iniciar set 1' }));
    const s = useMatchStore.getState();
    reactAct(() => {
      for (const e of [
        { skill: 'S', playerId: 'p2', evaluation: '#' },
        { skill: 'S', playerId: 'p2', evaluation: '=' },
        { skill: 'R', playerId: 'p5', evaluation: '#' },
        { skill: 'E', playerId: 'p2', evaluation: '+' },
        { skill: 'A', playerId: 'p5', evaluation: '#' },
        { skill: 'S', playerId: 'p5', evaluation: '=' },
      ] as const) {
        s.addEvent({ type: 'action', ...e });
      }
      s.addEvent({ type: 'opponentError' });
    });
    await user.click(screen.getByRole('link', { name: 'Estadísticas' }));
    expect(screen.queryByRole('region', { name: 'Rotaciones' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Rotación/)).not.toBeInTheDocument();
    const servers = screen.getByRole('region', { name: 'Sacadores' });
    expect(
      within(servers).getByRole('rowheader', { name: '#2 Bea' }).closest('tr'),
    ).toHaveTextContent('1/2 (50 %)');
    expect(
      within(servers).getByRole('rowheader', { name: '#5 Eva' }).closest('tr'),
    ).toHaveTextContent('0/1 (0 %)');
    expect(screen.getByTestId('sideout')).toHaveTextContent('2/2 (100 %)');
  });

  it('con menos de 6 jugadores, piso queda deshabilitado pero playa no', async () => {
    const user = userEvent.setup();
    renderAt(ROUTES.newMatch);
    expect(screen.getByRole('button', { name: 'Crear partido' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('al menos 6 jugadores');
    await user.click(screen.getByRole('radio', { name: 'Playa' }));
    expect(screen.getByRole('button', { name: 'Crear partido' })).toBeEnabled();
    expect(screen.getByText(/sets a 21 y el 3\.º a 15/)).toBeInTheDocument();
  });
});
