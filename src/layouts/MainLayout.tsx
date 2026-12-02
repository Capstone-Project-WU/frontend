import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sheet, SheetContent } from '@/src/components/ui/sheet';
import { AppSidebar } from '@/src/components/layout/AppSidebar';
import { AppHeader } from '@/src/components/layout/AppHeader';
import { cn } from '@/src/lib/utils';

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#1E293B] print:bg-white">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block print:hidden shrink-0 sticky top-0 h-screen overflow-hidden transition-[width] duration-200 ease-out',
          collapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        <AppSidebar collapsed={collapsed} />
      </aside>

      {/* Mobile Drawer Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-[270px] h-full overflow-hidden" showCloseButton={false}>
          <AppSidebar
            collapsed={false}
            mobileOpen={mobileOpen}
            onMobileClose={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        <div className="print:hidden">
          <AppHeader
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            onOpenMobileMenu={() => setMobileOpen(true)}
          />
        </div>
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto print:p-0 print:max-w-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
