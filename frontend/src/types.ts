export const APPLICATION_STATUSES = [
  'Interested',
  'Applied',
  'Interviewing',
  'Offer',
  'Rejected',
  'Withdrawn',
] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export interface Application {
  id: number
  company: string
  role: string
  location: string | null
  date_posted: string | null
  date_applied: string | null
  status: ApplicationStatus
  job_posting_url: string | null
  job_summary: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ApplicationCreate {
  company: string
  role: string
  location?: string | null
  date_posted?: string | null
  date_applied?: string | null
  status: ApplicationStatus
  job_posting_url?: string | null
  job_summary?: string | null
  notes?: string | null
}

export type ApplicationUpdate = Partial<ApplicationCreate>

export interface Event {
  id: number
  application_id: number
  title: string
  event_date: string
  notes: string | null
  contact_name: string | null
  location: string | null
  created_at: string
  updated_at: string
}

export interface EventCreate {
  title: string
  event_date?: string
  notes?: string | null
  contact_name?: string | null
  location?: string | null
}

export type EventUpdate = Partial<EventCreate>
