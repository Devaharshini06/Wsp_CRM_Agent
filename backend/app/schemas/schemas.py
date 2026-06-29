import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field

# Base & Shared Schema configs
class CompanySettingsBase(BaseModel):
    name: str
    description: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    website: Optional[str] = None

class CompanySettings(CompanySettingsBase):
    id: str
    updated_at: datetime.datetime

    class Config:
        from_attributes = True

# ServiceItem schemas
class ServiceItemBase(BaseModel):
    name: str
    description: Optional[str] = None
    image_keyword: Optional[str] = None
    attachment_name: Optional[str] = None

class ServiceItemCreate(ServiceItemBase):
    id: Optional[str] = None

class ServiceItem(ServiceItemBase):
    id: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# ProductItem schemas
class ProductItemBase(BaseModel):
    name: str
    price: float
    currency: str = "INR"
    is_available: bool = True
    description: Optional[str] = None

class ProductItemCreate(ProductItemBase):
    id: Optional[str] = None

class ProductItemUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    currency: Optional[str] = None
    is_available: Optional[bool] = None
    description: Optional[str] = None

class ProductItem(ProductItemBase):
    id: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# FAQ schemas
class FaqItemBase(BaseModel):
    category: str
    question: str
    answer: str

class FaqItemCreate(FaqItemBase):
    id: Optional[str] = None

class FaqItem(FaqItemBase):
    id: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# MenuOption schemas
class MenuOptionBase(BaseModel):
    key_trigger: str
    label: str
    action_type: str  # text_response, list_services, nested_menu, etc.
    response_content: Optional[str] = None
    parent_option_id: Optional[str] = None
    sort_order: int = 0

class MenuOptionCreate(MenuOptionBase):
    id: Optional[str] = None

class MenuOptionUpdate(BaseModel):
    key_trigger: Optional[str] = None
    label: Optional[str] = None
    action_type: Optional[str] = None
    response_content: Optional[str] = None
    parent_option_id: Optional[str] = None
    sort_order: Optional[int] = None

class MenuOption(MenuOptionBase):
    id: str

    class Config:
        from_attributes = True

class MenuOptionWithChildren(MenuOption):
    children: List["MenuOptionWithChildren"] = []

# User schemas
class UserBase(BaseModel):
    name: str
    role: str = "agent"
    status: str = "offline"
    email: Optional[str] = None

class User(UserBase):
    id: str

    class Config:
        from_attributes = True

# Message schemas
class MessageBase(BaseModel):
    content: str
    sender_type: str  # customer, system_bot, agent
    sender_name: str
    metadata_payload: Optional[Any] = None

class MessageCreate(MessageBase):
    conversation_id: str

class Message(MessageBase):
    id: str
    conversation_id: str
    timestamp: datetime.datetime

    class Config:
        from_attributes = True

# Activity schemas
class ActivityBase(BaseModel):
    activity_type: str
    description: str

class ActivityCreate(ActivityBase):
    lead_id: str

class Activity(ActivityBase):
    id: str
    lead_id: str
    timestamp: datetime.datetime

    class Config:
        from_attributes = True

# Lead schemas
class LeadBase(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    status: str = "new"
    assigned_agent: Optional[str] = None
    notes: Optional[str] = None

class LeadCreate(LeadBase):
    id: Optional[str] = None

class LeadUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    status: Optional[str] = None
    assigned_agent: Optional[str] = None
    notes: Optional[str] = None

class Lead(LeadBase):
    id: str
    last_interaction: datetime.datetime
    created_at: datetime.datetime

    class Config:
        from_attributes = True

# Conversation schemas
class ConversationBase(BaseModel):
    lead_id: str
    lead_name: str
    lead_phone: str
    current_menu_node_id: Optional[str] = None
    is_escalated: bool = False
    provider: str = "msg91"
    unread_count: int = 0

class ConversationCreate(ConversationBase):
    id: Optional[str] = None

class ConversationUpdate(BaseModel):
    current_menu_node_id: Optional[str] = None
    is_escalated: Optional[bool] = None
    unread_count: Optional[int] = None
    last_message_at: Optional[datetime.datetime] = None

class Conversation(ConversationBase):
    id: str
    last_message_at: datetime.datetime

    class Config:
        from_attributes = True

class ConversationWithDetails(Conversation):
    messages: List[Message] = []

# Payload for manual message send endpoint
class SendMessageRequest(BaseModel):
    conversation_id: str
    content: str
    sender_name: Optional[str] = "Live Operator"

# Payload for leads Excel bulk imports
class ExcelRow(BaseModel):
    name: str
    phone: str
    email: Optional[str] = ""

class ExcelImportRequest(BaseModel):
    rows: List[ExcelRow]
