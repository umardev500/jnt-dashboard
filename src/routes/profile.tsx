import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  EnvelopeIcon,
  KeyIcon,
  PhoneIcon,
  Squares2X2Icon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import type { ReactNode } from 'react'
import profilePicture from '../../pp.jpeg'
import type { AuthProfile } from '../types/auth'
import { getAuthProfile } from '../server/auth'

export const Route = createFileRoute('/profile')({
  loader: () => getAuthProfile(),
  component: ProfilePage,
})

function ProfilePage() {
  const profile = Route.useLoaderData()
  const permissionGroups = groupPermissions(profile.permissions)

  return (
    <div className="profile-page">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to overview
      </Link>
      <div className="page-heading">
        <div>
          <h1>My profile</h1>
          <p>Your account details and workspace access.</p>
        </div>
      </div>

      <section className="panel profile-overview" aria-label="Profile overview">
        <img src={profilePicture} alt="" className="profile-avatar" />
        <div className="profile-overview-copy">
          <h2>{profile.user.name}</h2>
          <p>@{profile.user.username}</p>
          <span className="profile-job-title">
            <BriefcaseIcon />
            {profile.user.job_title}
          </span>
        </div>
        <div className="profile-overview-roles">
          <span className="profile-overview-label">Assigned roles</span>
          <div className="profile-role-list" aria-label="Assigned roles">
            {profile.roles.map((role) => (
              <span className="profile-role-chip" key={role.id}>
                <ShieldCheckIcon />
                {role.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="profile-content-grid">
        <section
          className="panel profile-details"
          aria-labelledby="profile-details-title"
        >
          <div className="profile-section-heading">
            <div>
              <h2 id="profile-details-title">Personal information</h2>
              <p>Your contact details and short bio.</p>
            </div>
          </div>
          <dl className="profile-detail-list">
            <ProfileDetail
              icon={<EnvelopeIcon />}
              label="Email"
              value={profile.user.email}
            />
            <ProfileDetail
              icon={<PhoneIcon />}
              label="Phone"
              value={profile.user.phone}
            />
          </dl>
          <div className="profile-bio-detail">
            <span>About</span>
            <p>{profile.user.bio || 'No profile description added.'}</p>
          </div>
        </section>

        <section
          className="panel profile-access"
          aria-labelledby="profile-access-title"
        >
          <div className="profile-section-heading">
            <div className="profile-access-title">
              <span className="profile-section-icon">
                <KeyIcon />
              </span>
              <div>
                <h2 id="profile-access-title">Access overview</h2>
                <p>Your effective permissions, grouped by workspace area.</p>
              </div>
            </div>
            <span className="profile-access-count">
              {profile.permissions.length} permissions
            </span>
          </div>
          <div className="profile-permission-groups">
            {permissionGroups.map((group) => (
              <section className="profile-permission-group" key={group.name}>
                <div className="profile-permission-group-heading">
                  <span className="profile-feature-icon">
                    <Squares2X2Icon />
                  </span>
                  <h3>{formatPermissionName(group.name)}</h3>
                  <span>{group.actions.length}</span>
                </div>
                <div className="profile-permission-list">
                  {group.actions.map((action) => (
                    <span className="profile-permission-chip" key={action}>
                      {formatPermissionName(action)}
                    </span>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function ProfileDetail({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="profile-detail">
      <dt>
        {icon}
        {label}
      </dt>
      <dd>{value || 'Not provided'}</dd>
    </div>
  )
}

function groupPermissions(permissions: string[]) {
  const groups = new Map<string, string[]>()

  for (const permission of permissions) {
    const [groupName, ...actionParts] = permission.split('.')
    if (!groupName || actionParts.length === 0) continue

    const actions = groups.get(groupName) ?? []
    actions.push(actionParts.join('.'))
    groups.set(groupName, actions)
  }

  return [...groups.entries()].map(([name, actions]) => ({ name, actions }))
}

function formatPermissionName(value: string) {
  return value.replaceAll('_', ' ')
}
