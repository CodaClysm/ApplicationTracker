from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import crud, schemas
from app.database import get_db

router = APIRouter(prefix="/applications/{application_id}/events", tags=["events"])


def _get_application_or_404(application_id: int, db: Session):
    db_application = crud.get_application(db, application_id)
    if db_application is None:
        raise HTTPException(status_code=404, detail="Application not found")
    return db_application


@router.get("", response_model=list[schemas.EventRead])
def list_events(application_id: int, db: Session = Depends(get_db)):
    _get_application_or_404(application_id, db)
    return crud.get_events_for_application(db, application_id)


@router.post("", response_model=schemas.EventRead, status_code=201)
def create_event(
    application_id: int, event: schemas.EventCreate, db: Session = Depends(get_db)
):
    _get_application_or_404(application_id, db)
    return crud.create_event(db, application_id, event)


@router.patch("/{event_id}", response_model=schemas.EventRead)
def update_event(
    application_id: int,
    event_id: int,
    event: schemas.EventUpdate,
    db: Session = Depends(get_db),
):
    _get_application_or_404(application_id, db)
    db_event = crud.get_event(db, event_id)
    if db_event is None or db_event.application_id != application_id:
        raise HTTPException(status_code=404, detail="Event not found")
    return crud.update_event(db, db_event, event)


@router.delete("/{event_id}", status_code=204)
def delete_event(application_id: int, event_id: int, db: Session = Depends(get_db)):
    _get_application_or_404(application_id, db)
    db_event = crud.get_event(db, event_id)
    if db_event is None or db_event.application_id != application_id:
        raise HTTPException(status_code=404, detail="Event not found")
    crud.delete_event(db, db_event)
