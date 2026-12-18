import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import type { OverviewResponse } from '../types/overview'

export function ScannerChart({
  scanners,
}: {
  scanners: OverviewResponse['scanners']
}) {
  const statuses = [
    { name: 'Available', value: scanners.available, color: '#3ba889' },
    { name: 'In use', value: scanners.in_use, color: '#7565d9' },
    { name: 'Maintenance', value: scanners.maintenance, color: '#e5a64b' },
    { name: 'Broken', value: scanners.broken, color: '#df7785' },
  ]
  const visible = statuses.filter((status) => status.value > 0)

  return (
    <section className="panel status-panel">
      <div className="panel-header">
        <h2>Scanner status</h2>
        <p>Fleet distribution</p>
      </div>
      <div
        className="chart-wrap"
        role="img"
        aria-label={statuses.map((s) => `${s.name}: ${s.value}`).join(', ')}
      >
        {visible.length > 0 ? (
          <PieChart width={190} height={190}>
            <Pie
              data={visible}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={83}
              paddingAngle={5}
              cornerRadius={11}
              isAnimationActive={false}
            >
              {visible.map((status) => (
                <Cell key={status.name} fill={status.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                border: '1px solid #e5e7eb',
                borderRadius: 10,
                fontSize: 12,
              }}
            />
          </PieChart>
        ) : (
          <div className="empty-chart" />
        )}
        <div className="chart-center">
          <strong>{scanners.total}</strong>
          <span>Scanners</span>
        </div>
      </div>
      <div className="status-list">
        {statuses.map((status) => (
          <div className="status-row" key={status.name}>
            <span>
              <i style={{ background: status.color }} />
              {status.name}
            </span>
            <strong>{status.value}</strong>
          </div>
        ))}
      </div>
    </section>
  )
}
