from sqlalchemy import Column, Date, DateTime, Integer, String, Text, func

from app.database import Base


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    company = Column(String, nullable=False)
    role = Column(String, nullable=False)
    location = Column(String, nullable=True)
    date_posted = Column(Date, nullable=True)
    date_applied = Column(Date, nullable=True)
    status = Column(String, nullable=False)
    job_posting_url = Column(String, nullable=True)
    job_summary = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
