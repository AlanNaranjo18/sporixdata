import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '@/app/AppRoutes';
import { ROUTES } from '@/app/routes';

const cases: [string, string][] = [
  [ROUTES.home, 'Inicio'],
  [ROUTES.roster, 'Plantilla'],
  [ROUTES.newMatch, 'Nuevo partido'],
  [ROUTES.setStart, 'Inicio de set'],
  [ROUTES.scouting, 'Registro en vivo'],
  [ROUTES.report, 'Estadísticas'],
  [ROUTES.maps, 'Mapas'],
];

describe('rutas', () => {
  it.each(cases)('%s muestra su título y el logo', (path, title) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByTestId('brand-logo')).toBeInTheDocument();
    expect(screen.getByText('SporixData')).toBeInTheDocument();
    expect(document.title).toBe(`${title} · SporixData`);
  });

  it('una ruta desconocida lleva al inicio', () => {
    render(
      <MemoryRouter initialEntries={['/no-existe']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Inicio' })).toBeInTheDocument();
  });
});

describe('botón Volver', () => {
  it('no está en el inicio; desde la plantilla lleva al inicio', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('button', { name: 'Volver' })).not.toBeInTheDocument();
    unmount();
    render(
      <MemoryRouter initialEntries={['/plantilla']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Inicio' })).toBeInTheDocument();
  });
});
