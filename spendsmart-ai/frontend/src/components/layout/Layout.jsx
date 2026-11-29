import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  History, 
  BarChart3, 
  Bot, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  Plus,
  Gift
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Layout = ({ children, onOpenQuickAdd }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { name: 'Transactions', icon: History, path: '/transactions' },
    { name: 'Analytics', icon: BarChart3, path: '/analytics' },
    { name: 'AI Advisor', icon: Bot, path: '/ai-advisor' },
    { name: 'Rewards', icon: Gift, path: '/rewards' },
    { name: 'Settings & Goals', icon: Settings, path: '/settings' },
  ];

  const handleNav = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-darkbg text-white flex flex-col md:flex-row font-sans">
      
      {/* --- DESKTOP SIDEBAR --- */}
      <aside className="hidden md:flex flex-col w-64 bg-cardbg border-r border-bordergrey p-6 flex-shrink-0">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-accent to-infoBlue flex items-center justify-center shadow-lg shadow-accent/20">
            <span className="font-extrabold text-xl tracking-tight text-white">S</span>
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none tracking-wide bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">SpendSmart</h1>
            <span className="text-[10px] text-accent font-semibold uppercase tracking-widest">AI Engine</span>
          </div>
        </div>

        {/* User Card */}
        {user && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-darkbg/50 border border-bordergrey/40 mb-6">
            <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center border border-accent/30 text-accent font-bold">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate leading-tight">{user.name}</p>
              <p className="text-xs text-textgrey truncate">Indian Student</p>
            </div>
          </div>
        )}

        {/* Navigation Menu */}
        <nav className="flex-1 space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                onClick={() => handleNav(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-accent text-white shadow-lg shadow-accent/20' 
                    : 'text-textgrey hover:text-white hover:bg-bordergrey/30'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-textgrey'}`} />
                {item.name}
              </button>
            );
          })}
        </nav>

        {/* Quick Add Floating Trigger */}
        <button
          onClick={onOpenQuickAdd}
          className="mt-4 mb-6 w-full py-3 bg-gradient-to-r from-successGreen to-infoBlue hover:opacity-95 text-darkbg font-bold rounded-xl text-sm shadow-md flex items-center justify-center gap-2 transition-all duration-200"
        >
          <Plus className="h-4 w-4" />
          Add Spend / Income
        </button>

        {/* Footer actions */}
        <div className="border-t border-bordergrey/50 pt-4">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-dangerRed hover:bg-dangerRed/5 rounded-xl transition-all duration-200"
          >
            <LogOut className="h-5 w-5 text-dangerRed" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* --- MOBILE HEADER & MENU --- */}
      <header className="md:hidden flex items-center justify-between px-6 py-4 bg-cardbg border-b border-bordergrey z-30 sticky top-0">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-accent to-infoBlue flex items-center justify-center">
            <span className="font-bold text-sm text-white">S</span>
          </div>
          <h1 className="font-bold text-md text-white tracking-wide">SpendSmart</h1>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Quick Add Button */}
          <button 
            onClick={onOpenQuickAdd}
            className="p-2 bg-accent rounded-lg text-white"
          >
            <Plus className="h-4 w-4" />
          </button>
          
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1 text-white hover:text-accent"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[65px] bg-darkbg/95 backdrop-blur-md z-20 flex flex-col p-6 animate-in fade-in slide-in-from-top duration-200">
          <nav className="space-y-2 flex-1">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <button
                  key={item.name}
                  onClick={() => handleNav(item.path)}
                  className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl text-md font-semibold transition-all ${
                    isActive 
                      ? 'bg-accent text-white shadow-md' 
                      : 'text-textgrey hover:bg-bordergrey/20'
                  }`}
                >
                  <Icon className="h-6 w-6" />
                  {item.name}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => {
              logout();
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-center gap-3 py-4 text-md font-bold text-dangerRed bg-dangerRed/10 border border-dangerRed/20 rounded-xl mb-8"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      )}

      {/* --- CONTENT CONTAINER --- */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto max-w-7xl mx-auto w-full flex flex-col gap-6">
        {localStorage.getItem('spendsmart_is_guest') === 'true' && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <div>
                <p className="text-xs font-bold text-amber-500">Explore Mode Active</p>
                <p className="text-[11px] text-textgrey mt-0.5">You are viewing the app as a guest. Your changes are saved to a temporary session.</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="text-xs bg-amber-500 hover:bg-amber-600 text-darkbg font-bold px-4 py-2 rounded-xl transition-all duration-200"
            >
              Sign In / Sign Up
            </button>
          </div>
        )}
        <div className="flex-1">
          {children}
        </div>
      </main>
      
    </div>
  );
};

export default Layout;
