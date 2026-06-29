export interface SpecItem {
  id: string;
  title: string;
  shortDesc: string;
  category: 'architecture' | 'database' | 'apis' | 'workflows' | 'deployment';
  icon: string;
  detailsMd: string;
}

export const SPEC_ITEMS: SpecItem[] = [
  {
    id: "product-architecture-blueprint",
    title: "1. Product Architecture & Context",
    shortDesc: "Comprehensive product capabilities, user personas, layout components, and operational boundaries of the WhatsApp Agent Platform.",
    category: "architecture",
    icon: "Layers",
    detailsMd: `### Product Capabilities

The WhatsApp Agent Platform is structured around five core pillars that enable businesses to run programmatic campaigns, manage interactive bot-driven automations, and seamlessly handover high-value chats to human agents.

\`\`\`
┌────────────────────────────────────────────────────────────────────────┐
│                        WHATSAPP AGENT PLATFORM                         │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│ CAMPAIGN ENGINE │         │ AUTO-WORKFLOWS  │         │ AGENT WORKSPACE │
│ ├ Lead Importer │         │ ├ Keyword Router│         │ ├ Unified Chat  │
│ ├ MSG91 Blast   │         │ ├ Node Rules    │         │ ├ Claim Queue   │
│ └ Delivery DLR  │         │ └ CRM Updater   │         │ └ Templates     │
└─────────────────┘         └─────────────────┘         └─────────────────┘
\`\`\`;

1. **Campaign & Audience Engine**: High-performance pipeline for bulk lead imports (with Excel/CSV deduplication and sanitation), segment creation, MSG91-based template messaging broadcasts, and full delivery funnel analysis (sent, delivered, read, replied).
2. **Deterministic Auto-Workflows**: A routing matrix that parses incoming webhook text against structured keyword rules to reply instantly, tags conversations on-the-fly, updates contact fields, or escalates high-sentiment intents.
3. **Agent Co-Pilot & Unified Workspace**: A multi-agent shared inbox featuring real-time client side subscription, conversational state indicators, quick-reply templates, client profiles, and supervisor dashboard.
4. **Operations & Audit Console**: Central configuration panel for template registration, agent shifts, routing preferences, analytics charts, and raw webhook ingestion metrics.

---

### Core Personas & Access Boundaries

* **Super Admin / Platform Owner**: Full cluster controls, API key rotation, billing audits, system configuration, global webhook health dashboard.
* **Supervisor / Branch Manager**: User management, custom business rule builder, agent queue routing, campaign approval, Excel lead imports, custom reports.
* **Desk Agent / Customer Representative**: Unified Chat Workspace access, active conversation list, claim queues, customer card notes, template quick-replies.

---

### UI/UX Layout Strategy (Agent Inbox)

The interface is optimized for high-density, multi-chat operational speed:
* **Left Rail (System/Status)**: Multi-branch switching, connection status indicators, and operational metrics summary.
* **Inner Sidebar (Conversations)**: Live-sorted by \`last_message_at\` with status filters (*Unassigned*, *My Chats*, *Resolved*, *Bot Active*). Contains unread badges and priority icons.
* **Central Area (Interactive Canvas)**: Continuous message viewport showing status states (delivered/read checkmarks), timeline event dividers, system action messages (e.g., *"Assigned to John Doe"*), and text composer with quick templates.
* **Right Panel (Lead Context)**: Dynamic profile card, Excel attributes, custom notes, follow-up scheduler, and workflow state overrides.`
  },
  {
    id: "system-architecture-matrix",
    title: "2. System Architecture & Component Mapping",
    shortDesc: "High-performance full-stack data flow diagram mapping FastAPI, Redis, PostgreSQL, Celery, and MSG91 webhooks.",
    category: "architecture",
    icon: "Cpu",
    detailsMd: `### Production-Scale System Architecture

This system uses a decoupled, event-driven pattern designed for high-concurrency webhook ingestion. This protects backend database connections from connection pool starvation during spike campaign blasts.

\`\`\`
                                  ┌───────────────┐
                                  │ Customer App  │
                                  │  (WhatsApp)   │
                                  └───────┬───────┘
                                          │ Inbound Webhook
                                          ▼
┌──────────────┐                  ┌───────────────┐                  ┌──────────────┐
│  React SPA   │◄─────────────────┤  Nginx Proxy  ├─────────────────►│  MSG91 APIs  │
│ (Desktop UI) │   Server-Sent    │  (Port 443)   │   REST Calls     └──────────────┘
└──────┬───────┘     Events       └───────┬───────┘
       │                                  │ /api/*, /webhooks/*
       │ HTTP Calls                       ▼
       │                          ┌───────────────┐
       └─────────────────────────►│  FastAPI App  │  JWT Token Auth
                                  │ (Port 8000)   │
                                  └───────┬───────┘
                                          │
                  ┌───────────────────────┴───────────────────────┐
                  ▼                                               ▼
         ┌─────────────────┐                             ┌─────────────────┐
         │ PostgreSQL DB   │                             │  Redis Cache    │
         │  (Primary Store)│                             │   (Job Queue)   │
         └─────────────────┘                             └────────┬────────┘
                                                                  │
                                                                  ▼
                                                         ┌─────────────────┐
                                                         │ Celery Workers  │
                                                         │ (Task Processor)│
                                                         └─────────────────┘
\`\`\`

### System Component Description

1. **Edge Routing (Nginx / SSL)**:
   * Terminates HTTPS on port 443.
   * Maps \`/api/*\` and \`/webhooks/*\` directly to the FastAPI Uvicorn upstream pool.
   * Serves optimized compiled React build assets for static frontends.
2. **Dynamic Logic Gateway (FastAPI Engine)**:
   * Fully asynchronous architecture running on Python 3.11+.
   * Exposes stateless endpoints with Pydantic payload models.
   * Handles user authentication via standard JWT Bearer flow.
3. **In-Memory Cache & Message Broker (Redis)**:
   * **Idempotency Register**: Tracks MSG91 payload message IDs (\`uuid\`) to ignore duplicate webhook requests.
   * **Job Broker**: Hosts Celery action queues for bulk list imports and batch API deliveries.
   * **Session Cache**: Holds fast status counters for system dashboards.
4. **Task Workers (Celery Pool)**:
   * **Batch Campaign Dispatcher**: Batches outgoing template calls to target segments.
   * **Excel Processor**: Parses uploaded Excel workbooks asynchronously, maps custom keys, sanitizes phone entries, and inserts records into PostgreSQL.
5. **Relational Database (PostgreSQL / Supabase)**:
   * Hard persistence, schemas, primary keys, relational data integrity, indexing, and window analytics.`
  },
  {
    id: "database-schema-ddl",
    title: "3. PostgreSQL Production DDL Schema",
    shortDesc: "Complete, production-ready DDL statements with foreign key constraints, indexes, check constraints, and performance optimizers.",
    category: "database",
    icon: "Database",
    detailsMd: `### Relational Database Schema (PostgreSQL)

This DDL includes canonical phone index constraints, composite indexes for sorting filters, and soft-deletion markers. Copy this script to initialize databases.

\`\`\`sql
-- Enable UUID capability
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. AGENTS TABLE
CREATE TABLE agents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'agent' CHECK (role IN ('admin', 'supervisor', 'agent')),
    status VARCHAR(30) NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'busy')),
    active_chats INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 2. LEADS TABLE
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL, -- Canonical E.164 formatting, e.g. +919876543210
    email VARCHAR(150),
    source VARCHAR(50) NOT NULL DEFAULT 'import',
    status VARCHAR(50) NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'interested', 'quoted', 'site_visit', 'closed')),
    segment VARCHAR(50) NOT NULL DEFAULT 'general',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. CAMPAIGNS TABLE
CREATE TABLE campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(150) NOT NULL,
    template_id VARCHAR(50) NOT NULL,
    template_name VARCHAR(100) NOT NULL,
    segment VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'queued', 'sending', 'completed', 'failed')),
    total_leads INT NOT NULL DEFAULT 0,
    sent_count INT NOT NULL DEFAULT 0,
    delivered_count INT NOT NULL DEFAULT 0,
    read_count INT NOT NULL DEFAULT 0,
    replied_count INT NOT NULL DEFAULT 0,
    created_by UUID REFERENCES agents(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. CONVERSATIONS TABLE
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lead_id UUID UNIQUE NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    assigned_agent_id UUID REFERENCES agents(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'bot_active' CHECK (status IN ('bot_active', 'pending_assignment', 'agent_assigned', 'resolved')),
    last_message_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_message_content TEXT,
    unread_count INT NOT NULL DEFAULT 0,
    tag VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. MESSAGES TABLE
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_type VARCHAR(30) NOT NULL CHECK (sender_type IN ('customer', 'agent', 'system_bot')),
    sender_id UUID REFERENCES agents(id) ON DELETE SET NULL, -- Null if customer or bot sends
    message_type VARCHAR(30) NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'document', 'template')),
    content TEXT NOT NULL,
    media_url VARCHAR(512),
    status VARCHAR(30) NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read', 'failed')),
    msg91_message_id VARCHAR(100) UNIQUE, -- Deduplication vector
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. CAMPAIGN LEADS (JUNCTION FOR DELIVERIES)
CREATE TABLE campaign_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'queued' CHECK (delivery_status IN ('queued', 'sent', 'delivered', 'read', 'failed')),
    msg91_message_id VARCHAR(100),
    delivered_at TIMESTAMP WITH TIME ZONE,
    read_at TIMESTAMP WITH TIME ZONE,
    error_details TEXT,
    UNIQUE(campaign_id, lead_id)
);

-- 7. WORKFLOW AUTOMATION RULES
CREATE TABLE workflow_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trigger_type VARCHAR(30) NOT NULL DEFAULT 'keyword' CHECK (trigger_type IN ('keyword', 'exact', 'fallback')),
    trigger_keywords TEXT NOT NULL, -- Comma-separated or regex values
    action_type VARCHAR(30) NOT NULL CHECK (action_type IN ('auto_reply', 'escalate', 'update_lead_status', 'add_tag')),
    action_value TEXT NOT NULL,
    weight INT NOT NULL DEFAULT 10, -- Rule priority mapping
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- INDEX OPTIMIZATIONS FOR CONCURRENCY
CREATE INDEX idx_leads_phone ON leads(phone);
CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_last_msg ON conversations(last_message_at DESC);
CREATE INDEX idx_messages_conversation ON messages(conversation_id, created_at DESC);
CREATE INDEX idx_campaign_leads_delivery ON campaign_leads(campaign_id, delivery_status);
CREATE INDEX idx_workflow_rules_weight ON workflow_rules(weight DESC);
\`\`\`

---

### Migration Management & Integrity Guards

* **Drizzle ORM / Alembic (FastAPI)**: Used to manage state-driven evolutionary changes (e.g., schema scripts generated from class entities).
* **Reference Safeguards**: PostgreSQL Foreign Keys ensure conversational messages are auto-purged if parent conversations are deleted.
* **Partial Functional Indexes**: \`CREATE UNIQUE INDEX idx_active_leads ON leads(phone) WHERE status != 'closed'\` allows leads to cycle out and be re-added later manually.`
  },
  {
    id: "mvp-scope-definition",
    title: "4. MVP Technical Scope Boundaries",
    shortDesc: "Precise defining points for Core functionality, technical features of MVP, and what falls Out of Scope.",
    category: "architecture",
    icon: "Target",
    detailsMd: `### In-Scope Core Capabilities

Designed to prioritize high stability, secure webhook processing, simple deterministic routing, and basic operations controls.

| functional_track | mvp_scope_capability | backend_machinery | frontend_interface |
| :--- | :--- | :--- | :--- |
| **Lead Board** | Sheet Upload & Lead Grid | Celery CSV processor, duplicate validator | File upload dropzone, paginated data grid |
| **Messages API** | Outbound Template / Chats | MSG91 Template dispatch, plain text proxy | Multi-tab workspace, Markdown bubbles |
| **Automation** | Keyword Route & Auto replies | Pattern-matching filter (triggers, weights) | Simple toggle grid, plain response values |
| **Agent Hub** | Human claiming, status, shift | Conversation assignment lock, DB transitions | Active Claim queue, Online/Offline switches |
| **Webhooks** | Ingestion & Status DLRs | Redis idempotency verification framework | Simulated diagnostic pipeline logger |

---

### Strictly Out-of-Scope (V2 Roadmap)

To maintain focus and avoid budget creep, features below are deferred:
1. **AI / LLM Integration**: No models are used initially. Workflows are entirely deterministic.
2. **True WhatsApp Interactive Templates (Menus)**: Multi-button menus or lists are omitted; text replies are used.
3. **Advanced Lead Pipelines**: No pipelines, contact tags tables, or integrations with Salesforce are structured.
4. **SIP Voice Integration**: Call routes, voicemail logs, and call center panels are out of scope.`
  },
  {
    id: "phase-wise-roadmap",
    title: "5. Phase-Wise Implementation Roadmap",
    shortDesc: "Step-by-step 4-Phase rollout plan covering foundation, operations dashboard, deployment, and pilot testing.",
    category: "architecture",
    icon: "Milestone",
    detailsMd: `### 10-Week Phased Milestones

\`\`\`
▲ [P1: Weeks 1-3] Core API & DB Foundational Pipelines
│   ├ Database configuration & ORM Entities
│   ├ Token verification systems
│   └ Webhook ingestion router & Idempotent caching middleware
│
▲ [P2: Weeks 4-6] Campaign Engine & Automation Engine
│   ├ Excel Parsing Parser (Celery / Background)
│   └ Outbound MSG91 template dispatcher & inbound routing engine
│
▲ [P3: Weeks 7-8] Real-time Agent Dashboard & Assignment
│   ├ Consolidated chat queue, status triggers
│   └ Real-time notifications (SSE)
│
▲ [P4: Weeks 9-10] Pilot Launch & Real Estate Testing
    ├ Site-visit scheduler flow
    └ Security validation & production handover 
\`\`\`

---

### Critical Path & Core Dependencies

1. **Week 3 Blocking Gate**: Webhook structure schema validation with MSG91 APIs. Fake mock payload validation matches actual formats.
2. **Week 6 Blocking Gate**: Excel library safety verification to prevent memory leak crashes during large file uploads.
3. **Week 8 Blocking Gate**: WebSockets / Server-Sent Events reliability inside target container execution environments to prevent connection dropping.`
  },
  {
    id: "api-design",
    title: "6. Production API Design Specifications",
    shortDesc: "Comprehensive API endpoints, parameter schemas, and payload examples for campaign and message pipelines.",
    category: "apis",
    icon: "Network",
    detailsMd: `### Complete OpenAPI Endpoints Matrix

All requests MUST accept and return JSON. Authentication uses JWT tokens passed as a standard Bearer header.

#### 1. Outbound & Inbound Messaging Endpoint

**POST** \`/api/v1/messages/send\`

* **Description**: Delivers a WhatsApp message (template or raw text) via MSG91 API wrapper.
* **Auth**: Agent Bearer Token
* **Request Payload**:
\`\`\`/json
{
  "lead_id": "8f3b2024-8df6-4ee8-9eb0-a5482386221c",
  "message_type": "template",
  "template_name": "plots_brochure_v1",
  "variables": {
    "lead_name": "Jane Miller",
    "property_name": "Green Meadows Township"
  }
}
\`\`\`
* **Response Payload (202 Accepted)**:
\`\`\`/json
{
  "success": true,
  "message_id": "msg_908235712534",
  "status": "queued",
  "conversation_id": "4a7ec524-77fc-4e1b-b7fb-ca2316fb3510",
  "dispatched_at": "2026-06-22T05:15:00Z"
}
\`\`\`

---

#### 2. Lead Core Pipeline Endpoint

**POST** \`/api/v1/leads/import\`

* **Description**: Submits multipart Excel form to asynchronous Celery worker to insert leads.
* **Auth**: Manager / Supervisor Role
* **Content-Type**: \`multipart/form-data\`
* **Response Payload (202 Accepted)**:
\`\`\`/json
{
  "task_id": "celery_lead_import_9082ac3",
  "status": "processing",
  "campaign_target_segment": "premium_plots_metro",
  "estimated_records": 1050
}
\`\`\`

---

#### 3. Agent Task Assignment Endpoint

**PATCH** \`/api/v1/conversations/{conversation_id}/assign\`

* **Description**: Assigns or reclaims conversations. Updates the conversation state.
* **Auth**: Supervisor / Agent Claim
* **Request Payload**:
\`\`\`/json
{
  "agent_id": "5fa23d13-097a-42fc-85fa-ea51bc2109bc",
  "action": "claim"
}
\`\`\`
* **Response Payload (200 OK)**:
\`\`\`/json
{
  "conversation_id": "4a7ec524-77fc-4e1b-b7fb-ca2316fb3510",
  "status": "agent_assigned",
  "assigned_agent_id": "5fa23d13-097a-42fc-85fa-ea51bc2109bc",
  "timestamp": "2026-06-22T05:16:12Z"
}
\`\`\``
  },
  {
    id: "frontend-modules",
    title: "7. React Frontend Architecture Design",
    shortDesc: "Strict component layout tree and state coordination flow for fluid dashboards and high-speed desks.",
    category: "apis",
    icon: "Layout",
    detailsMd: `### Front-End Component Layout Tree

Optimized with modular UI divisions to keep individual components under 300 lines for easier maintenance.

\`\`\`
          ┌───────────────────────────────────┐
          │            App.tsx                │
          └─────────────────┬─────────────────┘
                            │
         ┌──────────────────┴──────────────────┐
         ▼                                     ▼
┌──────────────────┐                  ┌──────────────────┐
│  Public Portal   │                  │   Agent Portal   │
│  (Login Layout)  │                  │ (Dashboard Room) │
└──────────────────┘                  └────────┬─────────┘
                                               │
         ┌──────────────────┬──────────────────┼──────────────────┐
         ▼                  ▼                  ▼                  ▼
┌────────────────┐ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐
│   Side Rail    │ │  Conversations │ │  Chat Canvas   │ │Lead Details bar│
│ ├ KPI Counters │ │ ├ Filtering Tabs│ │ ├ Scroll Window│ │ ├ profile form │
│ └ Shift Toggle │ │ └ Search Bar   │ │ └ Template Form│ │ └ note history │
└────────────────┘ └────────────────┘ └────────────────┘ └────────────────┘
\`\`\`

---

### Global State Coordination & Context Systems

1. **\`AuthContext\`**: Holds encrypted JWT claims, roles, active agent statuses, and profiles.
2. **\`SocketContext\`**: Re-establishes SSE / Websocket channels, catches inbound replies, updates the client conversation item list, and triggers notifications.
3. **\`ChatContext\`**: Manages active active conversations details and buffers un-sent text values per lead.

---

### Rendering Performance Optimizations

* **Virtual Scrolling**: Implemented on the main chat scroll window to maintain high render rates when dealing with conversations of over 1,000 entries.
* **Image Lazy Loading & Media Sandbox**: Automatically limits rendering weights for audio, document links, or inline images inside message bubbles until explicitly clicked.`
  },
  {
    id: "backend-modules",
    title: "8. FastAPI Structured Python Modules",
    shortDesc: "Complete FastAPI server orchestration setup detailing core directories, helper wrappers, and routing.",
    category: "apis",
    icon: "Server",
    detailsMd: `### Core FastAPI Router Implementation

Below is the clean and maintainable Python structure to configure routes, mounting Middlewares with dependency injection layers.

\`\`\`python
# main.py - High Performance FastAPI Server Gateway
import uvicorn
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Simple Database & Worker Client imports
from app.core import config, security
from app.db.session import pool_lifespan
from app.routers import webhooks, messages, leads, agents

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize connection pools, load cached templates, configure redis
    await pool_lifespan.initialize()
    yield
    # Safely drain connections
    await pool_lifespan.shutdown()

app = FastAPI(
    title="WhatsApp Agent Platform Server",
    description="Engineered FastAPI backend for real estate communications proxy",
    version="1.0.0",
    lifespan=lifespan
)

# Cross-Origin Isolation configuration for secure domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Tighten in production config files
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type", "Accept-Idempotency-Key"]
)

# Mounting routes grouping
app.include_router(webhooks.router, prefix="/webhooks", tags=["Webhooks Ingestion"])
app.include_router(messages.router, prefix="/api/v1/messages", tags=["Messages Dispatcher"])
app.include_router(leads.router, prefix="/api/v1/leads", tags=["Leads Pipelines"])
app.include_router(agents.router, prefix="/api/v1/agents", tags=["Agent Desk Control"])

@app.get("/api/healthz", status_code=status.HTTP_200_OK)
def run_health_check():
    return {"status": "operational", "cluster_node": "node-asia-1"}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, workers=4)
\`\`\`

---

### Python Dependencies Configuration

Key packages listed inside production \`requirements.txt\`:
* \`fastapi==0.110.0\` (Web runtime)
* \`uvicorn[standard]==0.28.0\` (ASGI web server)
* \`pydantic[email]==2.6.2\` (Data schemas & formatting validations)
* \`asyncpg==0.29.0\` (Asynchronous database cursor interface)
* \`celery==5.3.6\` & \`redis==5.0.2\` (Worker queues)
* \`openpyxl==3.1.2\` (Excel binary validation and parsing)`
  },
  {
    id: "webhook-processing-flow",
    title: "9. MSG91 Inbound Webhook Execution Pipeline",
    shortDesc: "Complete webhook mapping pipeline with sequence validations, JSON bodies, and FastAPI parsers.",
    category: "workflows",
    icon: "Workflow",
    detailsMd: `### Inbound Message JSON Payload from MSG91

The webhook payloads sent by MSG91 use the format below. Your validation router must parse this correctly.

\`\`\`/json
{
  "event": "inbound_message",
  "whatsapp_channel_id": "wa_ch_8091238",
  "timestamp": "2026-06-22T05:18:41.312Z",
  "message_id": "msg91_wa_unique_90283",
  "sender": {
    "phone": "+919876543210",
    "name": "David Carter"
  },
  "message": {
    "type": "text",
    "text": "Hello, I want to book a site-visit for Green Meadows plots this Friday.",
    "media": null
  }
}
\`\`\`

---

### Webhook Engine Sequence Flowchart

Our ingestion path routes payloads to prevent duplicate writes and handle automations smoothly.

\`\`\`
[MSG91 Webhook]
       │
       ▼
 [FastAPI Endpoints] ──► (Verify Signature Headers & Auth Token)
       │
       ▼
[Redis Cache Check] ──► (Message ID in Cache? Yes ──► Respond 200 OK & Drop)
       │ No
       ▼
[Cache/Lock Payload] ──► (Save message ID in Redis for 10-Min Window)
       │
       ├─────────────────────────────────┐
       ▼ Asynchronous Process            ▼ Fast Sync Action
[DB Transaction Pipeline]          [Respond to MSG91]
       │                            ──► Return 200 OK Immediately
       ├─► Check if Lead Exists
       │   ├─ Yes: Link Lead UUID
       │   └─ No:  Auto-create lead
       │
       ├─► Locate or Create Conversation Record
       │
       ├─► SQL Insert: Insert Message record
       │
       ├─► Check Automation Workflows Matrix
       │   ├─ Match Trigger Rule ──► Execute Action (e.g. auto-reply / tag)
       │   └─ No Trigger Match   ──► Auto-escalate to Claim Queue
       │
       ▼
 [Notify Connected-Desk UI] ──► (Server-Sent Event: Broadcast Active Refresh)
\`\`\``
  },
  {
    id: "customer-lifecycle-workflow",
    title: "10. Lead Lifecycle & Context Flow",
    shortDesc: "Real Estate Customer state movement tracking from import, conversation bot, to final sale.",
    category: "workflows",
    icon: "Repeat",
    detailsMd: `### State Transition Engine (Leads)

Leads move through logical statuses. These status changes write historical change records to ensure accurate supervisor reporting.

\`\`\`
   ┌─────────────┐
   │ 1. IMPORTED │ ──► (Campaign blast sent via MSG91 Template)
   └──────┬──────┘
          │
          ▼
   ┌─────────────┐
   │ 2. REPLIED  │ ──► (Lead replies. Converation starts & status changes)
   └──────┬──────┘
          │
          ├───────── Bot solves query (FAQ / Brochures) ──► Mark Resolved
          ▼
   ┌─────────────┐
   │3.INTERESTED │ ──► (Customer asks pricing or site-visit)
   └──────┬──────┘
          │
          ├─── Escalates to desk ──► Claimed by Desk Agent (Real Estate Spec)
          ▼
   ┌─────────────┐
   │ 4. VISITED  │ ──► (Site-visit completes; status set to VISITED/QUOTED)
   └──────┬──────┘
          │
          ├───────── Handled in Unified Workspace Panel
          ▼
   ┌─────────────┐
   │  5. CLOSED  │ ──► (Sale complete, contact deactivated in Campaign Queue)
   └─────────────┘
\`\`\`

---

### Custom Transition Validation Logic (FastAPI)

\`\`\`python
# transition_engine.py
class LeadStateController:
    ALLOWED_PATHS = {
        'new': ['contacted', 'closed'],
        'contacted': ['interested', 'closed'],
        'interested': ['quoted', 'site_visit', 'closed'],
        'quoted': ['site_visit', 'closed'],
        'site_visit': ['closed'],
        'closed': ['new'] # Recycles allowed if campaign needs re-entry
    }

    @classmethod
    def apply_state(cls, current: str, target: str) -> bool:
        if target in cls.ALLOWED_PATHS.get(current, []):
            return True
        raise HTTPException(
            status_code=400,
            detail=f"Regulatory Action Guard: Field change from {current} to {target} is blocked."
        )
\`\`\``
  },
  {
    id: "conversation-management",
    title: "11. Conversation State Engine Specifications",
    shortDesc: "Comprehensive session lifecycle layout: bot automated response, human handoff, and ticket closure.",
    category: "workflows",
    icon: "MessageSquare",
    detailsMd: `### Lifecycle State Matrix

This engine governs who holds control of the incoming chat feed (Bot vs. Agent).

| original_state | target_state | trigger_action | state_behavior_outcomes |
| :--- | :--- | :--- | :--- |
| \`bot_active\` | \`pending_assignment\`| Lead requests human assistance or keywords match escalation rules | Bot self-silences; Chat moves to Team Claim Queue; alerts supervising desks. |
| \`pending_assignment\` | \`agent_assigned\` | Desk agent hits 'Claim Chat' button on dashboard | Assigns \`agent_id\`; sends system action message to user: *"Assigned to Agent Name"*. |
| \`agent_assigned\` | \`resolved\` | Agent clicks 'Resolve Conversation' on control board | Closes session window; Reactivates Bot listener on standard 24-window fallback. |
| \`resolved\` | \`bot_active\` | Customer sends text after 24-hour window expirations | Restarts automated greeting block cleanly. |

---

### Auto-Mute Middleware Strategy

To prevent bots from responding while a human agent is actively talking to a customer:
* When conversation status equals \`agent_assigned\` or \`pending_assignment\`, the automation matching rules are bypassed.
* Messages fromagents instantly reset the conversation's internal unread badge counters to zero.`
  },
  {
    id: "employee-assignment",
    title: "12. Human Claim & Workspace Protocols",
    shortDesc: "Clear instructions detailing Round-Robin assignments, manual Claim methods, and backup escalations.",
    category: "workflows",
    icon: "UserCheck",
    detailsMd: `### Lead Routing Distribution Method

To ensure leads are handled quickly and fairly, supervisors can choose one of three assignment patterns:

1. **Self-Claim (Pull Model) - DEFAULT**:
   * All escalated chats reside in the shared \`pending_assignment\` bucket.
   * Desk representatives claim conversations directly based on their current load limits.
2. **Deterministic Round-Robin (Push Model)**:
   * System fetches all agents currently flagged \`status = 'online'\` and active limit capacity (< 10).
   * Assigns incoming leads sequentially: \`next_agent_id = active_agents[index % len(active_agents)]\`.
3. **Sticky Lead Ownership Mapping**:
   * If the lead matches an existing contact with a previously set \`assigned_agent_id\` who is online, it routes directly back to them.

---

### Automated S.O.S Escalation Escalations

* **Timer Escalation (15-Minute Breaches)**:
  * If a chat stays in \`pending_assignment\` with no agent claims for over 15 minutes, a cron worker alerts supervisors:
  \`\`\`sql
  -- Query target breeches
  SELECT id, lead_id FROM conversations 
  WHERE status = 'pending_assignment' 
    AND last_message_at < NOW() - INTERVAL '15 minutes';
  \`\`\`
* **Shift-Guard Fallback**: If an agent goes \`offline\`, their open but unresolved sessions are returned to \`pending_assignment\`.`
  },
  {
    id: "reporting-architecture",
    title: "13. System Metrics & Reporting Schemas",
    shortDesc: "Aggregated statistical views, analytic triggers, and PostgreSQL database queries for visual dashboards.",
    category: "database",
    icon: "BarChart3",
    detailsMd: `### Essential Executive KPI Performance Definitions

1. **Lead Conversion Rate (LCR %)**: Percentage of imported leads reaching \`status = 'closed'\`.
2. **Mean Response Latency (MRT)**: Average seconds between customer message insertion and corresponding agent response insertion.
3. **Campaign Click-Through-Ratio (CTR %)**: Standard conversion tracking for custom CTA link clicks.
4. **Agent Utilization Index**: Ratio of assigned active chats over total shift capacity.

---

### Dashboard Aggregation Query (SQL)

A optimized dashboard reporting aggregation query to pull critical performance metrics in one fast query:

\`\`\`sql
-- Daily Performance Summary for Branch Supervisor
SELECT 
    c.id AS campaign_id,
    c.name AS campaign_name,
    c.total_leads,
    c.sent_count,
    c.delivered_count,
    -- Prevent divide by zero error
    ROUND((c.delivered_count::DECIMAL / NULLIF(c.sent_count, 0)) * 100, 2) AS delivery_rate_pct,
    ROUND((c.read_count::DECIMAL / NULLIF(c.delivered_count, 0)) * 100, 2) AS read_rate_pct,
    ROUND((c.replied_count::DECIMAL / NULLIF(c.delivered_count, 0)) * 100, 2) AS response_rate_pct
FROM campaigns c
WHERE c.created_at >= NOW() - INTERVAL '30 days'
ORDER BY c.created_at DESC;
\`\`\`

---

### System Performance Metrics Schema

To power fast, resource-friendly dashboards, high-volume tables write aggregated data hourly into a separate table:

\`\`\`sql
CREATE TABLE hourly_kpi_snapshots (
    snapshot_time TIMESTAMP PRIMARY KEY DEFAULT CURRENT_TIMESTAMP,
    active_conversations_count INT,
    average_agent_response_seconds INT,
    pending_escalation_count INT,
    msg91_outbound_errors_count INT
);
\`\`\``
  },
  {
    id: "future-ai-architecture",
    title: "14. Future-Ready AI Extension Points",
    shortDesc: "Modular placeholders, token budget guards, fallback mechanisms, and metadata storage for LLM layers.",
    category: "deployment",
    icon: "BrainCircuit",
    detailsMd: `### Phased AI Deployment Approach

Our architecture keeps processing pipelines decoupled to allow AI integrations to be introduced later with minimal code changes.

\`\`\`
                         [Incoming WhatsApp Webhook]
                                      │
                                      ▼
                        [Are AI Copilots Active?]
                           ├── NO: Execute Deterministic Rules (MVP)
                           └── YES: Execute Smart Routing Pipeline (V2)
                                      │
                                      ├─► run Intent Detection Model (Gemini Pro)
                                      │   ├─ Buy Real Estate -> Route to Premium Desk
                                      │   └─ Support Query  -> Smart KB Match (RAG)
                                      │
                                      └─► run Token-saving Semantic Cache Check
                                          ├─ Match Found: Deploy Cache Response
                                          └─ Cache Miss: Call API & Update Cache
\`\`\`

---

### Sandbox Code: API Token Router & Fallback Guards

This template shows how to safely run AI routers without risking crashes or budget runaways if the AI service is unavailable:

\`\`\`python
# ai_connector.py - Safe Integration Wrapper
import os
import logging
from google import genai
from google.genai import types

logger = logging.getLogger("AI_Gateway")

class SafeAIGateway:
    def __init__(self):
        # Graceful handling if API keys are missing during early stages
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.client = genai.Client(api_key=self.api_key) if self.api_key else None
        self.token_monthly_cap = 2000000 # 2M token safety limit
        
    async def parse_customer_intent(self, user_text: str) -> dict:
        if not self.client:
            logger.warning("Gemini Client not initialized. Dropping back to deterministic processing.")
            return {"intent": "fallback", "confidence": 1.0}
            
        try:
            # Keep prompts narrow and use system instructions to save tokens
            response = self.client.models.generate_content(
                model='gemini-2.5-flash',
                contents=user_text,
                config=types.GenerateContentConfig(
                    system_instruction=(
                        "You are a real-estate intent extraction bot. "
                        "Categorize input into JSON keys: 'intent' (VALUES: pricing, brochure, site_visit, general) "
                        "and 'confidence' (FLOAT 0-1)."
                    ),
                    response_mime_type="application/json"
                )
            )
            return response.text
        except Exception as err:
            logger.error(f"Gemini API handshake failed: {err}. Routing to deterministic fallback.")
            return {"intent": "fallback", "confidence": 1.0}
\`\`\``
  },
  {
    id: "production-deployment",
    title: "15. VPS Production Deployment Blueprint",
    shortDesc: "Complete setup configuration file containing docker-compose configuration files, nginx server setups, and environment configurations.",
    category: "deployment",
    icon: "Terminal",
    detailsMd: `### Component Setup File: \`docker-compose.prod.yml\`

This setup deploys the complete stack using standard container virtualization.

\`\`\`yaml
version: '3.8'

services:
  nginx-router:
    image: nginx:1.25-alpine
    container_name: production_nginx_gateway
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
    depends_on:
      - backend-api
      - frontend-client

  backend-api:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    container_name: uvicorn_fastapi_server
    environment:
      - DATABASE_URL=postgresql://app_owner:SecureVault772@postgres-db:5432/platform_db
      - REDIS_URL=redis://redis-broker:6379/0
      - MSG91_AUTH_KEY=812739129asdkja892312
    depends_on:
      - postgres-db
      - redis-broker

  celery-worker:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    command: celery -A app.core.celery_app worker --loglevel=info
    container_name: celery_task_worker
    environment:
      - DATABASE_URL=postgresql://app_owner:SecureVault772@postgres-db:5432/platform_db
      - REDIS_URL=redis://redis-broker:6379/0

  postgres-db:
    image: postgres:15-alpine
    container_name: primary_postgres_db
    volumes:
      - pgdata_store:/var/lib/postgresql/data
    environment:
      - POSTGRES_USER=app_owner
      - POSTGRES_PASSWORD=SecureVault772
      - POSTGRES_DB=platform_db

  redis-broker:
    image: redis:7-alpine
    container_name: cluster_redis_cache

volumes:
  pgdata_store:
\`\`\`

---

### Setup file: \`nginx.conf\` Gateway Routing

Routing configuration ensures static client builds are served efficiently and API queries route smoothly.

\`\`\`nginx
server {
    listen 80;
    server_name portal.yourcompany.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name portal.yourcompany.com;

    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    # Backend Direct Proxy
    location /api/ {
        proxy_pass http://backend-api:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Ingestion Webhooks Direct Proxy
    location /webhooks/ {
        proxy_pass http://backend-api:8000;
        proxy_set_header Host $host;
        proxy_buffering off;
        proxy_read_timeout 600s;
    }

    # Frontend Compiled SPA Build Asset Serving
    location / {
        root /usr/share/nginx/html;
        try_files $uri $uri/ /index.html;
    }
}
\`\`\``
  },
  {
    id: "security-hardening",
    title: "16. Security Hardening Policies",
    shortDesc: "Critical security controls: signature validation, rate limits, audit procedures, and database privacy practices.",
    category: "deployment",
    icon: "ShieldAlert",
    detailsMd: `### Enterprise Hardening Standards

1. **MSG91 Webhook Signature Validation**:
   * All inbound webhook requests are checked against a signature header to block unauthorized spoofing.
   * Verify signature hashing: \`HMAC-SHA256(header_timestamp + payload, system_secret)\`.
2. **Access Control Matrices (RBAC)**:
   * **Desk Agent**: Restricted to their own workspaces. They cannot export lead lists or view global campaign logs.
   * **Supervisor**: Authorization to upload leads, create templates, and configure automated rules.
3. **Sensitive Data Protection & Logging**:
   * Canonical phone numbers run through encryption logic (\`AES-256-GCM\`) before saving in analytical datasets.
   * Access logs track any agent export actions: \`WHO, WHEN, WHAT_DATA, RECORD_COUNT\`.

---

### Webhook Validation Filter Code (Python)

\`\`python
# signature.py - Protect Endpoint from Inbound Spoofing
import hmac
import hashlib
from fastapi import Request, HTTPException, status

async def validate_msg91_origin(request: Request, trusted_secret: str):
    provided_signature = request.headers.get("X-Msg91-Signature")
    request_timestamp = request.headers.get("X-Msg91-Timestamp")
    
    if not provided_signature or not request_timestamp:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Header Guard: Signature attributes missing."
        )
        
    raw_payload = await request.body()
    constructed_signature_source = f"{request_timestamp}.{raw_payload.decode()}"
    calculated_hash = hmac.new(
        trusted_secret.encode(),
        constructed_signature_source.encode(),
        hashlib.sha256
    ).hexdigest()
    
    if not hmac.compare_digest(provided_signature, calculated_hash):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Signature Verification Check Mismatch."
        )
\`\`\``
  },
  {
    id: "system-folder-tree",
    title: "17. Codebase Folder Structure Map",
    shortDesc: "Complete, production-grade folder structure for both FastAPI backend and React frontend.",
    category: "deployment",
    icon: "FolderGit2",
    detailsMd: `### Production Codebase Layout Map

The modular packaging structure below ensures clean separation of concerns:

\`\`\`
├── requirements.txt
├── docker-compose.prod.yml
│
├── backend/
│   ├── Dockerfile.prod
│   ├── pyproject.toml
│   │
│   └── app/
│       ├── main.py                    # Server initiation gateway
│       │
│       ├── core/                      # Core configuration and security
│       │   ├── config.py              # Environment variables parser
│       │   ├── security.py            # Password hashing, JWT auth
│       │   ├── celery_app.py          # Asynchronous worker definition
│       │   └── signature.py           # Webhook verification
│       │
│       ├── db/                        # Database connectivity & models
│       │   ├── session.py             # Pgpool initialization lifespans
│       │   └── models.py              # SQLModel/SQLAlchemy entities
│       │
│       ├── routers/                   # API Routing modules
│       │   ├── webhooks.py            # Webhook receivers
│       │   ├── messages.py            # Conversation messaging 
│       │   ├── leads.py               # Lead board uploads
│       │   └── agents.py              # Desk operations control
│       │
│       └── workers/                   # Async task runners
│           ├── excel_importer.py      # Async lead import workers
│           └── msg91_sender.py        # Outbound API delivery workers
│
└── frontend/
    ├── package.json
    ├── tailwind.config.js
    ├── index.html
    │
    └── src/
        ├── main.tsx                   # Client entry point
        ├── App.tsx                    # Shared layouts and routers
        ├── types.ts                   # Unified type definitions
        │
        ├── contexts/                  # React state wrappers
        │   ├── AuthContext.tsx        # Agent session state
        │   ├── SocketContext.tsx      # Real-time message events router
        │   └── ChatContext.tsx        # Active chat selection queues
        │
        ├── components/                # Modular client elements
        │   ├── SidebarNav.tsx         # Left panel navigation
        │   ├── ChatWindow.tsx         # Center message viewport
        │   ├── LeadPanel.tsx          # Contact card inspector
        │   └── SchemaViewer.tsx       # SQL database visualizer
        │
        └── views/                     # Screen canvases
            ├── InboxView.tsx          # Agent desk workspace
            ├── CampaignView.tsx       # Excel upload operations
            └── AnalyticsView.tsx      # Metrics dashboards
\`\`\``
  },
  {
    id: "development-milestones",
    title: "18. Engineering Quality Controls",
    shortDesc: "Validation rules, automated testing commands, and verification gates before releasing code.",
    category: "deployment",
    icon: "CheckSquare",
    detailsMd: `### Production-Ready Quality Control Checklist

To ensure a successful deployment, the system must pass these four programmatic checks in our CI/CD pipeline:

1. **Syntax & Formatting Standards**:
   * Python code formatting: \`ruff check .\` or \`flake8 .\` checking PEP8 compliance.
   * JS/TS client formatting: \`npm run lint\` checking type layouts and dependencies.
2. **Automated Testing Pipelines**:
   * Unit tests covering endpoints, security helpers, and router controls:
   \`\`\`/bash
   # Run suite with coverage analysis
   pytest --cov=app --cov-report=term-missing tests/
   \`\`\`
3. **Relational Schema Migrations Guard**:
   * Migration state audit checking database sync logs:
   \`\`\`/bash
   alembic current
   \`\`\`
4. **Mock Load Testing Procedures (Webhook Ingestion)**:
   * Perform automated traffic tests using Locust to verify that webhook processing holds under sustained traffic load:
   \`\`\`/bash
   locust -f tests/load_test_webhooks.py --headless -u 100 -r 10 --run-time 2m
   \`\`\``
  }
];
