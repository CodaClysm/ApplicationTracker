import { APPLICATION_STATUSES } from '../types'
import type { ApplicationStatus } from '../types'

interface ApplicationFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  statusFilter: ApplicationStatus | 'All'
  onStatusFilterChange: (value: ApplicationStatus | 'All') => void
}

export function ApplicationFilters({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: ApplicationFiltersProps) {
  return (
    <div className="mb-4 flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm">
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search by company or role..."
        className="flex-1 rounded border border-gray-300 px-3 py-1.5 text-sm"
      />
      <select
        value={statusFilter}
        onChange={(e) =>
          onStatusFilterChange(e.target.value as ApplicationStatus | 'All')
        }
        className="rounded border border-gray-300 px-3 py-1.5 text-sm"
      >
        <option value="All">All statuses</option>
        {APPLICATION_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>
    </div>
  )
}
