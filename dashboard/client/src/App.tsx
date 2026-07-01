import { useState } from 'react';
import { MainLayout }          from '@/components/layout/MainLayout';
import { DashboardPage }       from '@/pages/DashboardPage';
import { LiveDetectionPage }   from '@/pages/LiveDetectionPage';
import { VideoDetectionPage }  from '@/pages/VideoDetectionPage';
import type { Page } from '@/types';

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');

  return (
    <MainLayout page={page} onPageChange={setPage}>
      {page === 'dashboard'       && <DashboardPage />}
      {page === 'live-detection'  && <LiveDetectionPage />}
      {page === 'video-detection' && <VideoDetectionPage />}
    </MainLayout>
  );
}
