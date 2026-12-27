import {
  createFileRoute,
  Link,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  CheckIcon,
  WrenchScrewdriverIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { z } from 'zod'
import { PaginationControls } from '../components/pagination-controls'
import { useDialogBackdropDismiss } from '../components/use-dialog-backdrop-dismiss'
import { usePermission } from '../components/permission-provider'
import { requirePermission } from '../lib/permission-guard'
import maintenanceCss from '../maintenance.css?url'
import {
  getScannerMaintenance,
  updateScannerMaintenance,
} from '../server/maintenance'
import { EmptyStateArt } from '../components/empty-state-art'
import type { MaintenanceRecord, MaintenanceStatus } from '../types/maintenance'

const DEFAULT_MAINTENANCE_LIMIT = 100
const MAINTENANCE_LIMIT_OPTIONS = [10, 20, 50, 100] as const

type MaintenanceSearch = {
  scannerId: number
  active?: boolean
  cursor?: string
  limit?: number
}

type MaintenanceUpdate =
  | {
      status: 'in_progress'
      diagnosis: string
      service_provider: string
    }
  | {
      status: 'completed'
      repair_notes: string
      cost_cents: number
    }

export const Route = createFileRoute('/maintenance')({
  head: () => ({ links: [{ rel: 'stylesheet', href: maintenanceCss }] }),
  beforeLoad: ({ context }) =>
    requirePermission(
      context.authProfile,
      'scanners.maintenance',
      context.authProfileError,
    ),
  validateSearch: (search: Record<string, unknown>): MaintenanceSearch => ({
    scannerId: z.coerce.number().int().positive().parse(search.scannerId),
    active:
      search.active === true || search.active === 'true'
        ? true
        : search.active === false || search.active === 'false'
          ? false
          : undefined,
    cursor:
      typeof search.cursor === 'string' &&
      /^[A-Za-z0-9_-]+$/.test(search.cursor)
        ? search.cursor
        : undefined,
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .catch(undefined)
      .parse(search.limit),
  }),
  loaderDeps: ({ search }) => ({
    scannerId: search.scannerId,
    active: search.active,
    cursor: search.cursor,
    limit: search.limit ?? DEFAULT_MAINTENANCE_LIMIT,
  }),
  loader: ({ deps }) => getScannerMaintenance({ data: deps }),
  component: MaintenancePage,
})

function MaintenancePage() {
  const { items, meta } = Route.useLoaderData()
  const { scannerId, active, cursor, limit } = Route.useSearch()
  const navigate = Route.useNavigate()
  const router = useRouter()
  const [page, setPage] = useState(cursor ? 2 : 1)
  const [refreshing, setRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(
    () => items[0]?.id ?? null,
  )
  const selectedRecord =
    items.find((record) => record.id === selectedId) ?? items[0] ?? null
  const filter = active === undefined ? 'all' : active ? 'active' : 'completed'
  const isFetching = useRouterState({
    select: (state) =>
      state.matches.some(
        (match) =>
          match.routeId === '/maintenance' && Boolean(match.isFetching),
      ),
  })
  const { can } = usePermission()

  function setFilter(value: 'all' | 'active' | 'completed') {
    setPage(1)
    void navigate({
      resetScroll: false,
      search: (previous) => ({
        ...previous,
        active:
          value === 'active' ? true : value === 'completed' ? false : undefined,
        cursor: undefined,
      }),
    })
  }

  function setLimit(value: number) {
    setPage(1)
    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, limit: value, cursor: undefined }),
    })
  }

  function goToPrevious() {
    if (!meta.prev_cursor) return
    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, cursor: meta.prev_cursor }),
    })
    setPage((current) => Math.max(1, current - 1))
  }

  function goToNext() {
    if (!meta.has_more || !meta.next_cursor) return
    void navigate({
      resetScroll: false,
      search: (previous) => ({ ...previous, cursor: meta.next_cursor }),
    })
    setPage((current) => current + 1)
  }

  async function refresh() {
    if (refreshing) return
    const startedAt = performance.now()
    setRefreshing(true)

    try {
      await router.invalidate()
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Could not refresh maintenance',
      )
    } finally {
      const remaining = Math.max(0, 250 - (performance.now() - startedAt))
      if (remaining) {
        await new Promise((resolve) => window.setTimeout(resolve, remaining))
      }
      setRefreshing(false)
    }
  }

  async function updateRecord(
    record: MaintenanceRecord,
    update: MaintenanceUpdate,
  ): Promise<boolean> {
    if (!can('scanners.maintenance') || updatingId !== null) return false

    const startedAt = performance.now()
    setUpdatingId(record.id)

    try {
      await updateScannerMaintenance({
        data: {
          scannerId: record.scanner_id,
          maintenanceId: record.id,
          ...update,
        },
      })
      toast.success(
        update.status === 'in_progress'
          ? 'Repair moved to in progress'
          : 'Repair marked as completed',
      )
      await router.invalidate()
      return true
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not update maintenance',
      )
      return false
    } finally {
      const remaining = Math.max(0, 250 - (performance.now() - startedAt))
      if (remaining) {
        await new Promise((resolve) => window.setTimeout(resolve, remaining))
      }
      setUpdatingId(null)
    }
  }

  return (
    <div className="inventory-view maintenance-page">
      <Link to="/manage/scanners" className="back-link">
        <ArrowLeftIcon aria-hidden="true" />
        Back to scanners
      </Link>

      <header className="page-heading maintenance-heading">
        <div>
          <h1>Scanner maintenance</h1>
          <p>Track repairs and update service progress.</p>
        </div>
        <button
          type="button"
          className="refresh-button"
          onClick={() => void refresh()}
          disabled={refreshing || isFetching}
        >
          {refreshing || isFetching ? (
            <span className="activity-refresh-spinner" aria-hidden="true" />
          ) : (
            <ArrowPathIcon aria-hidden="true" />
          )}
          {refreshing || isFetching ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      <section
        className="panel maintenance-panel"
        aria-label="Maintenance records"
      >
        <header className="maintenance-toolbar">
          <div className="maintenance-toolbar-copy">
            <h2>Maintenance records</h2>
            <p>
              {items.length} loaded <span aria-hidden="true">·</span>{' '}
              {meta.per_page} per page
            </p>
          </div>
          <div
            className="maintenance-filters"
            aria-label="Filter maintenance records"
          >
            {(
              [
                ['all', 'All'],
                ['active', 'Open'],
                ['completed', 'Completed'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={filter === value ? 'selected' : ''}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {selectedRecord ? (
          <div className="maintenance-workspace">
            <nav className="maintenance-record-list" aria-label="Records">
              {items.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  className={`maintenance-record-option${selectedRecord.id === record.id ? ' selected' : ''}`}
                  aria-pressed={selectedRecord.id === record.id}
                  onClick={() => setSelectedId(record.id)}
                >
                  <span className="maintenance-option-topline">
                    <strong>{record.scanner_name}</strong>
                    <MaintenanceStatusBadge status={record.status} />
                  </span>
                  <span className="maintenance-option-asset">
                    {record.asset_tag}
                  </span>
                  <span className="maintenance-option-issue">
                    {record.issue || 'No issue description'}
                  </span>
                  <time dateTime={record.reported_at}>
                    Reported {formatMaintenanceDate(record.reported_at)}
                  </time>
                </button>
              ))}
            </nav>

            <MaintenanceDetail
              key={selectedRecord.id}
              record={selectedRecord}
              updating={updatingId === selectedRecord.id}
              anotherUpdateRunning={
                updatingId !== null && updatingId !== selectedRecord.id
              }
              onUpdate={(update) => updateRecord(selectedRecord, update)}
            />
          </div>
        ) : (
          <MaintenanceEmptyState filter={filter} />
        )}

        <footer className="pagination maintenance-pagination">
          <span>{items.length} records on this page</span>
          <PaginationControls
            page={page}
            pageSize={limit ?? DEFAULT_MAINTENANCE_LIMIT}
            pageSizes={[...MAINTENANCE_LIMIT_OPTIONS]}
            onPageSizeChange={setLimit}
            onPrevious={goToPrevious}
            onNext={goToNext}
            canPrevious={Boolean(meta.prev_cursor)}
            canNext={meta.has_more && Boolean(meta.next_cursor)}
          />
        </footer>
      </section>
    </div>
  )
}

function MaintenanceDetail({
  record,
  updating,
  anotherUpdateRunning,
  onUpdate,
}: {
  record: MaintenanceRecord
  updating: boolean
  anotherUpdateRunning: boolean
  onUpdate: (update: MaintenanceUpdate) => Promise<boolean>
}) {
  const { can } = usePermission()
  const statusIndex = ['reported', 'in_progress', 'completed'].indexOf(
    record.status,
  )
  const canUpdate =
    can('scanners.maintenance') && statusIndex >= 0 && statusIndex < 2

  return (
    <article className="maintenance-detail">
      <header className="maintenance-detail-header">
        <div className="maintenance-device-icon" aria-hidden="true">
          <WrenchScrewdriverIcon />
        </div>
        <div className="maintenance-detail-identity">
          <h3>{record.scanner_name}</h3>
          <div className="maintenance-detail-meta">
            <span className="maintenance-asset-chip">{record.asset_tag}</span>
            <span>Reported {formatMaintenanceDate(record.reported_at)}</span>
            <span className="maintenance-reporter">
              Reported by <strong>{record.reported_by.name}</strong>
              {record.reported_by.username && (
                <span>@{record.reported_by.username}</span>
              )}
            </span>
          </div>
        </div>
        <MaintenanceStatusBadge status={record.status} />
      </header>

      <section className="maintenance-summary" aria-label="Repair details">
        <div className="maintenance-issue-block">
          <span>Reported issue</span>
          <p>{record.issue || 'No issue description provided.'}</p>
        </div>
        <dl className="maintenance-fact-grid">
          {record.diagnosis && (
            <MaintenanceFact label="Diagnosis" value={record.diagnosis} />
          )}
          {record.service_provider && (
            <MaintenanceFact
              label="Service provider"
              value={record.service_provider}
            />
          )}
          {record.repair_notes && (
            <MaintenanceFact
              className="wide"
              label="Repair notes"
              value={record.repair_notes}
            />
          )}
          {record.cost_cents !== undefined && (
            <MaintenanceFact
              label="Repair cost"
              value={formatCurrency(record.cost_cents)}
            />
          )}
          {record.started_at && (
            <MaintenanceFact
              label="Started"
              value={formatMaintenanceDate(record.started_at)}
            />
          )}
          {record.completed_at && (
            <MaintenanceFact
              label="Completed"
              value={formatMaintenanceDate(record.completed_at)}
            />
          )}
        </dl>
      </section>

      <MaintenanceProgress statusIndex={statusIndex} />
      <MaintenanceTimeline steps={record.maintenance} />

      {canUpdate && (
        <MaintenanceUpdateAction
          record={record}
          updating={updating}
          disabled={anotherUpdateRunning}
          onUpdate={onUpdate}
        />
      )}
    </article>
  )
}

function MaintenanceFact({
  label,
  value,
  className = '',
}: {
  label: string
  value: string
  className?: string
}) {
  return (
    <div className={className}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function MaintenanceProgress({ statusIndex }: { statusIndex: number }) {
  return (
    <section className="maintenance-progress" aria-label="Repair progress">
      <div className="maintenance-section-heading">
        <h4>Progress</h4>
        <span>Step {statusIndex + 1} of 3</span>
      </div>
      <ol>
        {(['reported', 'in_progress', 'completed'] as const).map(
          (status, index) => (
            <li
              key={status}
              className={index < statusIndex ? 'complete' : ''}
              aria-current={index === statusIndex ? 'step' : undefined}
            >
              <span className="maintenance-step-node">
                {index < statusIndex ? (
                  <CheckIcon aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span>{formatStatus(status)}</span>
            </li>
          ),
        )}
      </ol>
    </section>
  )
}

function MaintenanceTimeline({
  steps,
}: {
  steps: MaintenanceRecord['maintenance']
}) {
  return (
    <section className="maintenance-timeline" aria-label="Maintenance activity">
      <div className="maintenance-section-heading">
        <h4>Activity</h4>
        <span>
          {steps.length} {steps.length === 1 ? 'update' : 'updates'}
        </span>
      </div>
      {steps.length ? (
        <ol>
          {steps.map((step) => (
            <li key={step.id}>
              <span
                className="maintenance-timeline-marker"
                aria-hidden="true"
              />
              <div className="maintenance-timeline-entry">
                <div className="maintenance-timeline-topline">
                  <strong>{formatStatus(step.status)}</strong>
                  <time dateTime={step.created_at}>
                    {formatMaintenanceDate(step.created_at)}
                  </time>
                </div>
                <p className="maintenance-actor">
                  <span>Updated by</span>
                  <strong>{step.actor.name}</strong>
                  {step.actor.username && <span>@{step.actor.username}</span>}
                </p>
                {step.diagnosis && <p>{step.diagnosis}</p>}
                {step.service_provider && <p>{step.service_provider}</p>}
                {step.repair_notes && <p>{step.repair_notes}</p>}
                {step.cost_cents !== undefined && (
                  <p>Cost: {formatCurrency(step.cost_cents)}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="maintenance-timeline-empty">No progress updates yet.</p>
      )}
    </section>
  )
}

function MaintenanceUpdateAction({
  record,
  updating,
  disabled,
  onUpdate,
}: {
  record: MaintenanceRecord
  updating: boolean
  disabled: boolean
  onUpdate: (update: MaintenanceUpdate) => Promise<boolean>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const backdropDismiss = useDialogBackdropDismiss()
  const [diagnosis, setDiagnosis] = useState(record.diagnosis ?? '')
  const [serviceProvider, setServiceProvider] = useState(
    record.service_provider ?? '',
  )
  const [repairNotes, setRepairNotes] = useState(record.repair_notes ?? '')
  const [costCents, setCostCents] = useState(String(record.cost_cents ?? 0))
  const isStarting = record.status === 'reported'

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const update: MaintenanceUpdate = isStarting
      ? {
          status: 'in_progress',
          diagnosis: diagnosis.trim(),
          service_provider: serviceProvider.trim(),
        }
      : {
          status: 'completed',
          repair_notes: repairNotes.trim(),
          cost_cents: Number(costCents),
        }

    const updated = await onUpdate(update)
    if (updated) dialog.current?.close()
  }

  return (
    <div className="maintenance-action-row">
      <button
        type="button"
        className="scanner-save-button"
        disabled={disabled || updating}
        onClick={() => dialog.current?.showModal()}
      >
        {isStarting ? 'Start repair' : 'Complete repair'}
      </button>
      <dialog
        {...(updating ? {} : backdropDismiss)}
        ref={dialog}
        className="scanner-dialog maintenance-dialog"
        aria-labelledby={`maintenance-dialog-title-${record.id}`}
        onCancel={(event) => {
          if (updating) event.preventDefault()
        }}
      >
        <header className="scanner-dialog-header">
          <div>
            <h2 id={`maintenance-dialog-title-${record.id}`}>
              {isStarting ? 'Start repair' : 'Complete repair'}
            </h2>
            <p className="scanner-edit-note">
              {record.scanner_name} · {record.asset_tag}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close dialog"
            disabled={updating}
            onClick={() => dialog.current?.close()}
          >
            <XMarkIcon aria-hidden="true" />
          </button>
        </header>
        <div className="maintenance-dialog-issue">
          <span>Reported issue</span>
          <p>{record.issue}</p>
        </div>
        <form className="scanner-edit-form" onSubmit={submit}>
          <div className="scanner-edit-grid maintenance-dialog-fields">
            {isStarting ? (
              <>
                <label>
                  Diagnosis
                  <input
                    required
                    value={diagnosis}
                    disabled={updating}
                    onChange={(event) => setDiagnosis(event.target.value)}
                  />
                </label>
                <label>
                  Service provider
                  <input
                    required
                    value={serviceProvider}
                    disabled={updating}
                    onChange={(event) => setServiceProvider(event.target.value)}
                  />
                </label>
              </>
            ) : (
              <>
                <label className="maintenance-notes-field">
                  Repair notes
                  <textarea
                    required
                    rows={3}
                    value={repairNotes}
                    disabled={updating}
                    onChange={(event) => setRepairNotes(event.target.value)}
                  />
                </label>
                <label>
                  Repair cost (cents)
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={costCents}
                    disabled={updating}
                    onChange={(event) => setCostCents(event.target.value)}
                  />
                </label>
              </>
            )}
          </div>
          <footer className="scanner-edit-actions">
            <button
              type="button"
              className="details-button"
              disabled={updating}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="scanner-save-button"
              disabled={updating}
            >
              {updating && (
                <span className="scanner-button-spinner" aria-hidden="true" />
              )}
              {updating
                ? 'Saving'
                : isStarting
                  ? 'Start repair'
                  : 'Complete repair'}
            </button>
          </footer>
        </form>
      </dialog>
    </div>
  )
}

function MaintenanceStatusBadge({ status }: { status: MaintenanceStatus }) {
  return (
    <span className={`maintenance-status ${status}`}>
      <span aria-hidden="true" />
      {formatStatus(status)}
    </span>
  )
}

function MaintenanceEmptyState({
  filter,
}: {
  filter: 'all' | 'active' | 'completed'
}) {
  const detail =
    filter === 'active'
      ? 'There are no open repairs for this scanner.'
      : filter === 'completed'
        ? 'There are no completed repairs for this scanner.'
        : 'This scanner has no maintenance records yet.'

  return (
    <div className="activity-empty-state maintenance-empty-state" role="status">
      <EmptyStateArt />
      <h3>No maintenance records</h3>
      <p>{detail}</p>
    </div>
  )
}

function formatStatus(status: MaintenanceStatus) {
  return status === 'in_progress'
    ? 'In progress'
    : status.charAt(0).toUpperCase() + status.slice(1)
}

function formatMaintenanceDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value))
}

function formatCurrency(costCents: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'IDR',
  }).format(costCents / 100)
}
