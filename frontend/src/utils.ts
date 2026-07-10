import type { Application, ApplicationCreate } from './types'

function formatMMDDYY(month: number, day: number, year: number): string {
  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  const yy = String(year).slice(-2)
  return `${mm}/${dd}/${yy}`
}

// Date-only fields are plain "YYYY-MM-DD" strings with no time component;
// parsing them via `new Date(...)` and reading local getters can shift them a
// day off depending on the browser's timezone, so parse the parts directly.
export function formatDateOnly(dateString: string): string {
  const [year, month, day] = dateString.split('-').map(Number)
  return formatMMDDYY(month, day, year)
}

// Backend timestamps (created_at/updated_at) are UTC but serialized without a
// timezone marker; append 'Z' (when absent) so Date parses them as UTC, then
// the local getters convert to the viewer's timezone for display.
export function formatDateOnlyFromDateTime(dateTimeString: string): string {
  const utcString = /[Zz]|[+-]\d{2}:\d{2}$/.test(dateTimeString)
    ? dateTimeString
    : `${dateTimeString}Z`
  const date = new Date(utcString)
  return formatMMDDYY(date.getMonth() + 1, date.getDate(), date.getFullYear())
}

export function toFormData(app?: Application): ApplicationCreate {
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
