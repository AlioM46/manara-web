import { Home, LogOut, Package, Wallet } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { cn } from '../../lib/cn';

const navItems = [
  { path: '/courses', label: 'الرئيسية', icon: Home },
  { path: '/packages', label: 'الباقات', icon: Package },
  { path: '/wallet', label: 'المحفظة', icon: Wallet },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();

  if (location.pathname === '/' || !isAuthenticated) {
    return null;
  }

  return (
    <nav className="sticky bottom-0 w-full bg-white/95 backdrop-blur-md border-t border-gray-100 px-8 py-3 pb-8 flex justify-between items-center z-50 shadow-[0_-4px_24px_rgba(0,0,0,0.04)]">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        const Icon = item.icon;

        return (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              'flex flex-col items-center gap-1 transition-all duration-300',
              isActive ? 'text-brand-purple scale-110' : 'text-gray-400 hover:text-gray-600',
            )}
          >
            <div
              className={cn(
                'p-2 rounded-xl transition-colors',
                isActive ? 'bg-brand-purple/10' : 'bg-transparent',
              )}
            >
              <Icon className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-medium">{item.label}</span>
          </Link>
        );
      })}

      <button
        onClick={async () => {
          await logout();
          navigate('/', { replace: true });
        }}
        className="flex flex-col items-center gap-1 transition-all duration-300 text-red-500 hover:text-red-600"
      >
        <div className="p-2 rounded-xl transition-colors bg-red-50">
          <LogOut className="w-6 h-6" />
        </div>
        <span className="text-[10px] font-medium">خروج</span>
      </button>
    </nav>
  );
}
