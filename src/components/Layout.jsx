import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardIcon, ScheduleIcon, PatientsIcon, ReportsIcon, SettingsIcon } from './NavIcons';
import './Layout.css';

function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <img src="/BANDZLOGO.jpg" alt="BANDZ" className="bandz-logo" />
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
            <span className="nav-icon"><DashboardIcon /></span>
            Dashboard
          </NavLink>
          <NavLink to="/schedule" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
            <span className="nav-icon"><ScheduleIcon /></span>
            Schedule
          </NavLink>
          <NavLink to="/patients" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
            <span className="nav-icon"><PatientsIcon /></span>
            Patients
          </NavLink>
          <NavLink to="/reports" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
            <span className="nav-icon"><ReportsIcon /></span>
            Reports
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>
            <span className="nav-icon"><SettingsIcon /></span>
            Settings
          </NavLink>
        </nav>
      </aside>
      <div className="main-wrap">
        <header className="header">
          <div className="header-actions">
            <input type="search" placeholder="Search Here" className="header-search" />
            <span className="header-user">{user?.name}</span>
            <button type="button" className="icon-btn logout-btn" onClick={logout} title="Log out">
              Log out
            </button>
          </div>
        </header>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
