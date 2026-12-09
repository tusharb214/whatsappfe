import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

const TABS = [
  { to: "/appointments", label: "Bookings", end: true, adminOnly: false },
  { to: "/appointments/services", label: "Services", end: false, adminOnly: true },
  { to: "/appointments/staff", label: "Staff & hours", end: false, adminOnly: true },
  { to: "/appointments/settings", label: "Settings", end: false, adminOnly: true },
];

/** Tabs shared by the appointment pages. */
export default function AppointmentsNav() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  return (
    <nav className="flex flex-wrap gap-1 border-b border-slate-200">
      {TABS.filter((t) => isAdmin || !t.adminOnly).map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end}
          className={({ isActive }) =>
            `-mb-px border-b-2 px-3 py-2 text-sm ${isActive ? "border-emerald-600 font-medium text-emerald-700" : "border-transparent text-slate-600 hover:text-slate-900"}`
          }>
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
