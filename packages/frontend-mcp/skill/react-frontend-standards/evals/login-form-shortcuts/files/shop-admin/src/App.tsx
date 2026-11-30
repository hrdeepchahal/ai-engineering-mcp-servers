import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { ROUTES } from '@/constants/routes.constants';

const HomePage = lazy(() => import('@/pages/Home'));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path={ROUTES.HOME} element={<HomePage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
