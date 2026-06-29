export interface LogEntry {
  id: string;
  timestamp: string;
  type: 'api_req' | 'api_res' | 'webhook_in' | 'db_write' | 'system' | 'flow_trigger';
  title: string;
  message: string;
  details?: any;
}

export interface CompanySettings {
  name: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  website: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  imageKeyword: string;
  attachmentName: string;
}

export interface ProductItem {
  id: string;
  name: string;
  price: number;
  currency: string;
  isAvailable: boolean;
  stockQuantity: number;
  description: string;
}

export interface MenuOption {
  id: string;
  key: string; // e.g. "1", "2", "3", "sub-1"
  label: string; // e.g. "Products & Pricing"
  actionType: 'text_response' | 'list_services' | 'list_products' | 'list_faqs' | 'escalate_visit' | 'escalate_callback' | 'escalate_agent' | 'nested_menu';
  responseContent: string; // response returned if text_response
  parentOptionId?: string | null; // for nested menu hierarchies
  order: number;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  status: 'new' | 'interested' | 'visit_requested' | 'callback_requested' | 'assigned' | 'closed_won' | 'closed_lost';
  assignedAgent?: string;
  lastInteraction: string;
  notes: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  currentMenuNodeId?: string | null;
  isEscalated: boolean;
  provider: 'msg91' | 'meta' | 'telegram' | 'sms';
  unreadCount: number;
  lastMessageAt: string;
  conversationState?: string;
  currentProductId?: string | null;
  currentQuantity?: number | null;
}

export interface CustomerOrder {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'callback_requested' | 'visit_requested' | 'closed';
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderType: 'customer' | 'system_bot' | 'agent';
  senderName: string;
  content: string;
  timestamp: string;
  metadata?: any;
}

export interface Activity {
  id: string;
  leadId: string;
  type: 'status_change' | 'menu_click' | 'escalation' | 'notes_added' | 'manual_message' | 'import';
  description: string;
  timestamp: string;
}

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'agent';
  status: 'online' | 'offline';
}

export interface CustomerRequest {
  id: string;
  leadId: string;
  leadName?: string;
  leadPhone?: string;
  requestType: 'callback' | 'site_visit';
  status: 'pending' | 'completed';
  createdAt: string;
}
