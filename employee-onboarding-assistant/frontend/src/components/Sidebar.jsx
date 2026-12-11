import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  TrendingUp,
  FolderOpen,
  Bot,
  History,
  UserCircle,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { to: '/employees', label: 'Employees', icon: Users, roles: ['ADMIN', 'MANAGER'] },
    { to: '/checklists', label: 'Onboarding Checklists', icon: CheckSquare, roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { to: '/progress', label: 'Progress Tracking', icon: TrendingUp, roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { to: '/resources', label: 'Resources', icon: FolderOpen, roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { to: '/assistant', label: 'AI Assistant', icon: Bot, roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { to: '/history', label: 'Question History', icon: History, roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { to: '/profile', label: 'Profile', icon: UserCircle, roles: ['ADMIN', 'MANAGER', 'EMPLOYEE'] },
  ];

  const visibleItems = navItems.filter((item) => item.roles.includes(user?.role));

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <h1>OnboardAI</h1>
          <span>Onboarding Assistant</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="user-chip-name">{user?.name}</div>
          <div className="user-chip-role">
            {user?.role} • {user?.department}
          </div>
        </div>
        <button type="button" className="logout-btn" onClick={handleLogout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
