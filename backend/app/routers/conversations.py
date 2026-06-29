import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.models import ConversationModel, MessageModel
from backend.app.schemas import schemas

router = APIRouter(prefix="/api/conversations", tags=["Conversations Thread Manager"])

@router.get("/", response_model=List[schemas.Conversation])
def list_conversations(db: Session = Depends(get_db)):
    """Fetch complete list of active dialog sessions sorted by last activity timestamp."""
    return db.query(ConversationModel).order_by(ConversationModel.last_message_at.desc()).all()

@router.get("/{conversation_id}", response_model=schemas.ConversationWithDetails)
def get_conversation_details(conversation_id: str, db: Session = Depends(get_db)):
    """Fetch structured conversation detail object including nested diagnostic message history logs."""
    conv = db.query(ConversationModel).filter(ConversationModel.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation thread session not found.")
    
    # Retrieve messages mapping inside session thread
    msgs = db.query(MessageModel).filter(MessageModel.conversation_id == conversation_id).order_by(MessageModel.timestamp.asc()).all()
    
    return schemas.ConversationWithDetails(
        id=conv.id,
        lead_id=conv.lead_id,
        lead_name=conv.lead_name,
        lead_phone=conv.lead_phone,
        current_menu_node_id=conv.current_menu_node_id,
        is_escalated=conv.is_escalated,
        provider=conv.provider,
        unread_count=conv.unread_count,
        last_message_at=conv.last_message_at,
        messages=[schemas.Message.from_orm(m) for m in msgs]
    )

@router.post("/{conversation_id}/read", response_model=schemas.Conversation)
def reset_unread_metrics(conversation_id: str, db: Session = Depends(get_db)):
    """Mark all incoming unread notifications read by active live dashboard desk operators."""
    conv = db.query(ConversationModel).filter(ConversationModel.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation session thread not found.")
    
    conv.unread_count = 0
    db.commit()
    db.refresh(conv)
    return conv

@router.post("/{conversation_id}/escalate", response_model=schemas.Conversation)
def trigger_human_takeover(conversation_id: str, is_escalated: bool = True, db: Session = Depends(get_db)):
    """Trigger voice callback or live chat operator takeover, suspending chatbot response handlers."""
    conv = db.query(ConversationModel).filter(ConversationModel.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation session thread not found.")
    
    conv.is_escalated = is_escalated
    conv.last_message_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(conv)
    return conv
