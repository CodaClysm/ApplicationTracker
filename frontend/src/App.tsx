import { useEffect, useMemo, useState } from 'react'
import { ApplicationDetail } from './components/ApplicationDetail'
import { ApplicationFilters } from './components/ApplicationFilters'
import { ApplicationForm } from './components/ApplicationForm'
import { ApplicationList } from './components/ApplicationList'
import { ThemeToggle } from './components/ThemeToggle'
import { useTheme } from './hooks/useTheme'
import {
  createApplication,
  deleteApplication,
  listApplications,
} from './api/applications'
import type { Application, ApplicationCreate, ApplicationStatus } from './types'

function distinctSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b))
}

function App() {
  const { theme, toggleTheme } = useTheme()
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [detailApplicationId, setDetailApplicationId] = useState<number | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'All'>('All')

  const filteredApplications = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return applications.filter((app) => {
      if (statusFilter !== 'All' && app.status !== statusFilter) return false
      if (!query) return true
      return (
        app.company.toLowerCase().includes(query) ||
        app.role.toLowerCase().includes(query)
      )
    })
  }, [applications, searchQuery, statusFilter])

  const companyOptions = useMemo(
    () => distinctSorted(applications.map((app) => app.company)),
    [applications],
  )
  const roleOptions = useMemo(
    () => distinctSorted(applications.map((app) => app.role)),
    [applications],
  )
  const detailApplication = useMemo(
    () => applications.find((app) => app.id === detailApplicationId) ?? null,
    [applications, detailApplicationId],
  )

  const locationOptions = useMemo(
    () =>
      distinctSorted(
        applications
          .map((app) => app.location)
          .filter((location): location is string => Boolean(location)),
      ),
    [applications],
  )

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
    setIsFormOpen(true)
  }

  function openDetail(application: Application) {
    setDetailApplicationId(application.id)
  }

  function closeDetail() {
    setDetailApplicationId(null)
  }

  async function handleSubmit(data: ApplicationCreate) {
    await createApplication(data)
    setIsFormOpen(false)
    await refreshApplications()
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this application?')) return
    await deleteApplication(id)
    await refreshApplications()
  }

  if (detailApplication) {
    return (
      <ApplicationDetail
        application={detailApplication}
        onClose={closeDetail}
        onSaved={refreshApplications}
        companyOptions={companyOptions}
        roleOptions={roleOptions}
        locationOptions={locationOptions}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8 dark:bg-gray-900">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
            Job Application Tracker
          </h1>
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
            <button
              onClick={openCreateForm}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              + Add Application
            </button>
          </div>
        </div>

        {error && (
          <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>
        )}

        <ApplicationFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
        />

        {loading ? (
          <p className="text-gray-500 dark:text-gray-400">Loading...</p>
        ) : (
          <ApplicationList
            applications={filteredApplications}
            onEdit={openDetail}
            onDelete={handleDelete}
          />
        )}

        {isFormOpen && (
          <ApplicationForm
            onSubmit={handleSubmit}
            onCancel={() => setIsFormOpen(false)}
            companyOptions={companyOptions}
            roleOptions={roleOptions}
            locationOptions={locationOptions}
          />
        )}
      </div>
    </div>
  )
}

export default App
