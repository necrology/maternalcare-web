import Sidebar from './Sidebar';
import Header from './Header';
import AuthGuard from './AuthGuard';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex h-screen bg-slate-50">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 py-6 lg:py-7">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
