import { useEffect, useState } from 'react'
import { ApplicationForm } from './components/ApplicationForm'
import { ApplicationList } from './components/ApplicationList'
import {
  createApplication,
  deleteApplication,
  listApplications,
  updateApplication,
} from './api/applications'
import type { Application, ApplicationCreate } from './types'

function App() {
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingApplication, setEditingApplication] = useState<Application | null>(
    null,
  )
  const [isFormOpen, setIsFormOpen] = useState(false)

  useEffect(() => {
    refreshApplications()
  }, [])

  async function refreshApplications() {
    setLoading(true)
    setError(null)
    try {
      setApplications(await listApplications())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  function openCreateForm() {
    setEditingApplication(null)
    setIsFormOpen(true)
  }

  function openEditForm(application: Application) {
    setEditingApplication(application)
    setIsFormOpen(true)
  }

  async function handleSubmit(data: ApplicationCreate) {
    if (editingApplication) {
      await updateApplication(editingApplication.id, data)
    } else {
      await createApplication(data)
    }
    setIsFormOpen(false)
    await refreshApplications()
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this application?')) return
    await deleteApplication(id)
    await refreshApplications()
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-semibold text-gray-900">
            Job Application Tracker
          </h1>
          <button
            onClick={openCreateForm}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Add Application
          </button>
        </div>

        {error && (
          <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>
        )}

        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <ApplicationList
            applications={applications}
            onEdit={openEditForm}
            onDelete={handleDelete}
          />
        )}

        {isFormOpen && (
          <ApplicationForm
            initialData={editingApplication ?? undefined}
            onSubmit={handleSubmit}
            onCancel={() => setIsFormOpen(false)}
          />
        )}
      </div>
    </div>
  )
}

export default App
