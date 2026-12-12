import { act as reactAct, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import { ROUTES } from '@/app/routes';
import { SKILL_LABELS } from '@/domain/constants';
import type { Evaluation, Side, Skill } from '@/domain/types';
import { INDOOR_PLAYERS } from '@/domain/__tests__/helpers';
import { useMatchStore } from '@/store/matchStore';

const PLAYER_NAMES = new Map(INDOOR_PLAYERS.map((p) => [p.id, `#${p.number} ${p.name}`]));

function startMatch(firstServe: Side) {
  const s = useMatchStore.getState();
  s.createMatch(
    {
      modality: 'indoor',
      teamName: '',
      opponentName: 'Tigres',
      competition: '',
      date: '2026-12-08',
      setPoints: 25,
    },
    INDOOR_PLAYERS,
  );
  s.addEvent({
    type: 'setStart',
    setNumber: 1,
    firstServe,
    lineup: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'],
    setterId: 'n1',
    liberoIds: ['n10'],
  });
}

function renderScouting() {
  return render(
    <MemoryRouter initialEntries={[ROUTES.scouting]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

const state = () => useMatchStore.getState().state;
const playerButton = (id: string) =>
  screen.getByRole('button', { name: new RegExp(`^${PLAYER_NAMES.get(id) ?? id},`) });
const evalButton = (e: Evaluation) =>
  within(screen.getByRole('group', { name: 'Evaluación' })).getByRole('button', {
    name: new RegExp(`^\\${e} `),
  });
const skillButton = (s: Skill) =>
  within(screen.getByRole('group', { name: 'Fundamento' })).getByRole('button', {
    name: SKILL_LABELS[s],
  });

/** Las zonas se piden siempre tras saque y ataque; aquí se omiten (no cuentan como toques del registro). */
async function skipZones(user: UserEvent) {
  for (let i = 0; i < 2 && screen.queryByRole('button', { name: 'Omitir' }); i++)
    await user.click(screen.getByRole('button', { name: 'Omitir' }));
}

/** Registra una acción tocando solo lo necesario; devuelve el número de toques. */
async function tap(
  user: UserEvent,
  skill: Skill,
  playerId: string,
  evaluation: Evaluation,
): Promise<number> {
  await skipZones(user);
  let taps = 0;
  if (playerButton(playerId).getAttribute('aria-pressed') !== 'true') {
    await user.click(playerButton(playerId));
    taps++;
  }
  if (skillButton(skill).getAttribute('aria-pressed') !== 'true') {
    await user.click(skillButton(skill));
    taps++;
  }
  await user.click(evalButton(evaluation));
  return taps + 1;
}

const score = () => state()?.currentSet?.score;
const toolbarButton = (name: string) =>
  within(screen.getByRole('toolbar', { name: 'Acciones del partido' })).getByRole('button', {
    name,
  });

beforeEach(() => {
  localStorage.clear();
  useMatchStore.getState().hydrate();
});

describe('Registro desde la interfaz', () => {
  it('E2: sideout con rotación (firstServe rival)', async () => {
    startMatch('them');
    const user = userEvent.setup();
    renderScouting();
    await tap(user, 'R', 'n2', '-');
    await tap(user, 'E', 'n1', '-');
    await tap(user, 'A', 'n4', '#');
    expect(score()).toEqual({ us: 1, them: 0 });
    expect(state()?.lineup).toEqual(['n2', 'n3', 'n4', 'n5', 'n6', 'n1']);
    expect(state()?.server).toBe('n2');
    expect(state()?.rotation).toBe(6);
    expect(screen.getByTestId('score-us')).toHaveTextContent('1');
    expect(screen.getByTestId('rotation')).toHaveTextContent('Rotación P6');
    expect(screen.getByTestId('last-point')).toHaveTextContent(
      'Último punto: Nosotros: ataque (#4)',
    );
  });

  it('E4: nos bloquean', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    await tap(user, 'S', 'n1', '-');
    await tap(user, 'D', 'n5', '+');
    await tap(user, 'E', 'n1', '#');
    await tap(user, 'A', 'n4', '/');
    expect(score()).toEqual({ us: 0, them: 1 });
    expect(state()?.servingSide).toBe('them');
    expect(state()?.rallies[0]).toMatchObject({ winner: 'them', pointType: 'block' });
    expect(screen.getByTestId('last-point')).toHaveTextContent('Rival: bloqueo');
  });

  it('E10: el set de referencia da el marcador y la rotación esperados; una acción común lleva ≤ 3 toques', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    const rallies: [Skill, string, Evaluation][][] = [
      [
        ['S', 'n1', '-'],
        ['D', 'n6', '+'],
        ['E', 'n1', '#'],
        ['A', 'n4', '#'],
      ],
      [['S', 'n1', '=']],
      [
        ['R', 'n2', '#'],
        ['E', 'n1', '#'],
        ['A', 'n3', '#'],
      ],
      [
        ['S', 'n2', '+'],
        ['B', 'n4', '#'],
      ],
      [
        ['S', 'n2', '!'],
        ['D', 'n5', '-'],
        ['A', 'n2', '='],
      ],
      [
        ['R', 'n5', '+'],
        ['E', 'n1', '+'],
        ['A', 'n4', '/'],
      ],
      [
        ['R', 'n2', '-'],
        ['E', 'n1', '-'],
        ['A', 'n4', '+'],
        ['D', 'n6', '!'],
        ['E', 'n1', '#'],
        ['A', 'n3', '#'],
      ],
    ];
    const taps: number[] = [];
    for (const rally of rallies) {
      for (const [skill, player, evaluation] of rally)
        taps.push(await tap(user, skill, player, evaluation));
    }
    // R8: punto rival por ataque desde el menú.
    await user.click(screen.getByRole('button', { name: 'Elegir cómo ganó el punto el rival' }));
    await user.click(screen.getByRole('menuitem', { name: 'Punto rival: ataque' }));

    expect(Math.max(...taps)).toBeLessThanOrEqual(3);
    // Con las sugerencias, el saque del sacador y el armado del armador van con 1 toque.
    expect(taps.filter((t) => t === 1).length).toBeGreaterThanOrEqual(8);

    expect(score()).toEqual({ us: 4, them: 4 });
    expect(state()?.servingSide).toBe('them');
    expect(state()?.lineup).toEqual(['n3', 'n4', 'n5', 'n6', 'n1', 'n2']);
    expect(state()?.rotation).toBe(5);
    expect(state()?.diagnostics).toEqual([]);
    expect(state()?.rallies.map((r) => r.pointType)).toEqual([
      'attack',
      'ourError',
      'attack',
      'block',
      'ourError',
      'block',
      'attack',
      'attack',
    ]);
  });

  it('deshacer 10 veces y rehacer 10 veces devuelve el mismo estado', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    for (let i = 0; i < 5; i++) {
      await user.click(toolbarButton('Error rival'));
      await user.click(toolbarButton('Punto rival'));
    }
    const before = state();
    for (let i = 0; i < 10; i++)
      await user.click(screen.getByRole('button', { name: '↶ Deshacer' }));
    expect(score()).toEqual({ us: 0, them: 0 });
    for (let i = 0; i < 10; i++)
      await user.click(screen.getByRole('button', { name: '↷ Rehacer' }));
    expect(state()).toEqual(before);
    expect(screen.getByRole('button', { name: '↷ Rehacer' })).toBeDisabled();
  });

  it('atajos de teclado: F2, F3, Ctrl+Z, Ctrl+Shift+Z', async () => {
    startMatch('us');
    renderScouting();
    fireEvent.keyDown(window, { key: 'F2' });
    fireEvent.keyDown(window, { key: 'F3' });
    expect(score()).toEqual({ us: 1, them: 1 });
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(score()).toEqual({ us: 1, them: 0 });
    fireEvent.keyDown(window, { key: 'Z', ctrlKey: true, shiftKey: true });
    expect(score()).toEqual({ us: 1, them: 1 });
    expect(state()?.rallies[1]?.pointType).toBe('other');
  });

  it('código rápido: vista previa, Enter registra y error en rojo', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    const input = screen.getByLabelText('Código rápido');
    await user.type(input, '1sq+');
    expect(screen.getByText('#1 · Saque · Salto potencia · Positivo')).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(input).toHaveValue('');
    expect(state()?.actions[0]?.event).toMatchObject({
      playerId: 'n1',
      skill: 'S',
      kind: 'Q',
      evaluation: '+',
    });

    await user.type(input, '99A#');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('El número 99 no está en la plantilla')).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(state()?.actions).toHaveLength(1);

    await user.clear(input);
    await user.type(input, 'er{Enter}');
    expect(score()).toEqual({ us: 1, them: 0 });
    await user.type(input, 'u{Enter}');
    expect(score()).toEqual({ us: 0, them: 0 });
  });

  it('jugador desconocido y tipo opcional', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    await user.click(screen.getByRole('button', { name: 'Jugador desconocido' }));
    await user.click(screen.getByRole('button', { name: 'Salto flotado' }));
    await user.click(evalButton('+'));
    expect(state()?.actions[0]?.event).toMatchObject({ playerId: null, skill: 'S', kind: 'M' });
  });

  it('las evaluaciones no permitidas se deshabilitan y las etiquetas cambian', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    expect(evalButton('#')).toHaveAccessibleName('# Ace');
    await user.click(skillButton('E'));
    expect(evalButton('/')).toBeDisabled();
    expect(evalButton('#')).toHaveAccessibleName('# Perfecto');
  });

  it('zonas siempre activas: inicio en nuestra cancha y fin en la rival', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    await user.click(evalButton('+'));
    await user.click(screen.getByRole('button', { name: 'Zona 1 (nuestra cancha)' }));
    await user.click(screen.getByRole('button', { name: 'Zona 6 (cancha rival)' }));
    expect(state()?.actions[0]?.event).toMatchObject({ skill: 'S', startZone: 1, endZone: 6 });
    // Omitir la zona de inicio.
    await tap(user, 'S', 'n1', '!');
    await user.click(screen.getByRole('button', { name: 'Omitir' }));
    await user.click(screen.getByRole('button', { name: 'Omitir' }));
    expect(state()?.actions[1]?.event.startZone).toBeUndefined();
    // Otro fundamento cancela la zona pendiente del saque.
    await tap(user, 'S', 'n1', '+');
    expect(screen.getByText('Toca la zona de inicio en nuestra cancha')).toBeInTheDocument();
    await user.click(skillButton('D'));
    await user.click(evalButton('+'));
    expect(state()?.actions[3]?.event.skill).toBe('D');
    expect(screen.queryByText('Toca la zona de inicio en nuestra cancha')).not.toBeInTheDocument();
  });

  it('ataque rival: desde dónde atacó (cancha rival) y dónde cayó (nuestra cancha)', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    await user.click(screen.getByRole('button', { name: 'Elegir cómo ganó el punto el rival' }));
    await user.click(screen.getByRole('menuitem', { name: 'Punto rival: ataque' }));
    expect(screen.getByText('Ataque rival: toca desde dónde atacó')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zona 4 (cancha rival), Punta' }));
    expect(screen.getByText('Ataque rival: toca dónde cayó en nuestra cancha')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zona 5 (nuestra cancha)' }));
    const last = useMatchStore.getState().match?.events.at(-1);
    expect(last).toMatchObject({ type: 'opponentPoint', how: 'attack', startZone: 4, endZone: 5 });

    // Defensa fallada: mismo paso de zonas del ataque rival.
    await skipZones(user);
    await user.click(skillButton('D'));
    await user.click(evalButton('='));
    expect(screen.getByText('Ataque rival: toca desde dónde atacó')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Zona 2 (cancha rival), Opuesto' }));
    await user.click(screen.getByRole('button', { name: 'Zona 1 (nuestra cancha)' }));
    expect(state()?.actions.at(-1)?.event).toMatchObject({ skill: 'D', startZone: 2, endZone: 1 });

    // Punto rival de saque: no pide zonas.
    await user.click(screen.getByRole('button', { name: 'Elegir cómo ganó el punto el rival' }));
    await user.click(screen.getByRole('menuitem', { name: 'Punto rival: saque' }));
    expect(screen.queryByRole('button', { name: 'Omitir' })).not.toBeInTheDocument();
  });

  it('editar y borrar un evento desde el panel', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    await user.click(evalButton('#'));
    expect(score()).toEqual({ us: 1, them: 0 });
    await user.click(screen.getByRole('button', { name: /#1 Saque/ }));
    const dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Evaluación'), '= · Error');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(score()).toEqual({ us: 0, them: 1 });

    await user.click(screen.getByRole('button', { name: /#1 Saque/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }));
    expect(score()).toEqual({ us: 0, them: 0 });
  });

  it('cambio, líbero, tiempo, armador y correcciones', async () => {
    startMatch('them');
    const user = userEvent.setup();
    renderScouting();

    await user.click(screen.getByRole('button', { name: '⇄ Cambio' }));
    let dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Sale'), '#2 Dos');
    await user.selectOptions(within(dialog).getByLabelText('Entra'), '#8 Ocho');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar cambio' }));
    expect(state()?.lineup?.[1]).toBe('n8');
    expect(state()?.currentSet?.subsUsed).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Líbero' }));
    dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Reemplaza a'), '#6 Seis (P6)');
    await user.click(within(dialog).getByRole('button', { name: 'Registrar' }));
    expect(state()?.liberoOnCourt).toEqual({ liberoId: 'n10', replacedId: 'n6' });

    await user.click(screen.getByRole('button', { name: 'Líbero' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Sacar al líbero' }),
    );
    expect(state()?.liberoOnCourt).toBeNull();

    await user.click(screen.getByRole('button', { name: '✋ Tiempo' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Rival/ }));
    expect(state()?.currentSet?.timeoutsUsed).toEqual({ us: 0, them: 1 });

    await user.click(screen.getByRole('button', { name: 'Más ▾' }));
    await user.click(screen.getByRole('menuitem', { name: 'Cambiar armador' }));
    await user.selectOptions(
      within(screen.getByRole('dialog')).getByLabelText('Armador'),
      '#4 Cuatro',
    );
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Guardar' }));
    expect(state()?.setterId).toBe('n4');

    await user.click(screen.getByRole('button', { name: 'Más ▾' }));
    await user.click(screen.getByRole('menuitem', { name: 'Corregir marcador' }));
    dialog = screen.getByRole('dialog');
    const [us, them] = within(dialog).getAllByRole('textbox');
    if (!us || !them) throw new Error('faltan campos');
    await user.clear(us);
    await user.type(us, '10');
    await user.clear(them);
    await user.type(them, '8');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(score()).toEqual({ us: 10, them: 8 });

    await user.click(screen.getByRole('button', { name: 'Más ▾' }));
    await user.click(screen.getByRole('menuitem', { name: 'Corregir alineación o saque' }));
    dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByLabelText('Saca'), 'Nosotros');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(state()?.servingSide).toBe('us');
  });

  it('los avisos se muestran: warning discreto, error destacado', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    await tap(user, 'S', 'n2', '+');
    await skipZones(user);
    expect(screen.getByRole('status', { name: '' })).toBeDefined();
    expect(screen.getByText(/Saque de un jugador que no es el sacador/)).toBeInTheDocument();

    reactAct(() => {
      useMatchStore.getState().addEvent({ type: 'liberoOut', liberoId: 'n10' });
    });
    expect(screen.getByRole('alert')).toHaveTextContent('No se aplicó el último evento');
  });

  it('cierre de set automático, siguiente set y fin del partido', async () => {
    startMatch('us');
    const user = userEvent.setup();
    const view = renderScouting();
    reactAct(() => {
      useMatchStore.getState().addEvent({ type: 'scoreCorrection', us: 24, them: 20 });
    });
    await user.click(toolbarButton('Error rival'));
    expect(screen.getByRole('heading', { name: 'Set 1 para NOSOTROS 25–20' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Iniciar set 2' })).toHaveAttribute(
      'href',
      '/partido/set',
    );

    await user.click(screen.getByRole('button', { name: 'Deshacer el último punto' }));
    expect(screen.getByTestId('score-us')).toHaveTextContent('24');
    view.unmount();

    // Partido terminado.
    const s = useMatchStore.getState();
    for (let n = 1; n <= 3; n++) {
      if (n > 1) {
        s.addEvent({
          type: 'setStart',
          setNumber: n,
          firstServe: 'us',
          lineup: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'],
          setterId: 'n1',
        });
      }
      s.addEvent({ type: 'scoreCorrection', us: 24, them: 0 });
      s.addEvent({ type: 'opponentError' });
    }
    renderScouting();
    expect(
      screen.getByRole('heading', { name: /Partido terminado: gana NOSOTROS 3–0/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver reporte' })).toBeInTheDocument();
  });

  it('cerrar set a mano pide confirmación', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    await user.click(toolbarButton('Error rival'));
    await user.click(screen.getByRole('button', { name: 'Más ▾' }));
    await user.click(screen.getByRole('menuitem', { name: 'Cerrar set' }));
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cerrar set' }),
    );
    expect(state()?.sets[0]).toMatchObject({ finished: true, winner: 'us' });
    expect(screen.getByRole('heading', { name: 'Set 1 para NOSOTROS 1–0' })).toBeInTheDocument();
  });
});

describe('Celular en horizontal (diseño compacto)', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-height: 520px'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('el código rápido y los eventos se abren con el botón "Eventos"', async () => {
    startMatch('us');
    const user = userEvent.setup();
    renderScouting();
    expect(screen.queryByLabelText('Código rápido')).not.toBeInTheDocument();
    await user.click(evalButton('#'));
    expect(score()).toEqual({ us: 1, them: 0 });
    await user.click(screen.getByRole('button', { name: 'Eventos' }));
    const panel = screen.getByRole('dialog', { name: 'Eventos y código rápido' });
    expect(within(panel).getByLabelText('Código rápido')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: /#1 Saque/ })).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: 'Cerrar ✕' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
