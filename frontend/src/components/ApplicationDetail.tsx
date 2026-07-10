import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Autocomplete } from './Autocomplete'
import { ThemeToggle } from './ThemeToggle'
import { formatDateOnly, toFormData } from '../utils'
import { createEvent, deleteEvent, listEvents, updateEvent } from '../api/events'
import { updateApplication } from '../api/applications'
import { APPLICATION_STATUSES } from '../types'
import type { Theme } from '../hooks/useTheme'
import type { Application, ApplicationCreate, Event, EventCreate } from '../types'

interface ApplicationDetailProps {
  application: Application
  onClose: () => void
  onSaved: () => Promise<void> | void
  companyOptions: string[]
  roleOptions: string[]
  locationOptions: string[]
  theme: Theme
  onToggleTheme: () => void
}

// Uniform row shape for the events table covering both persisted events and
// new rows that haven't been created on the backend yet (id === null).
// clientId is a purely client-side key so React keys and edit-mode tracking
// stay stable across a row gaining its real id on save.
interface DraftEvent {
  clientId: string
  id: number | null
  title: string
  event_date: string
  notes: string
  contact_name: string
  location: string
}

function eventToDraft(event: Event): DraftEvent {
  return {
    clientId: String(event.id),
    id: event.id,
    title: event.title,
    event_date: event.event_date,
    notes: event.notes ?? '',
    contact_name: event.contact_name ?? '',
    location: event.location ?? '',
  }
}

function toEventPayload(draft: DraftEvent): EventCreate {
  return {
    title: draft.title.trim(),
    event_date: draft.event_date,
    notes: draft.notes || null,
    contact_name: draft.contact_name || null,
    location: draft.location || null,
  }
}

function toApplicationPayload(data: ApplicationCreate): ApplicationCreate {
  return {
    ...data,
    location: data.location || null,
    date_posted: data.date_posted || null,
    date_applied: data.date_applied || null,
    job_posting_url: data.job_posting_url || null,
    job_summary: data.job_summary || null,
    notes: data.notes || null,
  }
}

// Today's local date as "YYYY-MM-DD". Built from local getters rather than
// toISOString(), which is UTC and can roll to the wrong day near midnight.
function todayDateString(): string {
  const now = new Date()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${mm}-${dd}`
}

type EventSortColumn = 'title' | 'event_date' | 'contact_name' | 'location'

interface EventSortState {
  column: EventSortColumn
  direction: 'asc' | 'desc'
}

const EVENT_COLUMNS: { key: EventSortColumn; label: string }[] = [
  { key: 'title', label: 'Event' },
  { key: 'event_date', label: 'Date' },
  { key: 'contact_name', label: 'Contact' },
  { key: 'location', label: 'Location' },
]

// Blank values always sort last, regardless of direction — same rule as the
// applications table.
function compareEvents(a: DraftEvent, b: DraftEvent, sort: EventSortState): number {
  const aValue = a[sort.column]
  const bValue = b[sort.column]

  const aBlank = aValue === ''
  const bBlank = bValue === ''
  if (aBlank && bBlank) return 0
  if (aBlank) return 1
  if (bBlank) return -1

  const direction = sort.direction === 'asc' ? 1 : -1
  return aValue.localeCompare(bValue) * direction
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

function CheckIcon() {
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
      <path d="M4.5 12.75l6 6 9-13.5" />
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

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 transition-transform ${expanded ? 'rotate-90' : ''}`}
    >
      <path d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  )
}

const inlineInputClass =
  'w-full rounded border border-transparent bg-white px-2 py-1 text-sm ' +
  'focus:border-blue-400 focus:outline-none dark:bg-gray-800 dark:text-gray-100'

// Textarea that grows with its content so long interview notes never scroll
// inside a tiny box; height re-syncs whenever the value changes.
function AutoGrowTextarea({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="min-h-40 w-full resize-none rounded border border-gray-300 bg-white p-3 text-sm focus:border-blue-400 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
    />
  )
}

export function ApplicationDetail({
  application,
  onClose,
  onSaved,
  companyOptions,
  roleOptions,
  locationOptions,
  theme,
  onToggleTheme,
}: ApplicationDetailProps) {
  const [savedAppData, setSavedAppData] = useState<ApplicationCreate>(() =>
    toFormData(application),
  )
  const [draftAppData, setDraftAppData] = useState<ApplicationCreate>(() =>
    toFormData(application),
  )
  const [savedEvents, setSavedEvents] = useState<DraftEvent[]>([])
  const [draftEvents, setDraftEvents] = useState<DraftEvent[]>([])
  const [editingClientId, setEditingClientId] = useState<string | null>(null)
  const [expandedClientId, setExpandedClientId] = useState<string | null>(null)
  const [eventSort, setEventSort] = useState<EventSortState | null>(null)
  const [loadingEvents, setLoadingEvents] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoadingEvents(true)
      setError(null)
      try {
        const events = await listEvents(application.id)
        if (cancelled) return
        const drafts = events.map(eventToDraft)
        setSavedEvents(drafts)
        setDraftEvents(drafts)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load events')
        }
      } finally {
        if (!cancelled) setLoadingEvents(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [application.id])

  const appDirty = useMemo(
    () => JSON.stringify(draftAppData) !== JSON.stringify(savedAppData),
    [draftAppData, savedAppData],
  )
  const eventsDirty = useMemo(
    () => JSON.stringify(draftEvents) !== JSON.stringify(savedEvents),
    [draftEvents, savedEvents],
  )
  const isDirty = appDirty || eventsDirty

  useEffect(() => {
    if (!isDirty) return
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  const sortedEvents = useMemo(() => {
    if (!eventSort) return draftEvents
    return [...draftEvents].sort((a, b) => compareEvents(a, b, eventSort))
  }, [draftEvents, eventSort])

  function handleEventSort(column: EventSortColumn) {
    setEventSort((prev) => {
      if (prev?.column === column) {
        return { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
      }
      return { column, direction: 'asc' }
    })
  }

  function isRowDirty(draft: DraftEvent): boolean {
    if (draft.id === null) return true
    const saved = savedEvents.find((e) => e.id === draft.id)
    return !saved || JSON.stringify(saved) !== JSON.stringify(draft)
  }

  function updateDraftEvent(clientId: string, patch: Partial<DraftEvent>) {
    setDraftEvents((prev) =>
      prev.map((e) => (e.clientId === clientId ? { ...e, ...patch } : e)),
    )
  }

  function handleAddEvent() {
    const clientId = crypto.randomUUID()
    const draft: DraftEvent = {
      clientId,
      id: null,
      title: '',
      event_date: todayDateString(),
      notes: '',
      contact_name: '',
      location: '',
    }
    setDraftEvents((prev) => [...prev, draft])
    setEditingClientId(clientId)
  }

  async function handleDeleteEvent(draft: DraftEvent) {
    if (draft.id === null) {
      setDraftEvents((prev) => prev.filter((e) => e.clientId !== draft.clientId))
      if (editingClientId === draft.clientId) setEditingClientId(null)
      if (expandedClientId === draft.clientId) setExpandedClientId(null)
      return
    }
    if (!confirm('Delete this event?')) return
    setError(null)
    try {
      await deleteEvent(application.id, draft.id)
      setDraftEvents((prev) => prev.filter((e) => e.clientId !== draft.clientId))
      setSavedEvents((prev) => prev.filter((e) => e.id !== draft.id))
      if (editingClientId === draft.clientId) setEditingClientId(null)
      if (expandedClientId === draft.clientId) setExpandedClientId(null)
      // The backend bumps the application's updated_at on event deletes too,
      // so refresh the home list to reflect it.
      await onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event')
    }
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      if (appDirty) {
        await updateApplication(application.id, toApplicationPayload(draftAppData))
        // The PATCH succeeded, so what we sent is what the server now has;
        // reset the snapshot locally rather than re-fetching (the fresh
        // Application also flows back down via onSaved -> refresh -> prop).
        setSavedAppData({ ...draftAppData })
      }
      // Persist events one at a time, committing each success into local
      // state immediately so a failure partway through never re-sends (and
      // never duplicates) the rows that already saved.
      for (const draft of draftEvents) {
        if (draft.id === null) {
          if (!draft.title.trim()) continue
          const created = await createEvent(application.id, toEventPayload(draft))
          const committed = { ...eventToDraft(created), clientId: draft.clientId }
          setDraftEvents((prev) =>
            prev.map((e) => (e.clientId === draft.clientId ? committed : e)),
          )
          setSavedEvents((prev) => [...prev, committed])
        } else {
          const saved = savedEvents.find((e) => e.id === draft.id)
          if (saved && JSON.stringify(saved) !== JSON.stringify(draft)) {
            const updated = await updateEvent(
              application.id,
              draft.id,
              toEventPayload(draft),
            )
            const committed = { ...eventToDraft(updated), clientId: draft.clientId }
            setDraftEvents((prev) =>
              prev.map((e) => (e.clientId === draft.clientId ? committed : e)),
            )
            setSavedEvents((prev) =>
              prev.map((e) => (e.id === draft.id ? committed : e)),
            )
          }
        }
      }
      // Drop never-typed-in blank rows so they don't keep the page dirty.
      setDraftEvents((prev) => prev.filter((e) => e.id !== null || e.title.trim()))
      setEditingClientId(null)
      await onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  function handleClose() {
    if (isDirty && !confirm('You have unsaved changes. Discard them?')) return
    onClose()
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="sticky top-0 z-20 border-b border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-8 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={handleClose}
              className="rounded px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              &larr; Back
            </button>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              {savedAppData.company}
              <span className="font-normal text-gray-500 dark:text-gray-400">
                {' '}
                — {savedAppData.role}
              </span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {isDirty && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                Unsaved changes
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={!isDirty || saving}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-8 py-6">
        {error && (
          <p className="mb-4 rounded bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </p>
        )}

        <section className="mb-8 rounded-lg bg-white p-6 shadow-sm dark:bg-gray-800">
          <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">
            Application
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Company
              <Autocomplete
                required
                value={draftAppData.company}
                onChange={(value) =>
                  setDraftAppData((prev) => ({ ...prev, company: value }))
                }
                options={companyOptions}
              />
            </label>
            <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Role
              <Autocomplete
                required
                value={draftAppData.role}
                onChange={(value) =>
                  setDraftAppData((prev) => ({ ...prev, role: value }))
                }
                options={roleOptions}
              />
            </label>
            <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Location
              <Autocomplete
                value={draftAppData.location ?? ''}
                onChange={(value) =>
                  setDraftAppData((prev) => ({ ...prev, location: value }))
                }
                options={locationOptions}
              />
            </label>
            <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Status
              <select
                value={draftAppData.status}
                onChange={(e) =>
                  setDraftAppData((prev) => ({
                    ...prev,
                    status: e.target.value as ApplicationCreate['status'],
                  }))
                }
                className="mt-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Date Posted
              <input
                type="date"
                value={draftAppData.date_posted ?? ''}
                onChange={(e) =>
                  setDraftAppData((prev) => ({ ...prev, date_posted: e.target.value }))
                }
                className="mt-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Date Applied
              <input
                type="date"
                value={draftAppData.date_applied ?? ''}
                onChange={(e) =>
                  setDraftAppData((prev) => ({
                    ...prev,
                    date_applied: e.target.value,
                  }))
                }
                className="mt-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="col-span-2 flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Job Posting URL
              <input
                value={draftAppData.job_posting_url ?? ''}
                onChange={(e) =>
                  setDraftAppData((prev) => ({
                    ...prev,
                    job_posting_url: e.target.value,
                  }))
                }
                className="mt-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="col-span-2 flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Job Summary
              <textarea
                value={draftAppData.job_summary ?? ''}
                onChange={(e) =>
                  setDraftAppData((prev) => ({ ...prev, job_summary: e.target.value }))
                }
                rows={3}
                className="mt-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="col-span-2 flex flex-col text-sm text-gray-700 dark:text-gray-300">
              Notes
              <textarea
                value={draftAppData.notes ?? ''}
                onChange={(e) =>
                  setDraftAppData((prev) => ({ ...prev, notes: e.target.value }))
                }
                rows={3}
                className="mt-1 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Events
            </h2>
            <button
              onClick={handleAddEvent}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              + Add Event
            </button>
          </div>

          {loadingEvents ? (
            <p className="text-gray-500 dark:text-gray-400">Loading events...</p>
          ) : draftEvents.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">
              No events yet. Add one to start tracking interviews and follow-ups.
            </p>
          ) : (
            <table className="w-full border-collapse overflow-hidden rounded-lg bg-white shadow-sm dark:bg-gray-800">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
                  <th className="w-6 px-2 py-2" />
                  {EVENT_COLUMNS.map(({ key, label }) => (
                    <th
                      key={key}
                      onClick={() => handleEventSort(key)}
                      className="cursor-pointer select-none px-4 py-2 font-medium hover:text-gray-900 dark:hover:text-gray-100"
                    >
                      {label}
                      {eventSort?.column === key && (
                        <span className="ml-1">
                          {eventSort.direction === 'asc' ? '▲' : '▼'}
                        </span>
                      )}
                    </th>
                  ))}
                  <th className="px-4 py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {sortedEvents.map((draft) => {
                  const isEditing = editingClientId === draft.clientId
                  const isExpanded = isEditing || expandedClientId === draft.clientId
                  const rowDirty = isRowDirty(draft)
                  return (
                    <Fragment key={draft.clientId}>
                    <tr
                      onClick={() => {
                        if (!isEditing) setEditingClientId(draft.clientId)
                      }}
                      className={`text-sm text-gray-800 dark:text-gray-200 ${
                        isExpanded ? '' : 'border-b border-gray-100 dark:border-gray-700'
                      } ${
                        isEditing
                          ? 'bg-blue-50 dark:bg-blue-900/20'
                          : 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <td className="w-12 whitespace-nowrap px-2 py-2 text-center">
                        {rowDirty && (
                          <span
                            title="Unsaved"
                            className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-400"
                          />
                        )}
                        {!isEditing && draft.notes !== '' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setExpandedClientId((prev) =>
                                prev === draft.clientId ? null : draft.clientId,
                              )
                            }}
                            aria-label={isExpanded ? 'Hide notes' : 'Show notes'}
                            title={isExpanded ? 'Hide notes' : 'Show notes'}
                            className="inline-flex align-middle text-gray-400 hover:text-gray-700 dark:text-gray-500 dark:hover:text-gray-300"
                          >
                            <ChevronIcon expanded={isExpanded} />
                          </button>
                        )}
                      </td>
                      {isEditing ? (
                        <>
                          <td className="px-2 py-1.5">
                            <input
                              autoFocus
                              placeholder="e.g. Phone screen"
                              value={draft.title}
                              onChange={(e) =>
                                updateDraftEvent(draft.clientId, {
                                  title: e.target.value,
                                })
                              }
                              className={inlineInputClass}
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="date"
                              value={draft.event_date}
                              onChange={(e) =>
                                updateDraftEvent(draft.clientId, {
                                  event_date: e.target.value,
                                })
                              }
                              className={inlineInputClass}
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              placeholder="Contact"
                              value={draft.contact_name}
                              onChange={(e) =>
                                updateDraftEvent(draft.clientId, {
                                  contact_name: e.target.value,
                                })
                              }
                              className={inlineInputClass}
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              placeholder="Zoom, phone, address..."
                              value={draft.location}
                              onChange={(e) =>
                                updateDraftEvent(draft.clientId, {
                                  location: e.target.value,
                                })
                              }
                              className={inlineInputClass}
                            />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-2">
                            {draft.title || (
                              <span className="text-gray-400 dark:text-gray-500">
                                Untitled
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2">
                            {formatDateOnly(draft.event_date)}
                          </td>
                          <td className="px-4 py-2">{draft.contact_name || '—'}</td>
                          <td className="px-4 py-2">{draft.location || '—'}</td>
                        </>
                      )}
                      <td className="whitespace-nowrap px-4 py-2 text-right">
                        {isEditing ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingClientId(null)
                              // Keep the notes open in read mode so what was
                              // just written can be reviewed.
                              setExpandedClientId(
                                draft.notes !== '' ? draft.clientId : null,
                              )
                            }}
                            aria-label="Done editing"
                            title="Done"
                            className="mr-3 inline-flex text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                          >
                            <CheckIcon />
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setEditingClientId(draft.clientId)
                            }}
                            aria-label="Edit event"
                            title="Edit"
                            className="mr-3 inline-flex text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                          >
                            <PencilIcon />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteEvent(draft)
                          }}
                          aria-label="Delete event"
                          title="Delete"
                          className="inline-flex text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                        >
                          <TrashIcon />
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr
                        className={`border-b border-gray-100 dark:border-gray-700 ${
                          isEditing
                            ? 'bg-blue-50 dark:bg-blue-900/20'
                            : 'bg-gray-50/50 dark:bg-gray-700/30'
                        }`}
                      >
                        <td colSpan={6} className="px-4 pb-3 pt-0">
                          {isEditing ? (
                            <AutoGrowTextarea
                              value={draft.notes}
                              onChange={(value) =>
                                updateDraftEvent(draft.clientId, { notes: value })
                              }
                              placeholder="Interview notes — topics discussed, questions asked, impressions, next steps..."
                            />
                          ) : (
                            <div className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded p-3 text-sm text-gray-700 dark:text-gray-300">
                              {draft.notes}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  )
}
