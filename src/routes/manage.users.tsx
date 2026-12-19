import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { UserDirectoryView } from '../components/user-directory'
import { getUsers } from '../server/users'
import userDirectoryCss from '../user-directory.css?url'

export const Route = createFileRoute('/manage/users')({
  head: () => ({ links: [{ rel: 'stylesheet', href: userDirectoryCss }] }),
  loader: () => getUsers(),
  component: Page,
})

function Page() {
  const data = Route.useLoaderData()
  return (
    <div className="inventory-view">
      <Link to="/" className="back-link">
        <ArrowLeftIcon />
        Back to overview
      </Link>
      <div className="page-heading">
        <div>
          <h1>Users</h1>
          <p>Browse your workspace user directory.</p>
        </div>
      </div>
      <UserDirectoryView data={data} />
    </div>
  )
}
