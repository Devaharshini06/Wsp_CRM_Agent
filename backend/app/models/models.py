import datetime
import uuid
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from backend.app.database import Base

class CompanySettingsModel(Base):
    __tablename__ = "companies"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    email = Column(String(255), nullable=True)
    phone = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    website = Column(String(255), nullable=True)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

class ServiceItemModel(Base):
    __tablename__ = "services"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=True)
    image_keyword = Column(String(100), nullable=True)
    attachment_name = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class ProductItemModel(Base):
    __tablename__ = "products"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False, index=True)
    price = Column(Float, nullable=False)
    currency = Column(String(50), default="INR")
    is_available = Column(Boolean, default=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class FaqItemModel(Base):
    __tablename__ = "faqs"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    category = Column(String(150), nullable=False, index=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class MenuOptionModel(Base):
    __tablename__ = "menu_options"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    key_trigger = Column(String(50), nullable=False, index=True)  # e.g., "1", "2", "sub-1"
    label = Column(String(255), nullable=False)
    action_type = Column(String(100), nullable=False)  # e.g., text_response, list_services, etc.
    response_content = Column(Text, nullable=True)
    parent_option_id = Column(String(100), ForeignKey("menu_options.id", ondelete="CASCADE"), nullable=True)
    sort_order = Column(Integer, default=0)

    # Self-referencing menu tree support
    parent = relationship("MenuOptionModel", remote_side=[id], backref="children")

class UserModel(Base):
    __tablename__ = "users"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    role = Column(String(50), default="agent")  # admin, agent
    status = Column(String(50), default="offline")  # online, offline
    email = Column(String(255), unique=True, index=True, nullable=True)

class LeadModel(Base):
    __tablename__ = "leads"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False, index=True)
    phone = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), nullable=True)
    status = Column(String(100), default="new", index=True)  # new, interested, visit_requested, callback_requested, assigned, closed_won, closed_lost
    assigned_agent = Column(String(255), nullable=True)
    last_interaction = Column(DateTime, default=datetime.datetime.utcnow)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    conversations = relationship("ConversationModel", back_populates="lead", cascade="all, delete-orphan")
    activities = relationship("ActivityModel", back_populates="lead", cascade="all, delete-orphan")

class ConversationModel(Base):
    __tablename__ = "conversations"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    lead_id = Column(String(100), ForeignKey("leads.id", ondelete="CASCADE"), nullable=False, index=True)
    lead_name = Column(String(255), nullable=False)
    lead_phone = Column(String(100), nullable=False)
    current_menu_node_id = Column(String(100), nullable=True)
    is_escalated = Column(Boolean, default=False, index=True)
    provider = Column(String(50), default="msg91")  # msg91, telegram, etc.
    unread_count = Column(Integer, default=0)
    last_message_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    lead = relationship("LeadModel", back_populates="conversations")
    messages = relationship("MessageModel", back_populates="conversation", cascade="all, delete-orphan")

class MessageModel(Base):
    __tablename__ = "messages"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    conversation_id = Column(String(100), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_type = Column(String(100), nullable=False)  # customer, system_bot, agent
    sender_name = Column(String(255), nullable=False)
    content = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    metadata_payload = Column(JSON, nullable=True)

    # Relationships
    conversation = relationship("ConversationModel", back_populates="messages")

class ActivityModel(Base):
    __tablename__ = "activities"

    id = Column(String(100), primary_key=True, default=lambda: str(uuid.uuid4()))
    lead_id = Column(String(100), ForeignKey("leads.id", ondelete="CASCADE"), nullable=False, index=True)
    activity_type = Column(String(100), nullable=False) # status_change, menu_click, escalation, notes_added, manual_message, import
    description = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    lead = relationship("LeadModel", back_populates="activities")
