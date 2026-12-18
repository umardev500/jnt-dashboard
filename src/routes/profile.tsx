import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import profilePicture from '../../pp.jpeg'

export const Route = createFileRoute('/profile')({ component: ProfilePage })

function ProfilePage() {
  return (
    <div className="profile-page">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to overview
      </Link>
      <div className="page-heading">
        <div>
          <h1>My profile</h1>
          <p>Your workspace account.</p>
        </div>
      </div>
      <section className="panel profile-card">
        <img src={profilePicture} alt="Profile picture" />
        <div>
          <h2>Workspace account</h2>
          <p>Profile details are not connected yet.</p>
        </div>
      </section>
    </div>
  )
}
