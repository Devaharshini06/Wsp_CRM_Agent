from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.models import ActivityModel
from backend.app.schemas import schemas

router = APIRouter(prefix="/api/activities", tags=["Lead Activity Audits"])

@router.get("/", response_model=List[schemas.Activity])
def fetch_all_activities(limit: int = 100, db: Session = Depends(get_db)):
    """Fetch complete generic transaction audit events."""
    return db.query(ActivityModel).order_by(ActivityModel.timestamp.desc()).limit(limit).all()

@router.post("/", response_model=schemas.Activity, status_code=201)
def log_activity(payload: schemas.ActivityCreate, db: Session = Depends(get_db)):
    """Create a persistent activity audit entry."""
    import uuid
    import datetime
    db_act = ActivityModel(
        id=f"act-db-{str(uuid.uuid4())[:8]}",
        lead_id=payload.lead_id,
        activity_type=payload.activity_type,
        description=payload.description,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(db_act)
    db.commit()
    db.refresh(db_act)
    return db_act

@router.get("/lead/{lead_id}", response_model=List[schemas.Activity])
def fetch_lead_activities(lead_id: str, db: Session = Depends(get_db)):
    """Fetch timeline historical events for a single customer profile."""
    return db.query(ActivityModel).filter(ActivityModel.lead_id == lead_id).order_by(ActivityModel.timestamp.desc()).all()
