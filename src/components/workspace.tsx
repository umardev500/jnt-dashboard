import { Link, useRouterState } from '@tanstack/react-router'
import {
  ClockIcon,
  KeyIcon,
  QrCodeIcon,
  RectangleGroupIcon,
  ShieldCheckIcon,
  Squares2X2Icon,
  UsersIcon,
} from '@heroicons/react/24/outline'
import type { ReactNode } from 'react'
import { ProfileMenu } from './profile-menu'
import { Can } from './permission-guards'
import { ThemeToggle } from './theme-toggle'

const navigation = [
  {
    label: 'Overview',
    path: '/',
    icon: Squares2X2Icon,
    permission: 'dashboard.read',
  },
  {
    label: 'History',
    path: '/activity',
    icon: ClockIcon,
    permission: 'scanners.read',
  },
  {
    label: 'Scanners',
    path: '/manage/scanners',
    icon: QrCodeIcon,
    permission: 'scanners.read',
  },
  {
    label: 'Users',
    path: '/manage/users',
    icon: UsersIcon,
    permission: 'users.read',
  },
  {
    label: 'Sessions',
    path: '/manage/sessions',
    icon: KeyIcon,
    permission: 'users.manage_sessions',
  },
  {
    label: 'Roles & Permissions',
    path: '/manage/rbac',
    icon: ShieldCheckIcon,
    permission: 'rbac.manage',
  },
] as const

export function Workspace({ children }: { children: ReactNode }) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  return (
    <div className="workspace">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">
              <RectangleGroupIcon />
            </span>
            <strong>JNT Console</strong>
          </Link>
          <nav className="top-nav" aria-label="Main navigation">
            {navigation.map((item) => (
              <Can key={item.path} I={item.permission}>
                <Link
                  to={item.path}
                  className={`top-nav-link ${pathname === item.path ? 'selected' : ''}`}
                >
                  <item.icon />
                  <span>{item.label}</span>
                </Link>
              </Can>
            ))}
          </nav>
          <div className="nav-actions">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>
      <main className="main-content">{children}</main>
      <footer className="site-footer">
        <div className="footer-credit">
          <span>
            Crafted by <strong>Umar</strong>
          </span>
          <span className="footer-divider" aria-hidden="true" />
          <span>Software Engineer</span>
          <span className="footer-divider" aria-hidden="true" />
          <span>Tech Enthusiast</span>
        </div>
      </footer>
    </div>
  )
}
