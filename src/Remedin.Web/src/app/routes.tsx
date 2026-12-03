import { createBrowserRouter } from 'react-router-dom'

import { SearchPage } from '@/features/medicine-search/pages/SearchPage'

import { AppLayout } from './layout/AppLayout'
import { ErrorPage } from './layout/ErrorPage'
import { NotFoundPage } from './layout/NotFoundPage'

// A página inicial vai no pacote principal; as demais são baixadas na primeira visita a cada uma.
export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppLayout,
    ErrorBoundary: ErrorPage,
    children: [
      { index: true, Component: SearchPage, ErrorBoundary: ErrorPage },
      {
        path: 'medicamento/:registrationNumber',
        lazy: async () => ({
          Component: (await import('@/features/medicine-detail/pages/MedicineDetailPage'))
            .MedicineDetailPage,
        }),
        ErrorBoundary: ErrorPage,
      },
      {
        path: 'finalidades',
        lazy: async () => ({
          Component: (await import('@/features/medicine-purposes/pages/PurposeListPage'))
            .PurposeListPage,
        }),
        ErrorBoundary: ErrorPage,
      },
      {
        path: 'finalidades/:code',
        lazy: async () => ({
          Component: (await import('@/features/medicine-purposes/pages/PurposeMedicinesPage'))
            .PurposeMedicinesPage,
        }),
        ErrorBoundary: ErrorPage,
      },
      {
        path: 'favoritos',
        lazy: async () => ({
          Component: (await import('@/features/favorites/pages/FavoritesPage')).FavoritesPage,
        }),
        ErrorBoundary: ErrorPage,
      },
      {
        path: 'admin',
        lazy: async () => ({
          Component: (await import('@/features/admin/pages/AdminPage')).AdminPage,
        }),
        ErrorBoundary: ErrorPage,
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
