import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Menu,
  X,
  Moon,
  Sun,
  Search,
  GraduationCap,
  Library,
  FolderKanban,
  Briefcase,
  FileText,
  Mail,
  LogIn,
  LayoutDashboard,
  ChevronDown,
  Bell
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";

const navLinks = [
  { name: "Accueil", href: "/", icon: GraduationCap },
  { name: "BTS Marrakech M6", href: "/bibliotheque", icon: Library },
  { name: "Projets", href: "/bibliotheque/projets", icon: FolderKanban },
  { name: "Stages", href: "/bibliotheque/stages", icon: Briefcase },
  { name: "Rapports", href: "/rapports", icon: FileText },
  { name: "Contact", href: "/contact", icon: Mail },
];

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const location = useLocation();

  const { isAuthenticated, user, logout } = useAuth();
  
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Map backend roles to frontend (if needed, or just use backend roles directly if updated)
  const userRole = user?.role;

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchNotifications = async () => {
      try {
        const countData = await api.fetch<{ unread: number }>('/notifications/unread');
        setUnreadCount(countData.unread || 0);

        const listData = await api.fetch<any[]>('/notifications');
        setNotifications(listData || []);
      } catch (error) {
        console.error("Failed to load notifications", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleMarkAllAsRead = async () => {
    try {
      await api.fetch('/notifications', { method: 'PUT', body: {} });
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
    } catch (error) {
      console.error("Failed to mark notifications as read", error);
    }
  };

  const handleMarkOneAsRead = async (id: number) => {
    try {
      await api.fetch('/notifications', { method: 'PUT', body: { id } });
      setUnreadCount(prev => Math.max(0, prev - 1));
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
    } catch (error) {
      console.error("Failed to mark notification as read", error);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const isDarkMode = document.documentElement.classList.contains("dark");
    setIsDark(isDarkMode);
  }, []);

  const toggleDarkMode = () => {
    document.documentElement.classList.toggle("dark");
    setIsDark(!isDark);
  };

  const getDashboardLink = () => {
    switch (userRole) {
      case "etudiant": return "/app/etudiant";
      case "encadrant": return "/app/encadrant";
      case "administrateur": return "/app/admin";
      default: return "/auth";
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "glass-navbar shadow-sm" : "bg-transparent"
        }`}
    >
      <div className="container mx-auto px-4">
        <nav className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center transition-transform group-hover:scale-105">
              <img src="/logo-bts.jpg" alt="BTS M6 Logo" className="w-full h-full object-cover" />
            </div>
            <span className="font-bold text-xl hidden sm:block">
              <span className="text-primary">Bibliotheque</span>
              <span className="text-muted-foreground"> BTS M6</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${location.pathname === link.href
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-2">
            {/* Search Button - triggers command palette */}
            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:flex"
              onClick={() => {
                const event = new KeyboardEvent("keydown", {
                  key: "k",
                  metaKey: true,
                });
                document.dispatchEvent(event);
              }}
            >
              <Search className="h-5 w-5" />
            </Button>

            {/* Dark Mode Toggle */}
            <Button variant="ghost" size="icon" onClick={toggleDarkMode}>
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>

            {/* Notifications Dropdown */}
            {isAuthenticated && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto glass p-2 border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-border/50 mb-2">
                    <span className="font-semibold text-sm">Notifications</span>
                    {unreadCount > 0 && (
                      <button 
                        onClick={handleMarkAllAsRead}
                        className="text-xs text-primary hover:underline font-medium"
                      >
                        Tout marquer comme lu
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 text-sm text-muted-foreground">
                      Aucune notification
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {notifications.map((notif) => {
                        const isUnread = !notif.read_at;
                        return (
                          <div 
                            key={notif.id} 
                            onClick={() => isUnread && handleMarkOneAsRead(notif.id)}
                            className={`p-3 rounded-lg text-xs transition-colors cursor-pointer ${
                              isUnread 
                                ? "bg-primary/5 hover:bg-primary/10 border-l-2 border-primary font-medium" 
                                : "hover:bg-secondary/50 text-muted-foreground"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="flex-1 leading-snug">{notif.message}</p>
                              {isUnread && (
                                <span className="w-2 bg-primary rounded-full mt-1.5 h-2 shrink-0 animate-pulse" />
                              )}
                            </div>
                            <span className="text-[10px] text-muted-foreground block mt-1">
                              {new Date(notif.created_at).toLocaleDateString("fr-FR", {
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Auth Actions */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    <span className="hidden sm:inline">Tableau de bord</span>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to={getDashboardLink()}>Mon espace</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={logout}>Déconnexion</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link to="/auth" className="hidden sm:block">
                  <Button variant="ghost" className="gap-2">
                    <LogIn className="h-4 w-4" />
                    Se connecter
                  </Button>
                </Link>
                <Link to="/auth">
                  <Button className="gap-2">
                    Accéder à l'espace
                  </Button>
                </Link>
              </>
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </nav>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden glass rounded-xl p-4 mb-4 animate-fade-in">
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${location.pathname === link.href
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                    }`}
                >
                  <link.icon className="h-5 w-5" />
                  {link.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
