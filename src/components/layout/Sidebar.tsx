 import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  MessageCircle,
  Package,
  Settings,
  Smartphone,
  Tags,
  Users,
  X,
  Workflow,
  CreditCard,
  Plug,
  ToggleRight,
  Wallet,
  IndianRupee,
  LineChart,
  SlidersHorizontal,
  Megaphone,
  CalendarClock,
} from "lucide-react";

import { useState } from "react";
import { NavLink, type NavLinkProps } from "react-router-dom";
import { useFeatureAccess } from "../../hooks/useFeatureAccess";

import { useAuth } from "../../hooks/useAuth";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

/*
 * Menu link that disappears when the super admin turned its page off
 * for this organization.
 */
function GuardedNavLink(props: NavLinkProps) {
  const { isBlocked } = useFeatureAccess();
  const to = typeof props.to === "string" ? props.to : props.to.pathname ?? "";
  if (to && isBlocked(to)) {
    return null;
  }
  return <NavLink {...props} />;
}

export default function Sidebar({
  isOpen = true,
  onClose,
}: SidebarProps) {
  const { user } = useAuth();

  const [catalogueOpen, setCatalogueOpen] =
    useState(true);

  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "SUPER_ADMIN";

  const isSuperAdmin =
    user?.role === "SUPER_ADMIN";

  /*
   * =========================================
   * NORMAL USER / ADMIN NAVIGATION
   * =========================================
   */

  const navigationItems = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Inbox",
      path: "/inbox",
      icon: Inbox,
      badge: 12,
    },
    {
      label: "Contacts",
      path: "/contacts",
      icon: Users,
    },
     {
    label: "Flows",
    path: "/flows",
    icon: Workflow,
  },
  ];

  return (
    <>
      {/* =========================================
          MOBILE OVERLAY
         ========================================= */}

      {isOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}


      {/* =========================================
          SIDEBAR
         ========================================= */}

      <aside
        className={`sidebar ${
          isOpen
            ? "sidebar-open"
            : "sidebar-closed"
        }`}
      >

        {/* =======================================
            LOGO
           ======================================= */}

        <div className="sidebar-brand">

          <GuardedNavLink
            to={
              isSuperAdmin
                ? "/super-admin/dashboard"
                : "/dashboard"
            }
            className="sidebar-brand-link"
            onClick={onClose}
          >

            <div className="sidebar-logo">
              S
            </div>

            <div className="sidebar-brand-text">

              <div className="sidebar-brand-name">
                SiteGenius
              </div>

              <div className="sidebar-brand-subtitle">
                WhatsApp Platform
              </div>

            </div>

          </GuardedNavLink>


          {/* Mobile close */}

          <button
            type="button"
            className="sidebar-close-button"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>

        </div>


        {/* =======================================
            NAVIGATION
           ======================================= */}

        <nav className="sidebar-navigation">

          {/* =====================================================
              NORMAL USER / ADMIN SIDEBAR
              SUPER ADMIN ला हा पूर्ण section दिसणार नाही
             ===================================================== */}

          {!isSuperAdmin && (
            <>

              {/* =====================================
                  MAIN
                 ===================================== */}

              <div className="sidebar-section-label">
                Main
              </div>


              {navigationItems.map((item) => {

                const Icon = item.icon;

                return (
                  <GuardedNavLink
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${
                        isActive
                          ? "sidebar-nav-item-active"
                          : ""
                      }`
                    }
                  >

                    <Icon
                      size={18}
                      strokeWidth={1.9}
                    />

                    <span>
                      {item.label}
                    </span>

                    {item.badge !== undefined && (
                      <span className="sidebar-nav-badge">
                        {item.badge}
                      </span>
                    )}

                  </GuardedNavLink>
                );
              })}


              {/* =====================================
                  CATALOGUE
                 ===================================== */}

              <button
                type="button"
                className={`sidebar-nav-item sidebar-parent-item ${
                  catalogueOpen
                    ? "sidebar-parent-open"
                    : ""
                }`}
                onClick={() =>
                  setCatalogueOpen(
                    (value) => !value
                  )
                }
              >

                <Package
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Catalogue
                </span>

                <span className="sidebar-parent-chevron">

                  {catalogueOpen ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}

                </span>

              </button>


              {/* Catalogue submenu */}

              {catalogueOpen && (
                <div className="sidebar-submenu">

                  <GuardedNavLink
                    to="/catalogue/products"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-submenu-item ${
                        isActive
                          ? "sidebar-submenu-item-active"
                          : ""
                      }`
                    }
                  >

                    <Package size={15} />

                    <span>
                      Products
                    </span>

                  </GuardedNavLink>


                  <GuardedNavLink
                    to="/catalogue/categories"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-submenu-item ${
                        isActive
                          ? "sidebar-submenu-item-active"
                          : ""
                      }`
                    }
                  >

                    <Tags size={15} />

                    <span>
                      Categories
                    </span>

                  </GuardedNavLink>


                   

                </div>
              )}
              <GuardedNavLink
                    to="/orders"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-submenu-item ${
                        isActive
                          ? "sidebar-submenu-item-active"
                          : ""
                      }`
                    }
                  >

                    <ClipboardList size={15} />

                    <span>
                      Orders
                    </span>

                  </GuardedNavLink>

              <GuardedNavLink
                to="/subscriptions"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-submenu-item ${
                    isActive
                      ? "sidebar-submenu-item-active"
                      : ""
                  }`
                }
              >
                <CreditCard size={15} />
                <span>Subscriptions</span>
              </GuardedNavLink>

              <GuardedNavLink
                to="/memberships"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-submenu-item ${
                    isActive
                      ? "sidebar-submenu-item-active"
                      : ""
                  }`
                }
              >
                <CreditCard size={15} />
                <span>Memberships</span>
              </GuardedNavLink>


              {/* =====================================
                  WHATSAPP
                 ===================================== */}

              <GuardedNavLink
                to="/whatsapp"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <Smartphone
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  WhatsApp
                </span>

                <span className="sidebar-live-dot" />

              </GuardedNavLink>


              {/* =====================================
                  WORKSPACE
                 ===================================== */}

              <div className="sidebar-section-label sidebar-section-workspace">
                Workspace
              </div>


              <GuardedNavLink
                to="/team"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <Users
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Team
                </span>

              </GuardedNavLink>


              {/* Settings */}

              <GuardedNavLink
                to="/settings"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <Settings
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Settings
                </span>

              </GuardedNavLink>


              {/* Wallet: balance and recharge */}

              <GuardedNavLink
                to="/wallet"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <Wallet
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Wallet
                </span>

              </GuardedNavLink>


              {/* =====================================
                  ADMIN AREA
                 ===================================== */}

              {isAdmin && (
                <>
                  <div className="sidebar-section-label sidebar-section-admin">
                    Administration
                  </div>


                  {/* Analytics */}

                  <GuardedNavLink
                    to="/analytics"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${
                        isActive
                          ? "sidebar-nav-item-active"
                          : ""
                      }`
                    }
                  >

                    <BarChart3
                      size={18}
                      strokeWidth={1.9}
                    />

                    <span>
                      Analytics
                    </span>

                  </GuardedNavLink>


                  {/* Templates */}

                  <GuardedNavLink
                    to="/templates"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${
                        isActive
                          ? "sidebar-nav-item-active"
                          : ""
                      }`
                    }
                  >

                    <MessageCircle
                      size={18}
                      strokeWidth={1.9}
                    />

                    <span>
                      Templates
                    </span>

                  </GuardedNavLink>


                  {/* Campaigns */}

                  <GuardedNavLink
                    to="/campaigns"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${
                        isActive
                          ? "sidebar-nav-item-active"
                          : ""
                      }`
                    }
                  >

                    <Megaphone
                      size={18}
                      strokeWidth={1.9}
                    />

                    <span>
                      Campaigns
                    </span>

                  </GuardedNavLink>


                  {/* Appointments */}

                  <GuardedNavLink
                    to="/appointments"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${
                        isActive
                          ? "sidebar-nav-item-active"
                          : ""
                      }`
                    }
                  >

                    <CalendarClock
                      size={18}
                      strokeWidth={1.9}
                    />

                    <span>
                      Appointments
                    </span>

                  </GuardedNavLink>


                  {/* Integrations (Shopify, ...) */}

                  <GuardedNavLink
                    to="/integrations"
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-nav-item ${
                        isActive
                          ? "sidebar-nav-item-active"
                          : ""
                      }`
                    }
                  >

                    <Plug
                      size={18}
                      strokeWidth={1.9}
                    />

                    <span>
                      Integrations
                    </span>

                  </GuardedNavLink>

                </>
              )}

            </>
          )}


          {/* =====================================================
              SUPER ADMIN SIDEBAR
             ===================================================== */}

          {isSuperAdmin && (
            <>

              {/* =====================================
                  SUPER ADMIN
                 ===================================== */}

              <div className="sidebar-section-label sidebar-section-admin">
                Super Admin
              </div>


              {/* Dashboard */}

              <GuardedNavLink
                to="/super-admin/dashboard"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <LayoutDashboard
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Dashboard
                </span>

              </GuardedNavLink>


              {/* Companies */}

              <GuardedNavLink
                to="/super-admin/companies"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <Building2
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Companies
                </span>

              </GuardedNavLink>


              {/* Users */}

              <GuardedNavLink
                to="/super-admin/users"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <Users
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Users
                </span>

              </GuardedNavLink>


              {/* Organizations: status, users, payments, features */}

              <GuardedNavLink
                to="/super-admin/organizations"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <Building2
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Organizations &amp; billing
                </span>

              </GuardedNavLink>


              {/* Features */}

              <GuardedNavLink
                to="/super-admin/features"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <ToggleRight
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Features
                </span>

              </GuardedNavLink>


              {/* Rate card: price per message */}

              <GuardedNavLink
                to="/super-admin/rate-cards"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <IndianRupee
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Rate card
                </span>

              </GuardedNavLink>


              {/* Wallet report: charged, Meta cost, profit */}

              <GuardedNavLink
                to="/super-admin/wallet-report"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <LineChart
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Wallet report
                </span>

              </GuardedNavLink>


              {/* Platform settings: Razorpay keys, recharge limits */}

              <GuardedNavLink
                to="/super-admin/platform-settings"
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-nav-item ${
                    isActive
                      ? "sidebar-nav-item-active"
                      : ""
                  }`
                }
              >

                <SlidersHorizontal
                  size={18}
                  strokeWidth={1.9}
                />

                <span>
                  Platform settings
                </span>

              </GuardedNavLink>

            </>
          )}

        </nav>


        {/* =======================================
            USER / ORGANIZATION
           ======================================= */}

        <div className="sidebar-user">

          <div className="sidebar-user-card">

            <div className="sidebar-user-avatar">
              {user?.name
                ?.charAt(0)
                .toUpperCase() || "U"}
            </div>

            <div className="sidebar-user-info">

              <div className="sidebar-user-name">
                {user?.name || "User"}
              </div>

              <div className="sidebar-user-role">
                {user?.role || "AGENT"}
              </div>

            </div>

            <ChevronRight
              size={16}
              className="sidebar-user-chevron"
            />

          </div>

        </div>

      </aside>
    </>
  );
}