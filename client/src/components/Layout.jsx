import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Button } from './Button';
import { Moon, Sun, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/dashboard';
    if (user.role === 'admin') return '/admin/dashboard';
    if (user.role === 'doctor') return '/doctor/dashboard';
    return '/patient/dashboard';
  };

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to={getDashboardPath()} className="flex items-center space-x-2">
                <span className="text-2xl font-bold text-primary">HealthAI</span>
              </Link>
            </div>

            <div className="hidden md:flex items-center space-x-4">
              {user && (
                <>
                  <Link to={getDashboardPath()} className="text-sm font-medium hover:text-primary">
                    Dashboard
                  </Link>
                  {user.role === 'patient' && (
                    <>
                      <Link to="/patient/appointments" className="text-sm font-medium hover:text-primary">
                        Appointments
                      </Link>
                      <Link to="/patient/symptom-checker" className="text-sm font-medium hover:text-primary">
                        Symptom Checker
                      </Link>
                      <Link to="/patient/reports" className="text-sm font-medium hover:text-primary">
                        Reports
                      </Link>
                      <Link to="/patient/analyses" className="text-sm font-medium hover:text-primary">
                        Analyses
                      </Link>
                      <Link to="/patient/profile" className="text-sm font-medium hover:text-primary">
                        Profile
                      </Link>
                    </>
                  )}
                  {user.role === 'doctor' && (
                    <>
                      <Link to="/doctor/patients" className="text-sm font-medium hover:text-primary">
                        Patients
                      </Link>
                      <Link to="/doctor/appointments" className="text-sm font-medium hover:text-primary">
                        Appointments
                      </Link>
                      <Link to="/doctor/ai-reports" className="text-sm font-medium hover:text-primary">
                        AI Reports
                      </Link>
                    </>
                  )}
                  {user.role === 'admin' && (
                    <>
                      <Link to="/admin/users" className="text-sm font-medium hover:text-primary">
                        Users
                      </Link>
                      <Link to="/admin/appointments" className="text-sm font-medium hover:text-primary">
                        Appointments
                      </Link>
                      <Link to="/admin/analytics" className="text-sm font-medium hover:text-primary">
                        Analytics
                      </Link>
                      <Link to="/admin/ai-analyses" className="text-sm font-medium hover:text-primary">
                        AI Analyses
                      </Link>
                    </>
                  )}
                </>
              )}
              <Button variant="ghost" size="icon" onClick={toggleDarkMode}>
                {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </Button>
              {user && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm">{user.name}</span>
                  <Button variant="ghost" size="icon" onClick={handleLogout}>
                    <LogOut className="h-5 w-5" />
                  </Button>
                </div>
              )}
            </div>

            <div className="md:hidden flex items-center">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
              </Button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div 
            className="md:hidden border-t" 
            role="navigation" 
            aria-label="Mobile navigation menu"
          >
            <div className="px-2 pt-2 pb-3 space-y-1">
              {user && (
                <>
                  <Link 
                    to={getDashboardPath()} 
                    className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                  {user.role === 'patient' && (
                    <>
                      <Link 
                        to="/patient/appointments" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Appointments
                      </Link>
                      <Link 
                        to="/patient/symptom-checker" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Symptom Checker
                      </Link>
                      <Link 
                        to="/patient/reports" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Reports
                      </Link>
                      <Link 
                        to="/patient/analyses" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Analyses
                      </Link>
                      <Link 
                        to="/patient/profile" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Profile
                      </Link>
                    </>
                  )}
                  {user.role === 'doctor' && (
                    <>
                      <Link 
                        to="/doctor/patients" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Patients
                      </Link>
                      <Link 
                        to="/doctor/appointments" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Appointments
                      </Link>
                      <Link 
                        to="/doctor/ai-reports" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        AI Reports
                      </Link>
                    </>
                  )}
                  {user.role === 'admin' && (
                    <>
                      <Link 
                        to="/admin/users" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Users
                      </Link>
                      <Link 
                        to="/admin/appointments" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Appointments
                      </Link>
                      <Link 
                        to="/admin/analytics" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        Analytics
                      </Link>
                      <Link 
                        to="/admin/ai-analyses" 
                        className="block px-3 py-3 min-h-[44px] text-base font-medium rounded-md hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        AI Analyses
                      </Link>
                    </>
                  )}
                  <div className="border-t pt-2 mt-2">
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      Signed in as {user.name}
                    </div>
                    <Button 
                      variant="ghost" 
                      onClick={handleLogout} 
                      className="w-full justify-start min-h-[44px]"
                      aria-label="Logout from account"
                    >
                      <LogOut className="h-5 w-5 mr-2" aria-hidden="true" />
                      Logout
                    </Button>
                  </div>
                  <div className="px-3 py-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={toggleDarkMode}
                      className="w-full justify-start min-h-[44px]"
                      aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                    >
                      {darkMode ? <Sun className="h-5 w-5 mr-2" aria-hidden="true" /> : <Moon className="h-5 w-5 mr-2" aria-hidden="true" />}
                      {darkMode ? 'Light Mode' : 'Dark Mode'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
};

