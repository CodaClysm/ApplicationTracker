import type { Application } from '../types'

interface ApplicationListProps {
  applications: Application[]
  onEdit: (application: Application) => void
  onDelete: (id: number) => void
}

const statusStyles: Record<string, string> = {
  Interested: 'bg-gray-100 text-gray-700',
  Applied: 'bg-blue-100 text-blue-700',
  Interviewing: 'bg-amber-100 text-amber-700',
  Offer: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
  Withdrawn: 'bg-gray-100 text-gray-500',
}

export function ApplicationList({
  applications,
  onEdit,
  onDelete,
}: ApplicationListProps) {
  if (applications.length === 0) {
    return (
      <p className="text-gray-500">No applications yet. Add one to get started.</p>
    )
  }

  return (
    <table className="w-full border-collapse overflow-hidden rounded-lg bg-white shadow-sm">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50 text-left text-sm text-gray-600">
          <th className="px-4 py-2 font-medium">Company</th>
          <th className="px-4 py-2 font-medium">Role</th>
          <th className="px-4 py-2 font-medium">Location</th>
          <th className="px-4 py-2 font-medium">Status</th>
          <th className="px-4 py-2 font-medium">Date Applied</th>
          <th className="px-4 py-2 font-medium" />
        </tr>
      </thead>
      <tbody>
        {applications.map((app) => (
          <tr key={app.id} className="border-b border-gray-100 text-sm text-gray-800">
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
            <td className="px-4 py-2">{app.date_applied ?? '—'}</td>
            <td className="px-4 py-2 text-right">
              <button
                onClick={() => onEdit(app)}
                className="mr-3 text-blue-600 hover:underline"
              >
                Edit
              </button>
              <button
                onClick={() => onDelete(app.id)}
                className="text-red-600 hover:underline"
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
