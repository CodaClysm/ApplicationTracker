from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class ApplicationStatus(str, Enum):
    INTERESTED = "Interested"
    APPLIED = "Applied"
    INTERVIEWING = "Interviewing"
    OFFER = "Offer"
    REJECTED = "Rejected"
    WITHDRAWN = "Withdrawn"


class ApplicationBase(BaseModel):
    company: str
    role: str
    location: Optional[str] = None
    date_posted: Optional[date] = None
    date_applied: Optional[date] = None
    status: ApplicationStatus
    job_posting_url: Optional[str] = None
    job_summary: Optional[str] = None
    notes: Optional[str] = None


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    location: Optional[str] = None
    date_posted: Optional[date] = None
    date_applied: Optional[date] = None
    status: Optional[ApplicationStatus] = None
    job_posting_url: Optional[str] = None
    job_summary: Optional[str] = None
    notes: Optional[str] = None


class ApplicationRead(ApplicationBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EventBase(BaseModel):
    title: str
    event_date: date = Field(default_factory=date.today)
    notes: Optional[str] = None
    contact_name: Optional[str] = None
    location: Optional[str] = None


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    title: Optional[str] = None
    event_date: Optional[date] = None
    notes: Optional[str] = None
    contact_name: Optional[str] = None
    location: Optional[str] = None


class EventRead(EventBase):
    id: int
    application_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
