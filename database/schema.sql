-- MySQL database schema for WhatsApp CRM Integration

-- 1. Companies Table
CREATE TABLE IF NOT EXISTS companies (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  email VARCHAR(255),
  phone VARCHAR(50),
  address TEXT,
  website VARCHAR(255),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Services Table
CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  image_keyword VARCHAR(255),
  attachment_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Products Table
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'USD',
  is_available BOOLEAN DEFAULT TRUE,
  stock_quantity INT DEFAULT 10,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Menu Options Table
CREATE TABLE IF NOT EXISTS menu_options (
  id VARCHAR(100) PRIMARY KEY,
  key_trigger VARCHAR(50) NOT NULL,
  label VARCHAR(255) NOT NULL,
  action_type VARCHAR(100),
  response_content TEXT,
  parent_option_id VARCHAR(100),
  sort_order INT DEFAULT 0
);

-- 5. FAQs Table
CREATE TABLE IF NOT EXISTS faqs (
  id VARCHAR(100) PRIMARY KEY,
  category VARCHAR(255),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Users Table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) DEFAULT 'agent',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Leads Table
CREATE TABLE IF NOT EXISTS leads (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  email VARCHAR(255),
  status VARCHAR(50) DEFAULT 'new',
  assigned_agent VARCHAR(100),
  last_interaction TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_leads_phone (phone)
);

-- 8. Conversations Table
CREATE TABLE IF NOT EXISTS conversations (
  id VARCHAR(100) PRIMARY KEY,
  lead_id VARCHAR(100),
  lead_name VARCHAR(255),
  lead_phone VARCHAR(50),
  current_menu_node_id VARCHAR(100),
  is_escalated BOOLEAN DEFAULT FALSE,
  provider VARCHAR(50) DEFAULT 'msg91',
  unread_count INT DEFAULT 0,
  last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  conversation_state VARCHAR(100) DEFAULT 'IDLE',
  current_product_id VARCHAR(100),
  current_quantity INT,
  session_open BOOLEAN DEFAULT FALSE,
  session_expiry TIMESTAMP NULL,
  template_sent BOOLEAN DEFAULT FALSE,
  template_id VARCHAR(100) NULL,
  delivery_request_id VARCHAR(100) NULL,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  INDEX idx_conversations_lead_id (lead_id)
);

-- 9. Messages Table
CREATE TABLE IF NOT EXISTS messages (
  id VARCHAR(100) PRIMARY KEY,
  conversation_id VARCHAR(100),
  sender_type VARCHAR(50) NOT NULL, -- 'customer', 'system_bot', 'agent'
  sender_name VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata_payload JSON,
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  INDEX idx_messages_conversation_id (conversation_id)
);

-- 10. Activities Table
CREATE TABLE IF NOT EXISTS activities (
  id VARCHAR(100) PRIMARY KEY,
  lead_id VARCHAR(100),
  activity_type VARCHAR(100) NOT NULL,
  description TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  INDEX idx_activities_lead_id (lead_id)
);

-- 11. Customer Orders Table
CREATE TABLE IF NOT EXISTS customer_orders (
  id VARCHAR(100) PRIMARY KEY,
  lead_id VARCHAR(100),
  product_id VARCHAR(100),
  product_name VARCHAR(255),
  quantity INT NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL,
  total_price DECIMAL(12, 2) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'confirmed', 'callback_requested', 'visit_requested', 'closed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  INDEX idx_customer_orders_lead_id (lead_id)
);

-- 12. Customer Requests Table (for Callback & Site Visit requests)
CREATE TABLE IF NOT EXISTS customer_requests (
  id VARCHAR(100) PRIMARY KEY,
  lead_id VARCHAR(100),
  request_type VARCHAR(100) NOT NULL, -- 'callback', 'site_visit'
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'completed'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (lead_id) REFERENCES leads(id) ON DELETE CASCADE,
  INDEX idx_customer_requests_lead_id (lead_id)
);

-- 13. Webhook Audit Logs Table
CREATE TABLE IF NOT EXISTS webhook_audit_logs (
  id VARCHAR(100) PRIMARY KEY,
  recipient_id VARCHAR(100) NOT NULL, -- Customer Phone
  message_type VARCHAR(50) NOT NULL, -- e.g. text, button_reply, status_sent, status_delivered, status_read
  payload JSON NOT NULL,              -- Full Webhook raw payload
  crm_update_result TEXT NOT NULL,    -- Details of CRM updates executed
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

