import { EmptyState } from '@/components/EmptyState';
import { Download, LoaderCircle, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { PageTitle } from '@/components/PageTitle';
import type { Match, MatchState } from '@/domain/types';
import { pdfFilename } from '@/export/filename';
import type { PdfPart } from '@/export/pdf/buildReportPdf';
import { loadDataUrl, saveFile, shareMode } from '@/lib/saveFile';
import { useMatchStore } from '@/store/matchStore';
import { Maps } from './MapsPage';
import { PlayerPerformanceView } from './PlayersPage';
import { FilterSelect, PrintHeader } from './ReportControls';
import { Report } from './ReportPage';
import { setOptions } from './setOptions';
import { teamName } from '@/features/scouting/labels';

type Part = PdfPart;
const PARTS: { key: Part; label: string; hint: string }[] = [
  {
    key: 'stats',
    label: 'Estadísticas',
    hint: 'Tarjetas, marcador, rotaciones, jugadores y gráficas',
  },
  { key: 'attack', label: 'Mapa de ataque', hint: 'Mapa de calor, trayectorias y distribución' },
  { key: 'serve', label: 'Mapa de saque', hint: 'Mapa de calor y trayectorias del saque' },
  {
    key: 'rival',
    label: 'Ataques del rival',
    hint: 'Dónde nos hacen punto atacando y quién ataca',
  },
  {
    key: 'players',
    label: 'Rendimiento por jugador',
    hint: 'Una página por jugador con acciones: por set y en el partido',
  },
];

type Status =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'ready'; blob: Blob; filename: string }
  | { kind: 'done' }
  | { kind: 'error' };

/** Genera el PDF en la app (funciona también desde el ícono de inicio del iPhone). */
async function buildPdf(
  match: Match,
  state: MatchState,
  parts: Part[],
  setNumber: number | null,
): Promise<Blob> {
  const [{ buildReportPdf }, logo] = await Promise.all([
    import('@/export/pdf/buildReportPdf'),
    loadDataUrl(`${import.meta.env.BASE_URL}logo.png`),
  ]);
  return buildReportPdf(match, state, { parts, setNumber, logo });
}

/** Una página por jugador con al menos una acción (siempre el partido completo). */
function AllPlayers({ match, state }: { match: Match; state: MatchState }) {
  const withActions = new Set(state.actions.map((a) => a.event.playerId));
  const players = [...match.players]
    .filter((p) => withActions.has(p.id))
    .sort((a, b) => a.number - b.number);
  return (
    <div className="flex flex-col gap-6 print:gap-0">
      {players.map((p, i) => (
        <div key={p.id} className={i > 0 ? 'break-before-page' : ''}>
          <PrintHeader
            match={match}
            title="Rendimiento por jugador"
            filters={`#${p.number} ${p.name}`}
          />
          <PlayerPerformanceView state={state} player={p} />
        </div>
      ))}
    </div>
  );
}

function PdfReport({ match, state }: { match: Match; state: MatchState }) {
  const [setNumber, setSetNumber] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [parts, setParts] = useState<Record<Part, boolean>>({
    stats: true,
    attack: true,
    serve: true,
    rival: true,
    players: false,
  });
  const chosen = PARTS.filter((p) => parts[p.key]).map((p) => p.key);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4">
      <section className="card flex flex-col gap-4 p-5 print:hidden" aria-label="Opciones del PDF">
        <div>
          <PageTitle>Reporte en PDF</PageTitle>
          <p className="-mt-3 text-slate-600">
            {teamName(match)} vs {match.opponentName} · {match.date}
          </p>
        </div>
        <fieldset className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <legend className="mb-2 text-sm font-semibold text-brand-ink/80">Qué incluir</legend>
          {PARTS.map((p) => (
            <label
              key={p.key}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 transition ${
                parts[p.key]
                  ? 'border-brand-sky bg-brand-sky/10'
                  : 'border-slate-200 bg-white hover:border-brand-sky/50'
              }`}
            >
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 accent-brand-blue"
                checked={parts[p.key]}
                onChange={(e) => setParts({ ...parts, [p.key]: e.target.checked })}
              />
              <span>
                <span className="block font-semibold text-brand-ink">{p.label}</span>
                <span className="text-sm text-slate-600">{p.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          <FilterSelect
            label="Set"
            value={setNumber}
            options={setOptions(state)}
            onChange={setSetNumber}
          />
          <div className="ml-auto flex flex-wrap justify-end gap-3">
            <Button
              variant={status.kind === 'ready' ? 'secondary' : 'primary'}
              className="px-6"
              disabled={chosen.length === 0 || status.kind === 'busy'}
              onClick={() => {
                setStatus({ kind: 'busy' });
                const filename = `${pdfFilename(match)}.pdf`;
                buildPdf(match, state, chosen, setNumber)
                  .then(async (blob) => {
                    // Celular: Compartir necesita un toque nuevo; computador: se descarga ya.
                    if (shareMode()) setStatus({ kind: 'ready', blob, filename });
                    else setStatus({ kind: (await saveFile(blob, filename)) ? 'done' : 'idle' });
                  })
                  .catch(() => setStatus({ kind: 'error' }));
              }}
            >
              {status.kind === 'busy' ? (
                <>
                  <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
                  Generando PDF…
                </>
              ) : (
                <>
                  <Download aria-hidden="true" className="size-5" />
                  Descargar PDF
                </>
              )}
            </Button>
            {status.kind === 'ready' && (
              <Button
                className="px-6"
                onClick={() => {
                  const { blob, filename } = status;
                  saveFile(blob, filename).then(
                    (saved) => setStatus(saved ? { kind: 'done' } : status),
                    () => setStatus({ kind: 'error' }),
                  );
                }}
              >
                <Share2 aria-hidden="true" className="size-5" />
                Guardar o compartir PDF
              </Button>
            )}
          </div>
        </div>
        <p className="text-sm text-slate-500">
          El archivo sale en A4 horizontal, con el logo y una sección por página. En el celular,
          cuando esté generado, toca <strong>Guardar o compartir PDF</strong> y elige{' '}
          <strong>Guardar en Archivos</strong>, WhatsApp o correo.
        </p>
        <div aria-live="polite">
          {status.kind === 'ready' && (
            <p className="text-sm font-semibold text-brand-blue">
              PDF generado. Toca “Guardar o compartir PDF”.
            </p>
          )}
          {status.kind === 'done' && (
            <p className="text-sm font-semibold text-green-700">PDF listo.</p>
          )}
          {status.kind === 'error' && (
            <p className="text-sm font-semibold text-red-700">
              No se pudo generar el PDF. Inténtalo de nuevo.
            </p>
          )}
        </div>
        {chosen.length === 0 && (
          <p className="text-sm font-semibold text-red-700">Elige al menos una sección.</p>
        )}
      </section>

      {chosen.length > 0 && (
        <p className="text-xs font-bold tracking-[0.18em] text-slate-500 uppercase print:hidden">
          Vista previa
        </p>
      )}
      {chosen.map((part, i) => (
        <div
          key={part}
          data-testid={`pdf-${part}`}
          className={
            i > 0
              ? 'break-before-page border-t-2 border-dashed border-slate-300 pt-4 print:border-0 print:pt-0'
              : ''
          }
        >
          {part === 'players' ? (
            <AllPlayers match={match} state={state} />
          ) : part === 'stats' ? (
            <Report match={match} state={state} fixedSet={setNumber} />
          ) : (
            <Maps
              match={match}
              state={state}
              fixed={{
                setNumber,
                skill: part === 'attack' ? 'A' : part === 'serve' ? 'S' : 'rival',
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/** Apartado "PDF": junta estadísticas y mapas en un solo documento para guardar como PDF. */
export function PdfPage() {
  const match = useMatchStore((s) => s.match);
  const state = useMatchStore((s) => s.state);
  if (match === null || state === null) {
    return (
      <>
        <PageTitle>Reporte en PDF</PageTitle>
        <EmptyState
          text="No hay un partido en curso."
          hint="Crea un partido nuevo o continúa el guardado desde el inicio."
          home
        />
      </>
    );
  }
  return <PdfReport match={match} state={state} />;
}
