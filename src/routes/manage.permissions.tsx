import { createFileRoute } from '@tanstack/react-router'
import { ManagementView } from '../components/management-view'
import { getOverview } from '../server/overview'

export const Route = createFileRoute('/manage/permissions')({
  loader: () => getOverview(),
  component: Page,
})

function Page() {
  const overview = Route.useLoaderData()
  return <ManagementView section="permissions" overview={overview} />
}
