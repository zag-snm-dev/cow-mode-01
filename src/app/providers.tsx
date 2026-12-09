import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// 再試行は 1 回(既定の 3 回だと、エラーの表示まで 7 秒ほどかかる)
const defaultQueryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
})

type AppProvidersProps = {
  children: ReactNode
  /** テストでは、再試行しない QueryClient を渡す */
  queryClient?: QueryClient
}

export function AppProviders({ children, queryClient = defaultQueryClient }: AppProvidersProps) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
