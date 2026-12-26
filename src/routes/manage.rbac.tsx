import { createFileRoute } from '@tanstack/react-router'
import { RbacManagement } from '../components/rbac-management'
import { getRbacData } from '../server/rbac'

export const Route = createFileRoute('/manage/rbac')({
  loader: () => getRbacData(),
  component: RbacPage,
})

function RbacPage() {
  return <RbacManagement data={Route.useLoaderData()} />
}
