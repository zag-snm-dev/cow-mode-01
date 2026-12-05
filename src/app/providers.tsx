import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const defaultQueryClient = new QueryClient()

type AppProvidersProps = {
  children: ReactNode
  /** テストでは、再試行しない QueryClient を渡す */
  queryClient?: QueryClient
}

export function AppProviders({ children, queryClient = defaultQueryClient }: AppProvidersProps) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
