import { createFileRoute } from '@tanstack/react-router'
import { RbacManagement } from '../components/rbac-management'
import { getRbacData } from '../server/rbac'
import { requirePermission } from '../lib/permission-guard'

export const Route = createFileRoute('/manage/rbac')({
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'rbac.manage',
      context.authProfileError,
    ),
  loader: () => getRbacData(),
  component: RbacPage,
})

function RbacPage() {
  return <RbacManagement data={Route.useLoaderData()} />
}
