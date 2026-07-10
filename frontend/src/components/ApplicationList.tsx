import { useMemo, useState } from 'react'
import { APPLICATION_STATUSES } from '../types'
import type { Application } from '../types'

interface ApplicationListProps {
  applications: Application[]
  onEdit: (application: Application) => void
  onDelete: (id: number) => void
}

function PencilIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      <path d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function formatMMDDYY(month: number, day: number, year: number): string {
  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  const yy = String(year).slice(-2)
  return `${mm}/${dd}/${yy}`
}

// date_applied is a plain "YYYY-MM-DD" string with no time component; parsing
// it via `new Date(...)` and reading local getters can shift it a day off
// depending on the browser's timezone, so parse the parts directly instead.
function formatDateOnly(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number)
  return formatMMDDYY(month, day, year)
}

// updated_at includes a time component, so `new Date(...)` parses it correctly
// (no timezone-shift risk); we only display the date portion, not the time.
function formatDateOnlyFromDateTime(dateTimeString: string): string {
  const date = new Date(dateTimeString)
  return formatMMDDYY(date.getMonth() + 1, date.getDate(), date.getFullYear())
}

const statusStyles: Record<string, string> = {
  Interested: 'bg-gray-100 text-gray-700',
  Applied: 'bg-blue-100 text-blue-700',
  Interviewing: 'bg-amber-100 text-amber-700',
  Offer: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
  Withdrawn: 'bg-gray-100 text-gray-500',
}

type SortColumn =
  | 'company'
  | 'role'
  | 'location'
  | 'status'
  | 'date_applied'
  | 'updated_at'

interface SortState {
  column: SortColumn
  direction: 'asc' | 'desc'
}

const COLUMNS: { key: SortColumn; label: string }[] = [
  { key: 'company', label: 'Company' },
  { key: 'role', label: 'Role' },
  { key: 'location', label: 'Location' },
  { key: 'status', label: 'Status' },
  { key: 'date_applied', label: 'Date Applied' },
  { key: 'updated_at', label: 'Updated' },
]

function getComparableValue(
  app: Application,
  column: SortColumn,
): string | number | null {
  switch (column) {
    case 'company':
      return app.company
    case 'role':
      return app.role
    case 'location':
      return app.location
    case 'date_applied':
      return app.date_applied ? new Date(app.date_applied).getTime() : null
    case 'updated_at':
      return new Date(app.updated_at).getTime()
    case 'status':
      return APPLICATION_STATUSES.indexOf(app.status)
  }
}

// Blank values always sort last, regardless of direction — direction only
// affects the ordering of rows that actually have a value.
function compareApplications(a: Application, b: Application, sort: SortState): number {
  const aValue = getComparableValue(a, sort.column)
  const bValue = getComparableValue(b, sort.column)

  const aBlank = aValue === null || aValue === ''
  const bBlank = bValue === null || bValue === ''
  if (aBlank && bBlank) return 0
  if (aBlank) return 1
  if (bBlank) return -1

  const direction = sort.direction === 'asc' ? 1 : -1
  if (typeof aValue === 'string' && typeof bValue === 'string') {
    return aValue.localeCompare(bValue) * direction
  }
  return ((aValue as number) - (bValue as number)) * direction
}

export function ApplicationList({
  applications,
  onEdit,
  onDelete,
}: ApplicationListProps) {
  const [sort, setSort] = useState<SortState | null>(null)

  const sortedApplications = useMemo(() => {
    if (!sort) return applications
    return [...applications].sort((a, b) => compareApplications(a, b, sort))
  }, [applications, sort])

  function handleSort(column: SortColumn) {
    setSort((prev) => {
      if (prev?.column === column) {
        return { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
      }
      return { column, direction: 'asc' }
    })
  }

  if (applications.length === 0) {
    return (
      <p className="text-gray-500">No applications yet. Add one to get started.</p>
    )
  }

  return (
    <table className="w-full border-collapse overflow-hidden rounded-lg bg-white shadow-sm">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50 text-left text-sm text-gray-600">
          {COLUMNS.map(({ key, label }) => (
            <th
              key={key}
              onClick={() => handleSort(key)}
              className="cursor-pointer select-none px-4 py-2 font-medium hover:text-gray-900"
            >
              {label}
              {sort?.column === key && (
                <span className="ml-1">{sort.direction === 'asc' ? '▲' : '▼'}</span>
              )}
            </th>
          ))}
          <th className="px-4 py-2 font-medium" />
        </tr>
      </thead>
      <tbody>
        {sortedApplications.map((app) => (
          <tr
            key={app.id}
            className="border-b border-gray-100 text-sm text-gray-800 hover:bg-gray-50"
          >
            <td className="px-4 py-2">{app.company}</td>
            <td className="px-4 py-2">{app.role}</td>
            <td className="px-4 py-2">{app.location ?? '—'}</td>
            <td className="px-4 py-2">
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusStyles[app.status]}`}
              >
                {app.status}
              </span>
            </td>
            <td className="px-4 py-2">
              {app.date_applied ? formatDateOnly(app.date_applied) : '—'}
            </td>
            <td className="px-4 py-2">{formatDateOnlyFromDateTime(app.updated_at)}</td>
            <td className="px-4 py-2 text-right">
              <button
                onClick={() => onEdit(app)}
                aria-label="Edit application"
                title="Edit"
                className="mr-3 inline-flex text-blue-600 hover:text-blue-800"
              >
                <PencilIcon />
              </button>
              <button
                onClick={() => onDelete(app.id)}
                aria-label="Delete application"
                title="Delete"
                className="inline-flex text-red-600 hover:text-red-800"
              >
                <TrashIcon />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
