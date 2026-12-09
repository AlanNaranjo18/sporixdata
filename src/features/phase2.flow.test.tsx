import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import { ROUTES } from '@/app/routes';
import { loadMatch, MATCH_KEY, MATCH_LOAD_ERROR } from '@/storage/matchStorage';
import { ROSTER_KEY } from '@/storage/rosterStorage';
import { useMatchStore } from '@/store/matchStore';
import { ROSTER_LOAD_ERROR, useRosterStore } from '@/store/rosterStore';
import { REPLACE_MATCH_MESSAGE } from '@/features/match-setup/NewMatchPage';

const ROSTER = [
  { id: 'p1', number: 1, name: 'Ana', role: 'S' },
  { id: 'p2', number: 2, name: 'Bea', role: 'OH' },
  { id: 'p3', number: 3, name: 'Caro', role: 'MB' },
  { id: 'p4', number: 4, name: 'Dani', role: 'OPP' },
  { id: 'p5', number: 5, name: 'Eva', role: 'OH' },
  { id: 'p6', number: 6, name: 'Fer', role: 'MB' },
  { id: 'p10', number: 10, name: 'Lia', role: 'L' },
];

/** Simula una recarga: vuelve a leer todo de localStorage. */
function reload() {
  useRosterStore.getState().hydrate();
  useMatchStore.getState().hydrate();
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  reload();
});

describe('Plantilla', () => {
  it('agrega un jugador, valida número único y nombre obligatorio', async () => {
    const user = userEvent.setup();
    renderAt(ROUTES.roster);
    await user.type(screen.getByLabelText('Número'), '7');
    await user.type(screen.getByLabelText('Nombre'), 'Ana');
    await user.selectOptions(screen.getByLabelText('Rol'), 'Armador');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByRole('cell', { name: 'Ana' })).toBeInTheDocument();
    expect(screen.getByLabelText('Número')).toHaveFocus();

    await user.type(screen.getByLabelText('Número'), '7');
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByText('El número 7 ya está en la plantilla')).toBeInTheDocument();
    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
    // Con errores, lo escrito se conserva.
    expect(screen.getByLabelText('Número')).toHaveValue('7');

    reload();
    expect(useRosterStore.getState().players).toMatchObject([
      { number: 7, name: 'Ana', role: 'S' },
    ]);
  });

  it('edita y quita un jugador con confirmación', async () => {
    localStorage.setItem(ROSTER_KEY, JSON.stringify(ROSTER.slice(0, 2)));
    reload();
    const user = userEvent.setup();
    renderAt(ROUTES.roster);
    await user.click(screen.getByRole('button', { name: 'Editar a Ana' }));
    const nameInput = screen.getByDisplayValue('Ana');
    await user.clear(nameInput);
    await user.type(nameInput, 'Ana María');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByRole('cell', { name: 'Ana María' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quitar a Bea' }));
    const dialog = screen.getByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Quitar' }));
    expect(screen.queryByRole('cell', { name: 'Bea' })).not.toBeInTheDocument();
  });
});

describe('Flujo de la Fase 2', () => {
  it('plantilla → nuevo partido → alineación del set 1 → registro, y sobrevive a recargas', async () => {
    localStorage.setItem(ROSTER_KEY, JSON.stringify(ROSTER));
    reload();
    const user = userEvent.setup();
    const { unmount } = renderAt(ROUTES.home);

    await user.click(screen.getByRole('link', { name: 'Nuevo partido' }));
    await user.type(screen.getByLabelText('Rival'), 'Tigres');
    await user.type(screen.getByLabelText('Competencia (opcional)'), 'Liga');
    await user.click(screen.getByLabelText('21 puntos'));
    await user.click(screen.getByRole('button', { name: 'Crear partido' }));

    expect(screen.getByRole('heading', { name: 'Set 1' })).toBeInTheDocument();
    expect(useMatchStore.getState().match).toMatchObject({
      opponentName: 'Tigres',
      competition: 'Liga',
      setPoints: 21,
    });

    // Recarga en el paso de inicio de set: el partido sigue ahí.
    unmount();
    reload();
    const second = renderAt(ROUTES.setStart);

    const start = screen.getByRole('button', { name: 'Iniciar set 1' });
    expect(start).toBeDisabled();
    // El líbero viene preseleccionado por rol.
    expect(screen.getByRole('checkbox', { name: '#10 Lia' })).toBeChecked();

    for (const [pos, label] of [
      ['P1', '#1 Ana'],
      ['P2', '#2 Bea'],
      ['P3', '#3 Caro'],
      ['P4', '#4 Dani'],
      ['P5', '#5 Eva'],
      ['P6', '#6 Fer'],
    ] as const) {
      await user.selectOptions(screen.getByLabelText(pos), label);
    }
    // El armador se preselecciona por rol (S).
    expect(screen.getByLabelText('Armador')).toHaveValue('p1');
    await user.click(screen.getByRole('button', { name: 'Rival' }));
    expect(start).toBeEnabled();
    await user.click(start);

    expect(screen.getByRole('heading', { name: 'Registro en vivo' })).toBeInTheDocument();
    const state = useMatchStore.getState().state;
    expect(state?.currentSet?.setNumber).toBe(1);
    expect(state?.lineup).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
    expect(state?.servingSide).toBe('them');
    const saved = loadMatch();
    expect(saved.status === 'ok' && saved.value.events[0]).toMatchObject({
      type: 'setStart',
      setterId: 'p1',
      liberoIds: ['p10'],
    });

    // Recarga en el registro: sigue en el set 1.
    second.unmount();
    reload();
    renderAt(ROUTES.home);
    expect(screen.getByText(/Tigres .* Set 1: 0–0/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Continuar partido' }));
    expect(screen.getByLabelText('Marcador')).toHaveTextContent(/NOSOTROS.*0–0.*TIGRES.*SET 1/);
  });

  it('el set 2 propone la alineación del set anterior', async () => {
    localStorage.setItem(ROSTER_KEY, JSON.stringify(ROSTER));
    reload();
    const s = useMatchStore.getState();
    s.createMatch(
      {
        modality: 'indoor',
        teamName: '',
        opponentName: 'R',
        competition: '',
        date: '2026-12-08',
        setPoints: 25,
      },
      useRosterStore.getState().players,
    );
    s.addEvent({
      type: 'setStart',
      setNumber: 1,
      firstServe: 'us',
      lineup: ['p2', 'p3', 'p4', 'p5', 'p6', 'p1'],
      setterId: 'p1',
      liberoIds: [],
    });
    s.addEvent({ type: 'setEnd', reason: 'manual' });
    renderAt(ROUTES.setStart);
    expect(screen.getByRole('heading', { name: 'Set 2' })).toBeInTheDocument();
    expect(screen.getByLabelText('P1')).toHaveValue('p2');
    expect(screen.getByLabelText('P6')).toHaveValue('p1');
    expect(screen.getByLabelText('Armador')).toHaveValue('p1');
    expect(screen.getByRole('checkbox', { name: '#10 Lia' })).not.toBeChecked();
  });

  it('crear un partido nuevo pide confirmación si ya hay uno', async () => {
    localStorage.setItem(ROSTER_KEY, JSON.stringify(ROSTER));
    reload();
    useMatchStore.getState().createMatch(
      {
        modality: 'indoor',
        teamName: '',
        opponentName: 'Viejo',
        competition: '',
        date: '2026-12-01',
        setPoints: 25,
      },
      useRosterStore.getState().players,
    );
    const user = userEvent.setup();
    renderAt(ROUTES.newMatch);
    await user.type(screen.getByLabelText('Rival'), 'Nuevo');
    await user.click(screen.getByRole('button', { name: 'Crear partido' }));

    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText(REPLACE_MATCH_MESSAGE)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(useMatchStore.getState().match?.opponentName).toBe('Viejo');

    await user.click(screen.getByRole('button', { name: 'Crear partido' }));
    await user.click(screen.getByRole('button', { name: 'Borrar y crear' }));
    expect(useMatchStore.getState().match?.opponentName).toBe('Nuevo');
    expect(screen.getByRole('heading', { name: 'Set 1' })).toBeInTheDocument();
  });

  it('nombre de nuestro equipo: se propone el del partido anterior y reemplaza "Nosotros"', async () => {
    localStorage.setItem(ROSTER_KEY, JSON.stringify(ROSTER));
    reload();
    useMatchStore.getState().createMatch(
      {
        modality: 'indoor',
        teamName: 'Halcones',
        opponentName: 'Viejo',
        competition: '',
        date: '2026-12-01',
        setPoints: 25,
      },
      useRosterStore.getState().players,
    );
    const user = userEvent.setup();
    renderAt(ROUTES.newMatch);
    const team = screen.getByLabelText('Mi equipo (opcional)');
    expect(team).toHaveValue('Halcones');
    await user.clear(team);
    await user.type(team, '  Águilas Sub-18 ');
    await user.type(screen.getByLabelText('Rival'), 'Nuevo');
    await user.click(screen.getByRole('button', { name: 'Crear partido' }));
    await user.click(screen.getByRole('button', { name: 'Borrar y crear' }));
    expect(useMatchStore.getState().match?.teamName).toBe('Águilas Sub-18');
    expect(screen.getByRole('button', { name: 'Águilas Sub-18' })).toBeInTheDocument();
  });

  it('pide el rival y exige 6 jugadores en la plantilla', async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt(ROUTES.newMatch);
    expect(screen.getByText(/al menos 6 jugadores/)).toBeInTheDocument();
    unmount();

    localStorage.setItem(ROSTER_KEY, JSON.stringify(ROSTER));
    reload();
    renderAt(ROUTES.newMatch);
    await user.click(screen.getByRole('button', { name: 'Crear partido' }));
    expect(screen.getByText('Escribe el nombre del rival')).toBeInTheDocument();
    expect(useMatchStore.getState().match).toBeNull();
  });
});

describe('Datos corruptos', () => {
  it('con JSON corrupto la app no se rompe y muestra el aviso', async () => {
    localStorage.setItem(MATCH_KEY, '{"schemaVersion":1,"events":[');
    localStorage.setItem(ROSTER_KEY, '[{"id":1}]');
    reload();
    const user = userEvent.setup();
    renderAt(ROUTES.home);
    expect(screen.getByRole('heading', { name: 'Inicio' })).toBeInTheDocument();
    expect(screen.getByText(MATCH_LOAD_ERROR)).toBeInTheDocument();
    expect(screen.getByText(ROSTER_LOAD_ERROR)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Continuar partido' })).not.toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Cerrar aviso' })[0] ?? document.body);
    expect(screen.queryByText(MATCH_LOAD_ERROR)).not.toBeInTheDocument();
  });

  it('las pantallas sin partido ofrecen el camino de vuelta', () => {
    const { unmount } = renderAt(ROUTES.setStart);
    expect(screen.getByText('No hay un partido en curso.')).toBeInTheDocument();
    unmount();
    renderAt(ROUTES.scouting);
    expect(screen.getByText('No hay un partido en curso.')).toBeInTheDocument();
  });
});
