import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/src/components/ui/tooltip';
import { queryClient } from '@/src/services/api';
import { AppProvider } from '@/src/hooks/useAuth';
import { AcademicStoreProvider } from '@/src/hooks/useAcademicStore';
import { AppRouter } from '@/src/routes/AppRouter';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppProvider>
          <AcademicStoreProvider>
            <BrowserRouter>
              <AppRouter />
            </BrowserRouter>
          </AcademicStoreProvider>
        </AppProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
