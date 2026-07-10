from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas


def get_application(db: Session, application_id: int) -> models.Application | None:
    return db.get(models.Application, application_id)


def get_applications(db: Session) -> list[models.Application]:
    return (
        db.query(models.Application)
        .order_by(models.Application.date_applied.desc())
        .all()
    )


def create_application(
    db: Session, application: schemas.ApplicationCreate
) -> models.Application:
    db_application = models.Application(**application.model_dump())
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return db_application


def update_application(
    db: Session,
    db_application: models.Application,
    application: schemas.ApplicationUpdate,
) -> models.Application:
    update_data = application.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_application, field, value)
    db.commit()
    db.refresh(db_application)
    return db_application


def delete_application(db: Session, db_application: models.Application) -> None:
    db.delete(db_application)
    db.commit()


# Event activity should be visible in the parent application's updated_at
# (the home page's "Updated" column), which onupdate alone won't do since
# event writes never modify the applications row itself.
def _touch_application(db: Session, application_id: int) -> None:
    db_application = db.get(models.Application, application_id)
    if db_application is not None:
        db_application.updated_at = func.now()


def get_event(db: Session, event_id: int) -> models.Event | None:
    return db.get(models.Event, event_id)


def get_events_for_application(db: Session, application_id: int) -> list[models.Event]:
    return (
        db.query(models.Event)
        .filter(models.Event.application_id == application_id)
        .order_by(models.Event.event_date.desc())
        .all()
    )


def create_event(
    db: Session, application_id: int, event: schemas.EventCreate
) -> models.Event:
    db_event = models.Event(application_id=application_id, **event.model_dump())
    db.add(db_event)
    _touch_application(db, application_id)
    db.commit()
    db.refresh(db_event)
    return db_event


def update_event(
    db: Session, db_event: models.Event, event: schemas.EventUpdate
) -> models.Event:
    update_data = event.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_event, field, value)
    _touch_application(db, db_event.application_id)
    db.commit()
    db.refresh(db_event)
    return db_event


def delete_event(db: Session, db_event: models.Event) -> None:
    _touch_application(db, db_event.application_id)
    db.delete(db_event)
    db.commit()
