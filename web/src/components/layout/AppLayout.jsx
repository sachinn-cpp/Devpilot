import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileBarChart2,
  FileSearch,
  FileText,
  Gauge,
  GitBranch,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  MessageSquareCode,
  Search,
  Settings,
  Sparkles,
  Terminal,
  User,
  X
} from 'lucide-react';
import { api } from '../../api/client.js';

export const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/resume', label: 'Resume Analyzer', icon: FileText },
  { to: '/job-matcher', label: 'Job Matcher', icon: FileSearch },
  { to: '/github', label: 'GitHub Auditor', icon: GitBranch },
  { to: '/readiness', label: 'Career Readiness', icon: Gauge },
  { to: '/roadmap', label: 'Learning Roadmap', icon: MapIcon },
  { to: '/interview', label: 'Mock Interview', icon: MessageSquareCode },
  { to: '/coach', label: 'AI Career Coach', icon: Sparkles },
  { to: '/jobs', label: 'Job Tracker', icon: Briefcase },
  { to: '/dsa', label: 'DSA Tracker', icon: Code2 },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export function AppLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState(null);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const refreshHeaderMeta = async () => {
    try {
      const data = await api.getDashboard();
      setProfile(data.profile || null);
      setNotifications(data.notifications || []);
    } catch {
      // Silent fallback if API temporarily unavailable
    }
  };

  useEffect(() => {
    refreshHeaderMeta();
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.search(trimmed);
        setSearchResults(res);
        setSearchOpen(true);
      } catch {
        setSearchResults(null);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const matchingNavItems = searchQuery.trim()
    ? NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : [];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#111827] border-r border-white/[0.07]">
      {/* Brand */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-white/[0.07] shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="h-8 w-8 rounded-lg bg-[#8B5CF6]/15 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6] shrink-0">
            <Terminal className="h-4 w-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="truncate">
              <div className="text-sm font-bold tracking-tight text-[#F8FAFC]">DEVPILOT</div>
              <div className="text-[11px] text-[#94A3B8] truncate">Career Intelligence</div>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-white hover:bg-white/5"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-md text-[#94A3B8] hover:text-white hover:bg-white/5 transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#8B5CF6]/15 text-[#F8FAFC] border border-[#8B5CF6]/30'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04] border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#8B5CF6]' : 'text-[#94A3B8]'
                    }`}
                  />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* User Profile Card */}
      <div className="p-3 border-t border-white/[0.07] shrink-0">
        <button
          onClick={() => navigate('/settings')}
          className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/[0.04] transition-colors text-left"
        >
          <div className="h-8 w-8 rounded-full bg-[#22D3EE]/15 border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] shrink-0">
            <User className="h-4 w-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-[#F8FAFC] truncate">
                {profile?.name || 'Local Developer'}
              </div>
              <div className="text-[11px] text-[#94A3B8] truncate">
                {profile?.targetCareer || 'Configure profile'}
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F8FAFC] flex">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#0B1020]/90 backdrop-blur-md border-b border-white/[0.07] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search */}
            <div ref={searchRef} className="relative w-full max-w-md">
              <div className="relative">
                <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchQuery.trim() && setSearchOpen(true)}
                  placeholder="Search pages, history, jobs, DSA..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg bg-[#111827] border border-white/10 text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>

              {searchOpen && (searchResults || matchingNavItems.length > 0) && (
                <div className="absolute left-0 right-0 mt-2 rounded-xl bg-[#172033] border border-white/10 shadow-xl overflow-hidden z-40 max-h-96 overflow-y-auto">
                  {matchingNavItems.length > 0 && (
                    <div className="p-2 border-b border-white/[0.06]">
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        Pages
                      </div>
                      {matchingNavItems.map((nav) => (
                        <button
                          key={nav.to}
                          onClick={() => {
                            navigate(nav.to);
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-2.5 py-1.5 text-xs rounded-md hover:bg-white/5 text-[#F8FAFC] flex items-center gap-2"
                        >
                          <nav.icon className="h-3.5 w-3.5 text-[#8B5CF6]" />
                          {nav.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults?.jobs?.length > 0 && (
                    <div className="p-2 border-b border-white/[0.06]">
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        Job Applications
                      </div>
                      {searchResults.jobs.map((j) => (
                        <button
                          key={j.id}
                          onClick={() => {
                            navigate('/jobs');
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-2.5 py-1.5 text-xs rounded-md hover:bg-white/5 text-[#F8FAFC] flex justify-between"
                        >
                          <span>{j.company} — {j.role}</span>
                          <span className="text-[#22D3EE]">{j.status}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults?.dsa?.length > 0 && (
                    <div className="p-2 border-b border-white/[0.06]">
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        DSA Problems
                      </div>
                      {searchResults.dsa.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => {
                            navigate('/dsa');
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-2.5 py-1.5 text-xs rounded-md hover:bg-white/5 text-[#F8FAFC] flex justify-between"
                        >
                          <span>{d.title} ({d.topic})</span>
                          <span className="text-[#94A3B8]">{d.status}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults?.history?.length > 0 && (
                    <div className="p-2">
                      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        Analysis History
                      </div>
                      {searchResults.history.map((h) => (
                        <button
                          key={h.id}
                          onClick={() => {
                            navigate('/reports');
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-2.5 py-1.5 text-xs rounded-md hover:bg-white/5 text-[#F8FAFC] flex justify-between"
                        >
                          <span className="truncate">{h.title}</span>
                          {h.score !== null && (
                            <span className="text-[#8B5CF6] ml-2 shrink-0">{h.score}/100</span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {matchingNavItems.length === 0 &&
                    !searchResults?.jobs?.length &&
                    !searchResults?.dsa?.length &&
                    !searchResults?.history?.length && (
                      <div className="p-4 text-xs text-center text-[#94A3B8]">
                        No matching records found for &ldquo;{searchQuery}&rdquo;.
                      </div>
                    )}
                </div>
              )}
            </div>
          </div>

          {/* Right Actions: Notifications & Profile */}
          <div className="flex items-center gap-2 shrink-0">
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#172033] border border-transparent hover:border-white/10 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#22D3EE]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#172033] border border-white/10 shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/[0.07] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F8FAFC]">Notifications</span>
                    <span className="text-[11px] text-[#94A3B8]">{notifications.length} active</span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-[#94A3B8] text-center">
                        All core assessments and profile fields are up to date.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => navigate(n.route)}
                          className="w-full text-left p-3.5 hover:bg-white/[0.03] transition-colors"
                        >
                          <div className="text-xs font-medium text-[#F8FAFC]">{n.title}</div>
                          <div className="text-[11px] text-[#94A3B8] mt-0.5">{n.detail}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => navigate('/settings')}
              className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg bg-[#111827] border border-white/10 hover:border-[#8B5CF6]/40 transition-colors"
            >
              <div className="h-5 w-5 rounded-full bg-[#8B5CF6]/20 text-[#8B5CF6] flex items-center justify-center text-[11px] font-semibold">
                {(profile?.name || 'D')[0].toUpperCase()}
              </div>
              <span className="text-xs font-medium text-[#F8FAFC] max-w-[120px] truncate">
                {profile?.name || 'Profile'}
              </span>
            </button>
          </div>
        </header>

        {/* Page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
