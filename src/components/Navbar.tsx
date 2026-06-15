import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../hooks/useSettings';
import { useTheme } from '../contexts/ThemeContext';
import { Menu, X, User, LogOut, LayoutDashboard, CreditCard, Settings, Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const { user, role, signOut, session } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const { settings } = useSettings();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [profile, setProfile] = useState<{ first_name?: string; last_name?: string } | null>(null);

  const isActive = (path: string) => location.pathname === path;
  const isGmailUser = user && user.email?.toLowerCase().endsWith('@gmail.com');

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    let isMounted = true;

    const fetchNavbarProfile = async (retries = 3, delay = 1000) => {
      try {
        const headers: HeadersInit = { 'Content-Type': 'application/json' };
        if (session?.access_token) {
          headers['Authorization'] = `Bearer ${session.access_token}`;
        } else {
          headers['x-bypass-auth'] = 'true';
          headers['x-user-id'] = user.id;
          headers['x-user-role'] = role || 'student';
        }

        const res = await fetch('/api/auth/me', { headers });
        if (isMounted && res.ok) {
          const data = await res.json();
          if (data.profile) {
            setProfile(data.profile);
          }
        } else if (!res.ok) {
          console.warn(`Navbar profile fetch received non-ok status: ${res.status}`);
        }
      } catch (err: any) {
        if (!isMounted) return;
        if (retries > 0) {
          console.warn(`[Navbar] Connection failed on profile fetch, retrying in ${delay}ms... (${retries} retries left):`, err?.message || err);
          setTimeout(() => {
            if (isMounted) {
              fetchNavbarProfile(retries - 1, delay * 1.5);
            }
          }, delay);
        } else {
          console.warn('[Navbar] Unable to retrieve user profile after retries:', err?.message || err);
        }
      }
    };

    fetchNavbarProfile();

    return () => {
      isMounted = false;
    };
  }, [user, role, session]);

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const getInitials = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase();
    }
    if (user?.email) {
      return user.email.slice(0, 2).toUpperCase();
    }
    return role === 'admin' ? 'AD' : 'ST';
  };

  const getFullName = () => {
    if (profile?.first_name && profile?.last_name) {
      return `${profile.first_name} ${profile.last_name}`;
    }
    return user?.email?.split('@')[0] || 'Utilisateur';
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-black-pure/90 backdrop-blur-lg border-b border-gold-primary/20 text-white shadow-[0_4px_30px_rgba(5,13,31,0.5)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2.5 text-xl font-bold font-display tracking-tight text-white focus:outline-none group">
              <img 
                src={settings?.logo_url || "https://i.postimg.cc/GpqsxvYb/IMG-1999.jpg"} 
                alt={`${settings?.site_name || 'Alpha PREFAC'} Logo`} 
                className="h-9 w-9 rounded-lg object-cover border border-gold-primary/35 shadow-[0_0_15px_rgba(212,175,55,0.15)] transition-all duration-300 group-hover:scale-105 group-hover:border-gold-primary/60"
                referrerPolicy="no-referrer"
              />
              {settings?.site_name ? (
                settings.site_name.toUpperCase().startsWith("ALPHA") ? (
                  <span className="font-display font-bold text-lg">
                    <span className="text-gold-primary">ALPHA</span>
                    <span className="text-white font-medium">{settings.site_name.substring(5)}</span>
                  </span>
                ) : (
                  <span className="text-gold-primary font-display font-bold text-lg">{settings.site_name}</span>
                )
              ) : (
                <span className="font-display font-bold text-lg">
                  <span className="text-gold-primary">ALPHA</span> <span className="text-white font-medium">PREFAC</span>
                </span>
              )}
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link 
              to="/" 
              className={`text-sm font-medium transition-all duration-300 transform hover:scale-[1.03] active:scale-95 relative py-1 hover:text-gold-primary ${isActive('/') ? 'text-gold-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold-primary after:rounded' : 'text-slate-300 after:absolute after:bottom-0 after:left-1/2 after:w-0 after:h-0.5 after:bg-gold-primary after:rounded after:transition-all after:duration-300 hover:after:w-full hover:after:left-0'}`}
            >
              {t('nav.home')}
            </Link>
            {isGmailUser && (
              <Link 
                to="/inscription" 
                className={`text-sm font-medium transition-all duration-300 transform hover:scale-[1.03] active:scale-95 relative py-1 hover:text-gold-primary ${isActive('/inscription') ? 'text-gold-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold-primary after:rounded hover:text-white' : 'text-slate-300 after:absolute after:bottom-0 after:left-1/2 after:w-0 after:h-0.5 after:bg-gold-primary after:rounded after:transition-all after:duration-300 hover:after:w-full hover:after:left-0'}`}
              >
                {t('nav.preinscription')}
              </Link>
            )}
            <Link 
              to="/events" 
              className={`text-sm font-medium transition-all duration-300 transform hover:scale-[1.03] active:scale-95 relative py-1 hover:text-gold-primary ${isActive('/events') ? 'text-gold-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold-primary after:rounded' : 'text-slate-300 after:absolute after:bottom-0 after:left-1/2 after:w-0 after:h-0.5 after:bg-gold-primary after:rounded after:transition-all after:duration-300 hover:after:w-full hover:after:left-0'}`}
            >
              {t('nav.events')}
            </Link>
            <Link 
              to="/blog" 
              className={`text-sm font-medium transition-all duration-300 transform hover:scale-[1.03] active:scale-95 relative py-1 hover:text-gold-primary ${isActive('/blog') ? 'text-gold-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold-primary after:rounded' : 'text-slate-300 after:absolute after:bottom-0 after:left-1/2 after:w-0 after:h-0.5 after:bg-gold-primary after:rounded after:transition-all after:duration-300 hover:after:w-full hover:after:left-0'}`}
            >
              {t('nav.blog')}
            </Link>
            <Link 
              to="/courses" 
              className={`text-sm font-medium transition-all duration-300 transform hover:scale-[1.03] active:scale-95 relative py-1 hover:text-gold-primary ${isActive('/courses') ? 'text-gold-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold-primary after:rounded' : 'text-slate-300 after:absolute after:bottom-0 after:left-1/2 after:w-0 after:h-0.5 after:bg-gold-primary after:rounded after:transition-all after:duration-300 hover:after:w-full hover:after:left-0'}`}
            >
              {t('nav.courses')}
            </Link>
            <Link 
              to="/contact" 
              className={`text-sm font-medium transition-all duration-300 transform hover:scale-[1.03] active:scale-95 relative py-1 hover:text-gold-primary ${isActive('/contact') ? 'text-gold-primary font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold-primary after:rounded' : 'text-slate-300 after:absolute after:bottom-0 after:left-1/2 after:w-0 after:h-0.5 after:bg-gold-primary after:rounded after:transition-all after:duration-300 hover:after:w-full hover:after:left-0'}`}
            >
              {t('nav.contact')}
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-4">
            <button
              onClick={toggleLanguage}
              className="px-3 py-1.5 rounded-full bg-blue-deep/80 border border-[#D4AF37]/20 hover:border-gold-primary hover:bg-blue-royal/45 text-[11px] text-slate-200 font-bold font-mono flex items-center space-x-1.5 focus:outline-none cursor-pointer transition-all duration-300 hover:scale-105 active:scale-95 hover:shadow-[0_0_15px_rgba(212,175,55,0.25)]"
              title={language === 'fr' ? 'Chanje an Kreyòl Ayisyen' : 'Passer en Français'}
              id="navbar-language-toggle"
            >
              <span className={language === 'fr' ? 'text-gold-primary font-black' : 'text-slate-400'}>FR</span>
              <span className="text-slate-600">|</span>
              <span className={language === 'ht' ? 'text-gold-primary font-black' : 'text-slate-400'}>KREYÒL</span>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 rounded-full bg-blue-deep/80 border border-[#D4AF37]/20 hover:border-gold-primary hover:bg-blue-royal/45 text-slate-200 focus:outline-none cursor-pointer transition-all duration-300 hover:scale-110 active:scale-95 hover:shadow-[0_0_15px_rgba(212,175,55,0.25)] flex items-center justify-center h-8 w-8"
              title={t('nav.theme_title')}
              id="navbar-theme-toggle"
            >
              {theme === 'dark' ? (
                <Sun className="h-4.5 w-4.5 text-gold-primary transition-all duration-300 rotate-0 hover:rotate-45" />
              ) : (
                <Moon className="h-4.5 w-4.5 text-gold-primary transition-all duration-300 rotate-0 hover:-rotate-12" />
              )}
            </button>

            {user ? (
              <div className="relative">
                {/* Trigger Button */}
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center space-x-2.5 p-1.5 pr-3 rounded-full hover:bg-blue-deep/60 border border-gold-primary/25 hover:border-gold-primary/60 transition-all focus:outline-none cursor-pointer"
                  id="navbar-user-dropdown-trigger"
                >
                  <div className="h-8 w-8 rounded-full bg-gradient-to-r from-gold-dark to-gold-primary flex items-center justify-center text-blue-deep font-bold font-display text-xs shadow-gold-btn">
                    {getInitials()}
                  </div>
                  <span className="text-sm font-medium text-slate-200 hidden lg:block max-w-[120px] truncate">
                    {getFullName()}
                  </span>
                  <svg
                    className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown Backdrop Click Handler */}
                {isDropdownOpen && (
                  <div
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setIsDropdownOpen(false)}
                  />
                )}

                {/* Dropdown Items Menu */}
                {isDropdownOpen && (
                  <div 
                    className="absolute right-0 mt-2.5 w-60 rounded-2xl bg-blue-deep border border-gold-primary/30 p-2 shadow-2xl z-50 animate-fade-in divide-y divide-slate-800/60 backdrop-blur-lg"
                    id="navbar-user-dropdown-menu"
                  >
                    {/* Header Part */}
                    <div className="px-3 py-2.5 flex flex-col pb-3">
                      <span className="text-[10px] font-mono text-gold-primary tracking-wider font-semibold uppercase">
                        {role === 'admin' ? t('nav.admin') : t('nav.student')}
                      </span>
                      <span className="text-sm font-bold text-white font-display truncate mt-0.5">
                        {getFullName()}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate mt-0.5 font-mono">
                        {user.email}
                      </span>
                    </div>

                    <div className="py-2.5 space-y-1">
                      {/* Dashboard Link */}
                      <Link
                        to={role === 'admin' ? '/admin/dashboard' : '/dashboard'}
                        onClick={() => setIsDropdownOpen(false)}
                        className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-xl text-xs sm:text-sm text-slate-300 hover:text-white hover:bg-blue-royal transition-colors font-medium"
                      >
                        <LayoutDashboard className="h-4 w-4 text-gold-primary" />
                        <span>{t('nav.dashboard')}</span>
                      </Link>

                      {/* Account/Profile Settings Links */}
                      {!role || role === 'student' ? (
                        <>
                          <Link
                            to="/dashboard"
                            state={{ tab: 'profile' }}
                            onClick={() => setIsDropdownOpen(false)}
                            className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-xl text-xs sm:text-sm text-slate-300 hover:text-white hover:bg-blue-royal transition-colors font-medium"
                          >
                            <User className="h-4 w-4 text-gold-primary" />
                            <span>{t('nav.profile')}</span>
                          </Link>
                          <Link
                            to="/dashboard"
                            state={{ tab: 'payments' }}
                            onClick={() => setIsDropdownOpen(false)}
                            className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-xl text-xs sm:text-sm text-slate-300 hover:text-white hover:bg-blue-royal transition-colors font-medium"
                          >
                            <CreditCard className="h-4 w-4 text-gold-primary" />
                            <span>{t('nav.payments')}</span>
                          </Link>
                        </>
                      ) : (
                        <Link
                          to="/admin/dashboard"
                          onClick={() => setIsDropdownOpen(false)}
                          className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-xl text-xs sm:text-sm text-slate-300 hover:text-white hover:bg-blue-royal transition-colors font-medium"
                        >
                          <Settings className="h-4 w-4 text-gold-primary" />
                          <span>{t('nav.console')}</span>
                        </Link>
                      )}
                    </div>

                    {/* Logout Button */}
                    <div className="pt-2">
                      <button
                        onClick={() => {
                          setIsDropdownOpen(false);
                          handleLogout();
                        }}
                        className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-xl text-xs sm:text-sm text-red-400 hover:bg-red-500/10 transition-colors text-left font-semibold"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-gold-light hover:text-white transition-all duration-300 hover:scale-105 active:scale-95"
                  id="navbar-login-btn"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-gold-gradient text-blue-deep transition-all duration-300 hover:scale-[1.05] active:scale-95 shadow-gold-btn hover:shadow-[0_0_20px_rgba(212,175,55,0.45)] hover:from-gold-primary hover:to-gold-dark"
                  id="navbar-signup-btn"
                >
                  {t('nav.signup')}
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-slate-400 hover:text-white hover:bg-[#1B3A8F]/40 focus:outline-none"
              id="navbar-mobile-toggle"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-black-pure/95 backdrop-blur-lg border-b border-gold-primary/20 px-2 pt-2 pb-4 space-y-1">
          <Link
            to="/"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium ${isActive('/') ? 'bg-blue-royal/40 text-gold-primary border-l-2 border-gold-primary' : 'text-slate-300 hover:bg-blue-royal/25 hover:text-white'}`}
          >
            {t('nav.home')}
          </Link>
          {isGmailUser && (
            <Link
              to="/inscription"
              onClick={() => setIsOpen(false)}
              className={`block px-3 py-2 rounded-md text-base font-medium ${isActive('/inscription') ? 'bg-blue-royal/40 text-gold-primary border-l-2 border-gold-primary' : 'text-slate-300 hover:bg-blue-royal/25 hover:text-white'}`}
            >
              {t('nav.preinscription')}
            </Link>
          )}
          <Link
            to="/events"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium ${isActive('/events') ? 'bg-blue-royal/40 text-gold-primary border-l-2 border-gold-primary' : 'text-slate-300 hover:bg-blue-royal/25 hover:text-white'}`}
          >
            {t('nav.events')}
          </Link>
          <Link
            to="/blog"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium ${isActive('/blog') ? 'bg-blue-royal/40 text-gold-primary border-l-2 border-gold-primary' : 'text-slate-300 hover:bg-blue-royal/25 hover:text-white'}`}
          >
            {t('nav.blog')}
          </Link>
          <Link
            to="/courses"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium ${isActive('/courses') ? 'bg-blue-royal/40 text-gold-primary border-l-2 border-gold-primary' : 'text-slate-300 hover:bg-blue-royal/25 hover:text-white'}`}
          >
            {t('nav.courses')}
          </Link>
          <Link
            to="/contact"
            onClick={() => setIsOpen(false)}
            className={`block px-3 py-2 rounded-md text-base font-medium ${isActive('/contact') ? 'bg-blue-royal/40 text-gold-primary border-l-2 border-gold-primary' : 'text-slate-300 hover:bg-blue-royal/25 hover:text-white'}`}
          >
            {t('nav.contact')}
          </Link>

          <div className="px-3 py-2.5 border-t border-slate-800/60 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">Langue / Lang</span>
            <button
              onClick={toggleLanguage}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-full text-slate-100 hover:text-white bg-blue-deep/80 border border-gold-primary/20 font-mono text-xs font-semibold hover:border-gold-primary transition-colors focus:outline-none"
              id="navbar-mobile-lang-toggle"
            >
              <span className={language === 'fr' ? 'text-gold-primary font-extrabold' : 'text-slate-400'}>FR</span>
              <span className="text-slate-600">|</span>
              <span className={language === 'ht' ? 'text-gold-primary font-extrabold' : 'text-slate-400'}>KREYÒL</span>
            </button>
          </div>

          <div className="px-3 py-2.5 border-t border-slate-800/60 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">
              {theme === 'dark' ? t('nav.theme_dark') : t('nav.theme_light')}
            </span>
            <button
              onClick={toggleTheme}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-full text-slate-100 hover:text-white bg-blue-deep/80 border border-gold-primary/20 font-mono text-xs font-semibold hover:border-gold-primary transition-colors focus:outline-none cursor-pointer"
              id="navbar-mobile-theme-toggle"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-gold-primary" />
                  <span>{t('nav.theme_light')}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-gold-primary" />
                  <span>{t('nav.theme_dark')}</span>
                </>
              )}
            </button>
          </div>

          <div className="pt-4 pb-2 border-t border-slate-800/60 px-3">
            {user ? (
              <div className="space-y-2">
                <div className="px-3 py-1.5 rounded-lg bg-black-pure border border-gold-primary/15 flex items-center space-x-3 mb-2">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-r from-gold-dark to-gold-primary flex items-center justify-center text-blue-deep font-bold font-display text-xs">
                    {getInitials()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-bold text-white truncate">{getFullName()}</span>
                    <span className="text-[10px] text-slate-400 font-mono truncate">{user.email}</span>
                  </div>
                </div>

                <Link
                  to={role === 'admin' ? '/admin/dashboard' : '/dashboard'}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-md text-base font-medium bg-blue-royal text-white hover:bg-blue-medium"
                >
                  <LayoutDashboard className="h-5 w-5 text-gold-primary" />
                  <span>{t('nav.dashboard')} ({role === 'admin' ? t('nav.admin') : t('nav.student')})</span>
                </Link>

                {!role || role === 'student' ? (
                  <>
                    <Link
                      to="/dashboard"
                      state={{ tab: 'profile' }}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:bg-blue-royal/40 hover:text-white"
                    >
                      <User className="h-5 w-5 text-gold-primary" />
                      <span>{t('nav.profile')}</span>
                    </Link>
                    <Link
                      to="/dashboard"
                      state={{ tab: 'payments' }}
                      onClick={() => setIsOpen(false)}
                      className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:bg-blue-royal/40 hover:text-white"
                    >
                      <CreditCard className="h-5 w-5 text-gold-primary" />
                      <span>{t('nav.payments')}</span>
                    </Link>
                  </>
                ) : null}

                <button
                  onClick={() => {
                    setIsOpen(false);
                    handleLogout();
                  }}
                  className="flex items-center space-x-2.5 w-full px-3 py-2 rounded-md text-base font-medium text-red-400 hover:bg-red-500/10"
                >
                  <LogOut className="h-5 w-5" />
                  <span>{t('nav.logout')}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="block text-center w-full px-3 py-2 rounded-md text-base font-medium text-slate-300 hover:bg-blue-royal/40"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setIsOpen(false)}
                  className="block text-center w-full px-4 py-2.5 rounded-xl text-base font-bold bg-gold-gradient text-blue-deep hover:from-gold-primary hover:to-gold-dark"
                >
                  {t('nav.signup')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
