import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { BottomNav } from './components/layout/BottomNav';
import { RequireAuth } from './components/routing/RequireAuth';
import { AuthProvider } from './features/auth/AuthContext';
import { CartPage } from './pages/CartPage';
import { CoursesPage } from './pages/CoursesPage';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PackagesPage } from './pages/PackagesPage';
import { RechargePage } from './pages/RechargePage';
import { SubjectSelectionPage } from './pages/SubjectSelectionPage';
import { WalletPage } from './pages/WalletPage';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center sm:p-8">
          <div
            className="w-full max-w-md bg-bg-main h-screen relative overflow-x-hidden selection:bg-brand-purple/20 sm:border-2 sm:border-gray-900 sm:rounded-[48px] sm:shadow-2xl flex flex-col"
            dir="rtl"
          >
            <div className="flex-1 overflow-y-auto">
              <Routes>
                <Route path="/" element={<LoginPage />} />
                <Route element={<RequireAuth />}>
                  <Route path="/courses" element={<CoursesPage />} />
                  <Route path="/packages" element={<PackagesPage />} />
                  <Route path="/wallet" element={<WalletPage />} />
                  <Route path="/recharge" element={<RechargePage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/select-subjects" element={<SubjectSelectionPage />} />
                  <Route path="/more" element={<div className="p-10 text-center text-gray-400">صفحة المزيد قيد التطوير</div>} />
                </Route>
              </Routes>
            </div>
            <BottomNav />
          </div>
        </div>
      </Router>
    </AuthProvider>
  );
}
