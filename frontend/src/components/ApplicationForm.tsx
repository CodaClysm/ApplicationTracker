import { useState, type FormEvent } from 'react'
import { Autocomplete } from './Autocomplete'
import { APPLICATION_STATUSES } from '../types'
import type { Application, ApplicationCreate } from '../types'

interface ApplicationFormProps {
  initialData?: Application
  onSubmit: (data: ApplicationCreate) => Promise<void>
  onCancel: () => void
  companyOptions: string[]
  roleOptions: string[]
  locationOptions: string[]
}

function toFormData(app?: Application): ApplicationCreate {
  if (!app) {
    return {
      company: '',
      role: '',
      location: '',
      date_posted: '',
      date_applied: '',
      status: 'Interested',
      job_posting_url: '',
      job_summary: '',
      notes: '',
    }
  }
  return {
    company: app.company,
    role: app.role,
    location: app.location ?? '',
    date_posted: app.date_posted ?? '',
    date_applied: app.date_applied ?? '',
    status: app.status,
    job_posting_url: app.job_posting_url ?? '',
    job_summary: app.job_summary ?? '',
    notes: app.notes ?? '',
  }
}

export function ApplicationForm({
  initialData,
  onSubmit,
  onCancel,
  companyOptions,
  roleOptions,
  locationOptions,
}: ApplicationFormProps) {
  const [formData, setFormData] = useState<ApplicationCreate>(toFormData(initialData))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit({
        ...formData,
        location: formData.location || null,
        date_posted: formData.date_posted || null,
        date_applied: formData.date_applied || null,
        job_posting_url: formData.job_posting_url || null,
        job_summary: formData.job_summary || null,
        notes: formData.notes || null,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-lg bg-white p-6 shadow-lg"
      >
        <h2 className="mb-4 text-xl font-semibold text-gray-900">
          {initialData ? 'Edit Application' : 'Add Application'}
        </h2>

        {error && (
          <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col text-sm text-gray-700">
            Company
            <Autocomplete
              required
              value={formData.company}
              onChange={(value) =>
                setFormData((prev) => ({ ...prev, company: value }))
              }
              options={companyOptions}
            />
          </label>
          <label className="flex flex-col text-sm text-gray-700">
            Role
            <Autocomplete
              required
              value={formData.role}
              onChange={(value) => setFormData((prev) => ({ ...prev, role: value }))}
              options={roleOptions}
            />
          </label>
          <label className="flex flex-col text-sm text-gray-700">
            Location
            <Autocomplete
              value={formData.location ?? ''}
              onChange={(value) =>
                setFormData((prev) => ({ ...prev, location: value }))
              }
              options={locationOptions}
            />
          </label>
          <label className="flex flex-col text-sm text-gray-700">
            Status
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  status: e.target.value as ApplicationCreate['status'],
                }))
              }
              className="mt-1 rounded border border-gray-300 px-2 py-1"
            >
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col text-sm text-gray-700">
            Date Posted
            <input
              type="date"
              value={formData.date_posted ?? ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, date_posted: e.target.value }))
              }
              className="mt-1 rounded border border-gray-300 px-2 py-1"
            />
          </label>
          <label className="flex flex-col text-sm text-gray-700">
            Date Applied
            <input
              type="date"
              value={formData.date_applied ?? ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, date_applied: e.target.value }))
              }
              className="mt-1 rounded border border-gray-300 px-2 py-1"
            />
          </label>
          <label className="col-span-2 flex flex-col text-sm text-gray-700">
            Job Posting URL
            <input
              value={formData.job_posting_url ?? ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, job_posting_url: e.target.value }))
              }
              className="mt-1 rounded border border-gray-300 px-2 py-1"
            />
          </label>
          <label className="col-span-2 flex flex-col text-sm text-gray-700">
            Job Summary
            <textarea
              value={formData.job_summary ?? ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, job_summary: e.target.value }))
              }
              rows={2}
              className="mt-1 rounded border border-gray-300 px-2 py-1"
            />
          </label>
          <label className="col-span-2 flex flex-col text-sm text-gray-700">
            Notes
            <textarea
              value={formData.notes ?? ''}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
              rows={2}
              className="mt-1 rounded border border-gray-300 px-2 py-1"
            />
          </label>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  )
}
