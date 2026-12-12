import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import { ROUTES } from '@/app/routes';
import { e10Events } from '@/domain/__tests__/fixtures';
import { act, INDOOR_PLAYERS, pr } from '@/domain/__tests__/helpers';
import type { MatchEvent } from '@/domain/types';
import { saveFile, shareMode } from '@/lib/saveFile';
import { useMatchStore } from '@/store/matchStore';

vi.mock('@/lib/saveFile', () => ({
  saveFile: vi.fn(() => Promise.resolve(true)),
  shareMode: vi.fn(() => false),
  loadDataUrl: vi.fn(() => Promise.resolve(null)),
}));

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

function seed(events: MatchEvent[]) {
  const s = useMatchStore.getState();
  s.createMatch(
    {
      modality: 'indoor',
      teamName: '',
      opponentName: 'Tigres',
      competition: 'Liga',
      date: '2026-12-08',
      setPoints: 25,
    },
    INDOOR_PLAYERS,
  );
  s.addEvent({
    type: 'setStart',
    setNumber: 1,
    firstServe: 'us',
    lineup: ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'],
    setterId: 'n1',
    liberoIds: ['n10'],
  });
  for (const e of events) {
    const { id: _id, ts: _ts, ...rest } = e;
    s.addEvent(rest);
  }
}

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );

beforeEach(() => {
  localStorage.clear();
  useMatchStore.getState().hydrate();
});

describe('Estadísticas', () => {
  it('sin partido', () => {
    renderAt(ROUTES.report);
    expect(screen.getByText('No hay un partido en curso.')).toBeInTheDocument();
  });

  it('los números de E10 aparecen tal cual', () => {
    seed(e10Events());
    renderAt(ROUTES.report);
    expect(screen.getByTestId('card-recPos')).toHaveTextContent('67 %');
    expect(screen.getByTestId('card-attackEff')).toHaveTextContent('0,17');
    expect(screen.getByTestId('card-serveEff')).toHaveTextContent('-0,25');
    expect(screen.getByTestId('card-errors')).toHaveTextContent('3');
    expect(screen.getByTestId('sideout')).toHaveTextContent('2/3 (67 %)');
    expect(screen.getByTestId('break')).toHaveTextContent('2/5 (40 %)');

    const players = screen.getByRole('region', { name: 'Jugadores' });
    const row = (name: string) => within(players).getByRole('rowheader', { name }).closest('tr');
    const cells = (name: string) =>
      [...(row(name)?.querySelectorAll('td') ?? [])].map((td) => td.textContent);
    // Ataque n4: tot 3, err 0, bloq 1, pts 1, kill 33 %, ef 0,00; bloqueo 1; puntos 2; errores 1; balance +1.
    expect(cells('#4 Cuatro').slice(8)).toEqual([
      '3',
      '0',
      '1',
      '1',
      '33 %',
      '0,00',
      '1',
      '0',
      '0',
      '2',
      '1',
      '+1',
    ]);
    // Recepción n2: tot 2, pos 50 %, perf 50 %.
    expect(cells('#2 Dos').slice(4, 8)).toEqual(['2', '0', '50 %', '50 %']);
    expect(cells('#3 Tres').slice(12, 14)).toEqual(['100 %', '1,00']);
    expect(cells('#1 Uno').slice(0, 4)).toEqual(['2', '1', '0', '-0,50']);
    expect(cells('Equipo').slice(0, 8)).toEqual(['4', '1', '0', '-0,25', '3', '0', '67 %', '33 %']);
    expect(cells('Equipo').slice(8, 14)).toEqual(['6', '1', '1', '3', '50 %', '0,17']);

    const origin = screen.getByRole('region', { name: 'Origen de los puntos' });
    const originRow = (name: string) =>
      [
        ...(within(origin).getByRole('rowheader', { name }).closest('tr')?.querySelectorAll('td') ??
          []),
      ].map((td) => td.textContent);
    expect(originRow('ataque')).toEqual(['3', '1']);
    expect(originRow('bloqueo')).toEqual(['1', '1']);
    expect(originRow('error nuestro')).toEqual(['0', '2']);

    const rot = screen.getByRole('region', { name: 'Rotaciones' });
    expect(within(rot).getByRole('rowheader', { name: 'P1' }).closest('tr')).toHaveTextContent(
      'P11/1 (100 %)1/2 (50 %)',
    );
    expect(within(rot).getByRole('rowheader', { name: 'P5' }).closest('tr')).toHaveTextContent(
      'P50/0 (—)0/1 (0 %)',
    );

    const phase = screen.getByRole('region', { name: 'Ataque por fase' });
    expect(
      within(phase).getByRole('rowheader', { name: 'K1 (sideout)' }).closest('tr'),
    ).toHaveTextContent('K1 (sideout)310133 %0,00');
    expect(
      within(phase).getByRole('rowheader', { name: 'K2 (transición)' }).closest('tr'),
    ).toHaveTextContent('K2 (transición)321067 %0,33');
    const rec = screen.getByRole('region', { name: 'Ataque K1 según la recepción' });
    expect(
      within(rec)
        .getByRole('rowheader', { name: /regular/ })
        .closest('tr'),
    ).toHaveTextContent('Recepción regular (!)0000——');
    expect(screen.getByText('Set 1: 4–4')).toBeInTheDocument();
  });

  it('filtro por rotación y por set; ordenar; ayuda con la fórmula', async () => {
    seed(e10Events());
    const user = userEvent.setup();
    renderAt(ROUTES.report);
    await user.selectOptions(screen.getByLabelText(/Rotación/), 'P6');
    expect(screen.getByTestId('sideout')).toHaveTextContent('1/2 (50 %)');
    expect(screen.getByTestId('break')).toHaveTextContent('1/2 (50 %)');
    await user.selectOptions(screen.getByLabelText(/Rotación/), 'Todas');
    await user.selectOptions(screen.getByLabelText(/^Set/), 'Set 1');
    expect(screen.getByTestId('sideout')).toHaveTextContent('2/3 (67 %)');

    const players = screen.getByRole('region', { name: 'Jugadores' });
    const order = () =>
      within(players)
        .getAllByRole('rowheader')
        .map((h) => h.textContent);
    await user.click(within(players).getByRole('button', { name: 'Ordenar por Balance' }));
    expect(order()[0]).toBe('#3 Tres');
    await user.click(within(players).getByRole('button', { name: 'Ordenar por Balance' }));
    expect(order()[0]).toBe('#1 Uno');
    await user.click(within(players).getByRole('button', { name: 'Ordenar por Balance' }));
    expect(order()[0]).toBe('#1 Uno');
    expect(order()[1]).toBe('#2 Dos');

    await user.click(screen.getByRole('button', { name: 'Fórmula: Ataque' }));
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Eficiencia de ataque = (# − = − /) / total de ataques',
    );
  });

  it('apartado PDF: elegir secciones y descargar el archivo con el nombre del partido', async () => {
    const user = userEvent.setup();
    seed(e10Events());
    renderAt(ROUTES.report);
    expect(screen.queryByRole('button', { name: /CSV/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: '⬇ Descargar PDF' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Reporte en PDF' })).toBeInTheDocument();
    expect(screen.getByTestId('pdf-stats')).toBeInTheDocument();
    expect(screen.getByTestId('pdf-attack')).toBeInTheDocument();
    expect(screen.getByTestId('pdf-serve')).toBeInTheDocument();
    expect(screen.getByTestId('pdf-rival')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /Mapa de saque/ }));
    expect(screen.queryByTestId('pdf-serve')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '⬇ Descargar PDF' }));
    expect(await screen.findByText('PDF listo.')).toBeInTheDocument();
    expect(saveFile).toHaveBeenCalledOnce();
    const [blob, filename] = vi.mocked(saveFile).mock.calls[0] ?? [];
    expect(blob?.type).toBe('application/pdf');
    expect(filename).toMatch(/^sporixdata-\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.pdf$/);

    // Celular: primero se genera y Compartir se abre con un segundo toque.
    vi.mocked(shareMode).mockReturnValue(true);
    vi.mocked(saveFile).mockClear();
    await user.click(screen.getByRole('button', { name: '⬇ Descargar PDF' }));
    const share = await screen.findByRole('button', { name: '📤 Guardar o compartir PDF' });
    expect(saveFile).not.toHaveBeenCalled();
    await user.click(share);
    expect(await screen.findByText('PDF listo.')).toBeInTheDocument();
    expect(saveFile).toHaveBeenCalledOnce();
    vi.mocked(shareMode).mockReturnValue(false);

    await user.click(screen.getByRole('checkbox', { name: /Estadísticas/ }));
    await user.click(screen.getByRole('checkbox', { name: /Mapa de ataque/ }));
    await user.click(screen.getByRole('checkbox', { name: /Ataques del rival/ }));
    expect(screen.getByRole('button', { name: '⬇ Descargar PDF' })).toBeDisabled();
    expect(screen.getByText('Elige al menos una sección.')).toBeInTheDocument();
  });

  it('PDF sin partido', () => {
    renderAt(ROUTES.pdf);
    expect(screen.getByText('No hay un partido en curso.')).toBeInTheDocument();
  });
});

describe('Mapas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mapa de calor por fundamento y jugador; distribución del armador', async () => {
    seed([
      act('S', 'n1', '+', { startZone: 1, endZone: 5 }),
      act('D', 'n6', '+'),
      act('E', 'n1', '#'),
      act('A', 'n4', '#', { startZone: 4, endZone: 5 }),
      act('S', 'n1', '-', { startZone: 1, endZone: 6 }),
      act('D', 'n5', '+'),
      act('A', 'n3', '+', { startZone: 3, endZone: 1 }),
      act('D', 'n6', '+'),
      act('A', 'n4', '#', { startZone: 4, endZone: 5 }),
    ]);
    const user = userEvent.setup();
    renderAt(ROUTES.maps);
    const heat = (z: number) => screen.getByTestId(`heat-${z}`).getAttribute('data-count');
    expect(heat(5)).toBe('2');
    expect(heat(1)).toBe('1');
    expect(screen.getByTestId('map-summary')).toHaveTextContent(
      '3 ataques · 3 con zona de destino · 3 con trayectoria completa',
    );
    const dist = screen.getByRole('region', { name: 'Distribución del armador' });
    expect(dist).toHaveTextContent('Zona 467 % (2)');

    await user.selectOptions(screen.getByLabelText(/Jugador/), '#3 Tres');
    expect(heat(5)).toBe('0');
    expect(heat(1)).toBe('1');

    await user.selectOptions(screen.getByLabelText(/Fundamento/), 'Saque');
    expect(heat(5)).toBe('1');
    expect(heat(6)).toBe('1');
    expect(screen.getByRole('img', { name: /zona 5: 1, zona 6: 1/ })).toBeInTheDocument();
  });

  it('ataque rival: calor en nuestra cancha y atacante del rival', async () => {
    seed([
      pr('attack', { startZone: 4, endZone: 5 }),
      act('D', 'n5', '=', { startZone: 4, endZone: 5 }),
      pr('attack', { startZone: 2, endZone: 1 }),
      pr('serve'),
    ]);
    const user = userEvent.setup();
    renderAt(ROUTES.maps);
    await user.selectOptions(screen.getByLabelText(/Fundamento/), 'Ataque rival');
    expect(screen.queryByLabelText(/Jugador/)).not.toBeInTheDocument();
    expect(screen.getByTestId('heat-5')).toHaveAttribute('data-count', '2');
    expect(screen.getByTestId('heat-1')).toHaveAttribute('data-count', '1');
    expect(
      screen.getByRole('img', { name: /Dónde nos atacaron en nuestra cancha/ }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('map-summary')).toHaveTextContent(
      '3 ataques del rival con punto · 3 con zona de caída · 3 con trayectoria completa',
    );
    const who = screen.getByRole('region', { name: 'Atacante del rival' });
    expect(who).toHaveTextContent('Punta (Z4)67 % (2)');
    expect(who).toHaveTextContent('Opuesto (Z2)33 % (1)');
  });

  it('sin zonas sugiere marcarlas; sin partido avisa', async () => {
    seed([act('S', 'n1', '+')]);
    const user = userEvent.setup();
    const view = renderAt(ROUTES.maps);
    await user.selectOptions(screen.getByLabelText(/Fundamento/), 'Saque');
    expect(screen.getByText(/Para ver el mapa, marca las zonas/)).toBeInTheDocument();
    view.unmount();
    useMatchStore.getState().discardMatch();
    renderAt(ROUTES.maps);
    expect(screen.getByText('No hay un partido en curso.')).toBeInTheDocument();
  });
});

describe('Jugadores', () => {
  it('rendimiento por set y en el partido; elegir otro jugador', async () => {
    const user = userEvent.setup();
    seed(e10Events());
    renderAt(ROUTES.players);
    expect(screen.getByRole('heading', { level: 1, name: 'Jugadores' })).toBeInTheDocument();
    // Por defecto, el que más puntos hizo.
    const picker = screen.getByRole('group', { name: 'Elegir jugador' });
    const pressed = within(picker)
      .getAllByRole('button')
      .find((b) => b.getAttribute('aria-pressed') === 'true');
    expect(pressed).toBeDefined();

    await user.click(within(picker).getByRole('button', { name: /Cuatro/ }));
    const hero = screen.getByRole('region', { name: /Resumen de #4/ });
    expect(hero).toHaveTextContent('Opuesto');
    const table = screen.getByRole('region', { name: /Por set y en el partido/ });
    expect(within(table).getByRole('rowheader', { name: /Set 1/ })).toBeInTheDocument();
    expect(within(table).getByRole('rowheader', { name: 'Partido' })).toBeInTheDocument();
  });

  it('sin partido', () => {
    renderAt(ROUTES.players);
    expect(screen.getByText('No hay un partido en curso.')).toBeInTheDocument();
  });
});
