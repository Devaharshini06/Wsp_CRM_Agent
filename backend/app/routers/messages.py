import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.models import ConversationModel, MessageModel, ActivityModel
from backend.app.schemas import schemas
from backend.app.services.channel import get_channel_provider

router = APIRouter(prefix="/api/messages", tags=["Messaging & Core Transport API"])

@router.post("/receive", response_model=schemas.Message, status_code=status.HTTP_201_CREATED)
def receive_simulated_message(payload: schemas.SendMessageRequest, db: Session = Depends(get_db)):
    """
    Simulated customer text message inbound endpoint.
    Inserts a row for the customer's message, automatically updates conversation.
    """
    conv = db.query(ConversationModel).filter(ConversationModel.id == payload.conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation session thread not found.")
        
    msg_id = f"msg-db-{str(uuid.uuid4())[:8]}"
    db_msg = MessageModel(
        id=msg_id,
        conversation_id=payload.conversation_id,
        sender_type="customer",
        sender_name=payload.sender_name or conv.lead_name,
        content=payload.content,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(db_msg)
    
    conv.last_message_at = datetime.datetime.utcnow()
    conv.unread_count += 1
    
    db.commit()
    db.refresh(db_msg)
    return db_msg

@router.post("/bot", response_model=schemas.Message, status_code=status.HTTP_201_CREATED)
def receive_bot_message(payload: schemas.SendMessageRequest, db: Session = Depends(get_db)):
    """
    Simulated bot automated reply message endpoint.
    Inserts a row for the robotic auto-responder's answer, updating the ledger.
    """
    conv = db.query(ConversationModel).filter(ConversationModel.id == payload.conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation session thread not found.")
        
    msg_id = f"msg-db-{str(uuid.uuid4())[:8]}"
    db_msg = MessageModel(
        id=msg_id,
        conversation_id=payload.conversation_id,
        sender_type="system_bot",
        sender_name="Apex Engine Bot",
        content=payload.content,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(db_msg)
    
    conv.last_message_at = datetime.datetime.utcnow()
    
    db.commit()
    db.refresh(db_msg)
    return db_msg

@router.post("/send", response_model=schemas.Message, status_code=status.HTTP_201_CREATED)
def send_manual_message(payload: schemas.SendMessageRequest, db: Session = Depends(get_db)):
    """
    Operator-led manual chat dispatch endpoint.
    Translates raw text payloads, commits them to the local PostgreSQL ledger,
    then dispatches the packet using the decoupled IChannelProvider adapter.
    """
    # Verify active conversation session thread exists
    conv = db.query(ConversationModel).filter(ConversationModel.id == payload.conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation session thread not found. Impossible to dispatch.")

    # Create local database message row
    msg_id = f"msg-db-{str(uuid.uuid4())[:8]}"
    db_msg = MessageModel(
        id=msg_id,
        conversation_id=payload.conversation_id,
        sender_type="agent",
        sender_name=payload.sender_name or "Live Operator",
        content=payload.content,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(db_msg)

    # Log manual operator takeover activities
    act_log = ActivityModel(
        id=f"act-db-{str(uuid.uuid4())[:8]}",
        lead_id=conv.lead_id,
        activity_type="manual_message",
        description=f"Live operator outbound transmission: '{payload.content[:30]}...'"
    )
    db.add(act_log)

    # Dispatches payload externally using the initialized channel adapter
    provider = get_channel_provider()
    try:
        # Run execution transport
        provider.send_text_message(
            phone=conv.lead_phone,
            content=payload.content
        )
    except Exception as e:
        # Prevent database rollbacks on provider timeouts, simply flag warnings or save trace logs
        print(f"[ERROR] Live dispatcher transport failure: {e}")

    # Synchronize conversation timestamp counters
    conv.last_message_at = datetime.datetime.utcnow()
    conv.unread_count = 0  # Manual agent transmission automatically marks incoming thread read
    
    db.commit()
    db.refresh(db_msg)
    return db_msg
