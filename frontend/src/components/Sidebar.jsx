import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }) =>
  `block rounded-lg px-3 py-2.5 text-sm font-semibold no-underline transition ${
    isActive ? "bg-brand !text-white" : "!text-white/80 hover:bg-white/10"
  }`;

const Logo = () => (
  <div className="flex items-center gap-2.5">
    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-lg font-bold text-white">
      ✓
    </div>
    <span className="text-xl font-bold text-white">Helpdesk</span>
  </div>
);

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <>
      {/* Mobile top bar */}
      <header className="flex items-center justify-between bg-sidebar px-4 py-3 md:hidden">
        <Logo />
        <button className="btn btn-ghost" onClick={handleLogout}>
          Logout
        </button>
      </header>

      {/* Desktop sidebar: sticky and exactly one screen tall */}
      <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto bg-sidebar p-5 md:sticky md:top-0 md:flex md:h-screen">
        <Logo />

        <p className="mt-8 mb-2 text-xs font-semibold tracking-widest text-white/50">VIEWS</p>
        <nav className="flex flex-col gap-1">
          <NavLink to="/" end className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/tickets" end className={linkClass}>
            {user.role === "admin" ? "All Tickets" : "My Tickets"}
          </NavLink>
          <NavLink to="/tickets/new" className={linkClass}>
            New Ticket
          </NavLink>
        </nav>

        <div className="mt-auto border-t border-white/10 pt-4">
          <p className="text-sm font-semibold text-white">{user.name}</p>
          <span className={`badge role-${user.role} mt-1`}>{user.role}</span>
          <button className="btn btn-ghost mt-4 w-full" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;