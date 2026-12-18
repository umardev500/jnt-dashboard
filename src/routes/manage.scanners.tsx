import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from '@heroicons/react/24/outline'
import { ScannerInventory } from '../components/scanner-inventory'
import { getScanners } from '../server/scanners'

export const Route = createFileRoute('/manage/scanners')({
  loader: () => getScanners(),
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
          <h1>Scanners</h1>
          <p>Browse your scanner inventory and device details.</p>
        </div>
      </div>
      <ScannerInventory data={data} />
    </div>
  )
}
