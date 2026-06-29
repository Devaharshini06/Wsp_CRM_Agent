import { CompanySettings, ServiceItem, ProductItem, MenuOption, FaqItem, Lead, Conversation, Message, Activity, CustomerOrder, CustomerRequest } from '../types';

// Helper utilities for object mapping (camelCase <-> snake_case)
export function mapCustomerOrderFromDb(db: any): CustomerOrder {
  return {
    id: db.id,
    leadId: db.lead_id,
    leadName: db.lead_name || 'Unknown',
    leadPhone: db.lead_phone || 'Unknown',
    productId: db.product_id,
    productName: db.product_name || 'Unknown Product',
    quantity: db.quantity,
    unitPrice: db.unit_price,
    totalPrice: db.total_price,
    status: db.status,
    createdAt: db.created_at,
  };
}

export function mapCustomerRequestFromDb(db: any): CustomerRequest {
  return {
    id: db.id,
    leadId: db.lead_id,
    leadName: db.lead_name || 'Unknown',
    leadPhone: db.lead_phone || 'Unknown',
    requestType: db.request_type as any,
    status: db.status as any,
    createdAt: db.created_at,
  };
}
export function mapServiceFromDb(db: any): ServiceItem {
  return {
    id: db.id,
    name: db.name,
    description: db.description || '',
    imageKeyword: db.image_keyword || '',
    attachmentName: db.attachment_name || '',
  };
}

export function mapServiceToDb(fe: Partial<ServiceItem>): any {
  return {
    id: fe.id,
    name: fe.name,
    description: fe.description,
    image_keyword: fe.imageKeyword,
    attachment_name: fe.attachmentName,
  };
}

export function mapProductFromDb(db: any): ProductItem {
  const stock = (db.stock_quantity === null || db.stock_quantity === undefined || isNaN(parseInt(db.stock_quantity, 10))) ? 0 : parseInt(db.stock_quantity, 10);
  return {
    id: db.id,
    name: db.name,
    price: typeof db.price === 'number' ? db.price : (parseFloat(db.price) || 0),
    currency: db.currency || 'INR',
    isAvailable: db.is_available ?? (stock > 0),
    stockQuantity: stock,
    description: db.description || '',
  };
}

export function mapProductToDb(fe: Partial<ProductItem>): any {
  return {
    id: fe.id,
    name: fe.name,
    price: fe.price,
    currency: fe.currency,
    is_available: fe.isAvailable,
    stock_quantity: fe.stockQuantity,
    description: fe.description,
  };
}

export function mapMenuFromDb(db: any): MenuOption {
  return {
    id: db.id,
    key: db.key_trigger,
    label: db.label,
    actionType: db.action_type as any,
    responseContent: db.response_content || '',
    parentOptionId: db.parent_option_id,
    order: db.sort_order || 0,
  };
}

export function mapMenuToDb(fe: Partial<MenuOption>): any {
  return {
    id: fe.id,
    key_trigger: fe.key,
    label: fe.label,
    action_type: fe.actionType,
    response_content: fe.responseContent,
    parent_option_id: fe.parentOptionId,
    sort_order: fe.order,
  };
}

export function mapLeadFromDb(db: any): Lead {
  return {
    id: db.id,
    name: db.name,
    phone: db.phone,
    email: db.email || '',
    status: db.status as any,
    assignedAgent: db.assigned_agent || undefined,
    lastInteraction: db.last_interaction,
    notes: db.notes || '',
    createdAt: db.created_at,
  };
}

export function mapLeadToDb(fe: Partial<Lead>): any {
  return {
    id: fe.id,
    name: fe.name,
    phone: fe.phone,
    email: fe.email,
    status: fe.status,
    assigned_agent: fe.assignedAgent,
    notes: fe.notes,
  };
}

export function mapConversationFromDb(db: any): Conversation {
  return {
    id: db.id,
    leadId: db.lead_id,
    leadName: db.lead_name,
    leadPhone: db.lead_phone,
    currentMenuNodeId: db.current_menu_node_id,
    isEscalated: db.is_escalated ?? false,
    provider: db.provider || 'msg91',
    unreadCount: db.unread_count || 0,
    lastMessageAt: db.last_message_at,
    conversationState: db.conversation_state || 'IDLE',
    currentProductId: db.current_product_id || null,
    currentQuantity: db.current_quantity !== undefined && db.current_quantity !== null ? parseInt(db.current_quantity, 10) : null,
  };
}

export function mapMessageFromDb(db: any): Message {
  return {
    id: db.id,
    conversationId: db.conversation_id,
    senderType: db.sender_type as any,
    senderName: db.sender_name,
    content: db.content,
    timestamp: db.timestamp,
    metadata: db.metadata_payload,
  };
}

export function mapActivityFromDb(db: any): Activity {
  return {
    id: db.id,
    leadId: db.lead_id,
    type: db.activity_type as any,
    description: db.description,
    timestamp: db.timestamp,
  };
}

// API Communication class
export const API = {
  // --- Hydration (GET ALL) ---
  async getCompany(): Promise<CompanySettings> {
    const res = await fetch('/api/config/company');
    if (!res.ok) throw new Error('Failed to fetch company setup');
    return res.json();
  },

  async updateCompany(data: CompanySettings): Promise<CompanySettings> {
    const res = await fetch('/api/config/company', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to save company settings');
    return res.json();
  },

  async getServices(): Promise<ServiceItem[]> {
    const res = await fetch('/api/config/services');
    if (!res.ok) throw new Error('Failed to fetch services portfolio');
    const data = await res.json();
    return data.map(mapServiceFromDb);
  },

  async createService(item: Partial<ServiceItem>): Promise<ServiceItem> {
    const res = await fetch('/api/config/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapServiceToDb(item)),
    });
    if (!res.ok) throw new Error('Failed to create service entry');
    const data = await res.json();
    return mapServiceFromDb(data);
  },

  async deleteService(id: string): Promise<void> {
    const res = await fetch(`/api/config/services/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete service entry');
  },

  async getProducts(): Promise<ProductItem[]> {
    const res = await fetch('/api/config/products');
    if (!res.ok) throw new Error('Failed to fetch product catalog');
    const data = await res.json();
    return data.map(mapProductFromDb);
  },

  async createProduct(item: Partial<ProductItem>): Promise<ProductItem> {
    const res = await fetch('/api/config/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapProductToDb(item)),
    });
    if (!res.ok) throw new Error('Failed to register product item');
    const data = await res.json();
    return mapProductFromDb(data);
  },

  async deleteProduct(id: string): Promise<void> {
    const res = await fetch(`/api/config/products/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete product item');
  },

  async updateProduct(id: string, updates: Partial<ProductItem>): Promise<ProductItem> {
    const res = await fetch(`/api/config/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapProductToDb(updates)),
    });
    if (!res.ok) throw new Error('Failed to update product item');
    const data = await res.json();
    return mapProductFromDb(data);
  },

  async getMenuOptions(): Promise<MenuOption[]> {
    const res = await fetch('/api/config/menu-options');
    if (!res.ok) throw new Error('Failed to fetch interactive menu nodes');
    const data = await res.json();
    return data.map(mapMenuFromDb);
  },

  async createMenuOption(item: Partial<MenuOption>): Promise<MenuOption> {
    const res = await fetch('/api/config/menu-options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapMenuToDb(item)),
    });
    if (!res.ok) throw new Error('Failed to add interactive menu trigger');
    const data = await res.json();
    return mapMenuFromDb(data);
  },

  async deleteMenuOption(id: string): Promise<void> {
    const res = await fetch(`/api/config/menu-options/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete menu node');
  },

  async updateMenuOption(id: string, updates: Partial<MenuOption>): Promise<MenuOption> {
    const res = await fetch(`/api/config/menu-options/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapMenuToDb(updates)),
    });
    if (!res.ok) throw new Error('Failed to update menu node');
    const data = await res.json();
    return mapMenuFromDb(data);
  },

  async getFaqs(): Promise<FaqItem[]> {
    const res = await fetch('/api/config/faqs');
    if (!res.ok) throw new Error('Failed to fetch FAQs database');
    return res.json();
  },

  async createFaq(item: Partial<FaqItem>): Promise<FaqItem> {
    const res = await fetch('/api/config/faqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    if (!res.ok) throw new Error('Failed to save FAQ item');
    return res.json();
  },

  async deleteFaq(id: string): Promise<void> {
    const res = await fetch(`/api/config/faqs/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete FAQ entry');
  },

  async getLeads(): Promise<Lead[]> {
    const res = await fetch('/api/leads');
    if (!res.ok) throw new Error('Failed to index Leads in Central PostgreSQL');
    const data = await res.json();
    return data.map(mapLeadFromDb);
  },

  async createLead(lead: Partial<Lead>): Promise<Lead> {
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapLeadToDb(lead)),
    });
    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.detail || 'Lead registration collision detected');
    }
    const data = await res.json();
    return mapLeadFromDb(data);
  },

  async updateLead(id: string, updates: Partial<Lead>): Promise<Lead> {
    const res = await fetch(`/api/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mapLeadToDb(updates)),
    });
    if (!res.ok) throw new Error('Failed to update Lead profile parameters');
    const data = await res.json();
    return mapLeadFromDb(data);
  },

  async importLeads(rows: Array<{ name: string; phone: string; email: string }>): Promise<void> {
    const res = await fetch('/api/leads/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows }),
    });
    if (!res.ok) throw new Error('Bulk XLS Spreadsheet Ingestion crashed');
  },

  async getConversations(): Promise<Conversation[]> {
    const res = await fetch('/api/conversations');
    if (!res.ok) throw new Error('Failed to load active communications catalog');
    const data = await res.json();
    return data.map(mapConversationFromDb);
  },

  async getConversationDetails(id: string): Promise<{ conversation: Conversation; messages: Message[] }> {
    const res = await fetch(`/api/conversations/${id}`);
    if (!res.ok) throw new Error('Failed to locate communication stream details');
    const data = await res.json();
    return {
      conversation: mapConversationFromDb(data),
      messages: (data.messages || []).map(mapMessageFromDb),
    };
  },

  async markConversationRead(id: string): Promise<Conversation> {
    const res = await fetch(`/api/conversations/${id}/read`, { method: 'POST' });
    if (!res.ok) throw new Error('Mark-as-read payload rejected');
    const data = await res.json();
    return mapConversationFromDb(data);
  },

  async escalateConversation(id: string, isEscalated: boolean): Promise<Conversation> {
    const res = await fetch(`/api/conversations/${id}/escalate?is_escalated=${isEscalated}`, { method: 'POST' });
    if (!res.ok) throw new Error('Escalation payload rejected');
    const data = await res.json();
    return mapConversationFromDb(data);
  },

  async sendMessage(conversationId: string, content: string, senderName: string = 'Operator Desk'): Promise<Message> {
    const res = await fetch('/api/messages/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation_id: conversationId, content, sender_name: senderName }),
    });
    if (!res.ok) throw new Error('Failed to dispatch outbound message packet');
    const data = await res.json();
    return mapMessageFromDb(data);
  },

  async receiveSimulatedMessage(conversationId: string, content: string, senderName?: string): Promise<Message> {
    const res = await fetch('/api/messages/receive', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation_id: conversationId, content, sender_name: senderName }),
    });
    if (!res.ok) throw new Error('Failed to register inbound customer message packet');
    const data = await res.json();
    return mapMessageFromDb(data);
  },

  async receiveBotMessage(conversationId: string, content: string): Promise<Message> {
    const res = await fetch('/api/messages/bot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation_id: conversationId, content, sender_name: 'Apex Engine Bot' }),
    });
    if (!res.ok) throw new Error('Failed to register simulated bot reply packet');
    const data = await res.json();
    return mapMessageFromDb(data);
  },

  async createActivity(leadId: string, activityType: string, description: string): Promise<Activity> {
    const res = await fetch('/api/activities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead_id: leadId, activity_type: activityType, description }),
    });
    if (!res.ok) throw new Error('Failed to log simulated event trace');
    const data = await res.json();
    return mapActivityFromDb(data);
  },

  async getActivities(): Promise<Activity[]> {
    const res = await fetch('/api/activities');
    if (!res.ok) throw new Error('Failed to retrieve generic systems activity audits');
    const data = await res.json();
    return data.map(mapActivityFromDb);
  },

  async getCustomerOrders(): Promise<CustomerOrder[]> {
    const res = await fetch('/api/customer-orders');
    if (!res.ok) throw new Error('Failed to retrieve customer orders');
    const data = await res.json();
    return data.map(mapCustomerOrderFromDb);
  },

  async createCustomerOrder(order: any): Promise<CustomerOrder> {
    const res = await fetch('/api/customer-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    if (!res.ok) throw new Error('Failed to create customer order');
    const data = await res.json();
    return mapCustomerOrderFromDb(data);
  },

  async getCustomerRequests(): Promise<CustomerRequest[]> {
    const res = await fetch('/api/customer-requests');
    if (!res.ok) throw new Error('Failed to retrieve customer requests');
    const data = await res.json();
    return data.map(mapCustomerRequestFromDb);
  },

  async updateCustomerRequest(id: string, fields: Partial<CustomerRequest>): Promise<CustomerRequest> {
    const dbFields: any = {};
    if (fields.status) dbFields.status = fields.status;
    const res = await fetch(`/api/customer-requests/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dbFields),
    });
    if (!res.ok) throw new Error('Failed to update customer request');
    const data = await res.json();
    return mapCustomerRequestFromDb(data);
  }
};
