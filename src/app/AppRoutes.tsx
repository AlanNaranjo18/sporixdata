import { Navigate, Route, Routes } from 'react-router';
import { Layout } from '@/app/Layout';
import { ROUTES } from '@/app/routes';
import { HomePage } from '@/features/home/HomePage';
import { RosterPage } from '@/features/roster/RosterPage';
import { NewMatchPage } from '@/features/match-setup/NewMatchPage';
import { SetStartPage } from '@/features/match-setup/SetStartPage';
import { ScoutingPage } from '@/features/scouting/ScoutingPage';
import { PdfPage } from '@/features/report/PdfPage';
import { PlayersPage } from '@/features/report/PlayersPage';
import { MapsPage } from '@/features/report/MapsPage';
import { ReportPage } from '@/features/report/ReportPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path={ROUTES.home} element={<HomePage />} />
        <Route path={ROUTES.roster} element={<RosterPage />} />
        <Route path={ROUTES.newMatch} element={<NewMatchPage />} />
        <Route path={ROUTES.setStart} element={<SetStartPage />} />
        <Route path={ROUTES.scouting} element={<ScoutingPage />} />
        <Route path={ROUTES.report} element={<ReportPage />} />
        <Route path={ROUTES.maps} element={<MapsPage />} />
        <Route path={ROUTES.players} element={<PlayersPage />} />
        <Route path={ROUTES.pdf} element={<PdfPage />} />
        <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
      </Route>
    </Routes>
  );
}
