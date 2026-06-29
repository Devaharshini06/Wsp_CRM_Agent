import uuid
import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.models import LeadModel, ConversationModel, MessageModel, ActivityModel
from backend.app.schemas import schemas

router = APIRouter(prefix="/api/leads", tags=["Leads Tracking CRM"])

@router.post("/", response_model=schemas.Lead, status_code=status.HTTP_201_CREATED)
def create_lead(lead: schemas.LeadCreate, db: Session = Depends(get_db)):
    # Check phone uniqueness
    existing = db.query(LeadModel).filter(LeadModel.phone == lead.phone).first()
    if existing:
        raise HTTPException(status_code=400, detail="A customer profile with this phone number already exists.")
    
    lead_id = lead.id or f"ld-db-{str(uuid.uuid4())[:8]}"
    db_lead = LeadModel(
        id=lead_id,
        name=lead.name,
        phone=lead.phone,
        email=lead.email,
        status=lead.status,
        assigned_agent=lead.assigned_agent,
        notes=lead.notes or ""
    )
    db.add(db_lead)
    
    # Auto-initialize trace conversation thread for this new registration
    conv_id = f"con-db-{str(uuid.uuid4())[:8]}"
    db_conv = ConversationModel(
        id=conv_id,
        lead_id=lead_id,
        lead_name=lead.name,
        lead_phone=lead.phone,
        current_menu_node_id=None,
        is_escalated=False,
        unread_count=0
    )
    db.add(db_conv)

    # Log initial system activities
    db_act = ActivityModel(
        id=f"act-db-{str(uuid.uuid4())[:8]}",
        lead_id=lead_id,
        activity_type="import",
        description="Lead registration profiles synced to central PostgreSQL database repository."
    )
    db.add(db_act)

    db.commit()
    db.refresh(db_lead)
    return db_lead

@router.get("/", response_model=List[schemas.Lead])
def get_leads(db: Session = Depends(get_db)):
    return db.query(LeadModel).order_by(LeadModel.created_at.desc()).all()

@router.get("/{lead_id}", response_model=schemas.Lead)
def get_lead(lead_id: str, db: Session = Depends(get_db)):
    db_lead = db.query(LeadModel).filter(LeadModel.id == lead_id).first()
    if not db_lead:
        raise HTTPException(status_code=404, detail="Lead registry profile not found.")
    return db_lead

@router.patch("/{lead_id}", response_model=schemas.Lead)
def update_lead(lead_id: str, updates: schemas.LeadUpdate, db: Session = Depends(get_db)):
    db_lead = db.query(LeadModel).filter(LeadModel.id == lead_id).first()
    if not db_lead:
        raise HTTPException(status_code=404, detail="Lead registry profile not found.")
    
    # Store previous values to track changed activity logs
    status_changed = False
    old_status = db_lead.status
    
    update_data = updates.dict(exclude_unset=True)
    for key, val in update_data.items():
        if key == "status" and val != old_status:
            status_changed = True
        setattr(db_lead, key, val)
    
    db_lead.last_interaction = datetime.datetime.utcnow()

    # Log status change events
    if status_changed:
        act_log = ActivityModel(
            id=f"act-db-{str(uuid.uuid4())[:8]}",
            lead_id=lead_id,
            activity_type="status_change",
            description=f"Status workflow transitioned from '{old_status}' to '{updates.status}'."
        )
        db.add(act_log)

    db.commit()
    db.refresh(db_lead)
    return db_lead

@router.post("/import", status_code=status.HTTP_200_OK)
def import_excel_bulk_leads(payload: schemas.ExcelImportRequest, db: Session = Depends(get_db)):
    """
    Excel ingest endpoint mapping parsed customer spreadsheet rows directly to 
    relational schema tables. Implements transaction constraints on duplicates.
    """
    imported_count = 0
    duplicate_count = 0
    
    for row in payload.rows:
        # Prevent collisions on identical phones
        exists = db.query(LeadModel).filter(LeadModel.phone == row.phone).first()
        if exists:
            duplicate_count += 1
            continue
        
        lead_id = f"ld-excel-{str(uuid.uuid4())[:8]}"
        new_lead = LeadModel(
            id=lead_id,
            name=row.name,
            phone=row.phone,
            email=row.email,
            status="new",
            notes="Uploaded via Bulk XLSX Customer Spreadsheet Ledger."
        )
        db.add(new_lead)

        # Tracing session thread
        new_conv = ConversationModel(
            id=f"con-excel-{str(uuid.uuid4())[:8]}",
            lead_id=lead_id,
            lead_name=row.name,
            lead_phone=row.phone,
            current_menu_node_id=None,
            is_escalated=False,
            unread_count=0
        )
        db.add(new_conv)

        # Welcome greet bot automated message registration
        welcome_msg = MessageModel(
            id=f"msg-excel-{str(uuid.uuid4())[:8]}",
            conversation_id=new_conv.id,
            sender_type="system_bot",
            sender_name="Welcome Gateway",
            content="Welcome to Apex Horizons Landholdings! We have received your query via registry import."
        )
        db.add(welcome_msg)

        # Log trace Activity
        act = ActivityModel(
            id=f"act-excel-{str(uuid.uuid4())[:8]}",
            lead_id=lead_id,
            activity_type="import",
            description="Profile imported via master spreadsheets uploader."
        )
        db.add(act)
        imported_count += 1

    db.commit()
    return {
        "status": "success",
        "processed": len(payload.rows),
        "imported": imported_count,
        "duplicates_skipped": duplicate_count
    }
