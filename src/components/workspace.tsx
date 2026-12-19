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
import { ThemeToggle } from './theme-toggle'

const navigation = [
  { label: 'Overview', path: '/', icon: Squares2X2Icon },
  { label: 'History', path: '/activity', icon: ClockIcon },
  { label: 'Scanners', path: '/manage/scanners', icon: QrCodeIcon },
  { label: 'Users', path: '/manage/users', icon: UsersIcon },
  { label: 'Roles', path: '/manage/roles', icon: ShieldCheckIcon },
  { label: 'Permissions', path: '/manage/permissions', icon: KeyIcon },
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
              <Link
                key={item.path}
                to={item.path}
                className={`top-nav-link ${pathname === item.path ? 'selected' : ''}`}
              >
                <item.icon />
                <span>{item.label}</span>
              </Link>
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
