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
