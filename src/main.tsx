import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './lib/auth.tsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { installGlobalChunkRecoveryListeners } from './lib/chunkRecovery'

// Canonical apex domain redirect enforcement (www -> non-www)
if (typeof window !== 'undefined' && window.location.hostname === 'www.hotelesdevenezuela.com') {
  window.location.replace('https://hotelesdevenezuela.com' + window.location.pathname + window.location.search + window.location.hash);
}

// Limpia `_nocache`, purga Service Workers heredados y escucha `vite:preloadError` sin bucles
installGlobalChunkRecoveryListeners();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)

