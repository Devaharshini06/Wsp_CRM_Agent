import { useState } from 'react';
import { Database, Key, HelpCircle, Eye, Copy, Check, GitCommit, Code } from 'lucide-react';

interface ColumnMeta {
  name: string;
  type: string;
  nullable: boolean;
  isPk: boolean;
  isFk: boolean;
  references?: string;
  description: string;
}

interface IndexMeta {
  name: string;
  columns: string;
  type: string;
  description: string;
}

interface TableMeta {
  name: string;
  description: string;
  columns: ColumnMeta[];
  indexes: IndexMeta[];
  ddl: string;
}

const DATABASE_CATALOG: TableMeta[] = [
  {
    name: 'companies',
    description: 'SaaS multi-tenant company settings. All workflows, menus, and configurations belong to a company scope.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'Surrogate primary key auto-generated via gen_random_uuid().' },
      { name: 'name', type: 'VARCHAR(150)', nullable: false, isPk: false, isFk: false, description: 'Legal / trade brand name displayed to customers in automated chats.' },
      { name: 'description', type: 'TEXT', nullable: true, isPk: false, isFk: false, description: 'Short company profile returned when About Us menu is activated.' },
      { name: 'email', type: 'VARCHAR(150)', nullable: true, isPk: false, isFk: false, description: 'Primary contact email.' },
      { name: 'phone', type: 'VARCHAR(30)', nullable: true, isPk: false, isFk: false, description: 'Official office trunk line.' },
      { name: 'address', type: 'TEXT', nullable: true, isPk: false, isFk: false, description: 'Physical global office address.' },
      { name: 'website', type: 'VARCHAR(150)', nullable: true, isPk: false, isFk: false, description: 'Web domain URL.' },
      { name: 'created_at', type: 'TIMESTAMP WITH TZ', nullable: false, isPk: false, isFk: false, description: 'Creation date timestamp.' }
    ],
    indexes: [
      { name: 'companies_pkey', columns: 'id', type: 'B-Tree UNIQUE', description: 'Primary key clustering index.' }
    ],
    ddl: `CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  description TEXT,
  email VARCHAR(150),
  phone VARCHAR(30),
  address TEXT,
  website VARCHAR(150),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
  },
  {
    name: 'users',
    description: 'System operators, admins, and support managers. Handles manual thread acquisition and desk login credentials.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'Primary key.' },
      { name: 'email', type: 'VARCHAR(150)', nullable: false, isPk: false, isFk: false, description: 'Unique agent business login email.' },
      { name: 'name', type: 'VARCHAR(100)', nullable: false, isPk: false, isFk: false, description: 'Display name of user.' },
      { name: 'role', type: 'VARCHAR(30)', nullable: false, isPk: false, isFk: false, description: 'Roles: [admin, agent]. Restricts SaaS menu settings edit access.' },
      { name: 'status', type: 'VARCHAR(30)', nullable: false, isPk: false, isFk: false, description: 'Live status flagging: [online, offline].' },
      { name: 'created_at', type: 'TIMESTAMP WITH TZ', nullable: false, isPk: false, isFk: false, description: 'Timestamp.' }
    ],
    indexes: [
      { name: 'users_pkey', columns: 'id', type: 'B-Tree UNIQUE', description: 'Clustered index constraint.' },
      { name: 'idx_users_email_uq', columns: 'email', type: 'B-Tree UNIQUE', description: 'Guarantees single login hash handles.' }
    ],
    ddl: `CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(150) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(30) NOT NULL CONSTRAINT chk_user_role CHECK (role IN ('admin', 'agent')),
  status VARCHAR(30) NOT NULL DEFAULT 'offline' CONSTRAINT chk_user_status CHECK (status IN ('online', 'offline')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
  },
  {
    name: 'services',
    description: 'Registry of business services that can be dynamically output when are selected during the chat menu tree.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'ID.' },
      { name: 'company_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'companies(id)', description: 'Links service to target company ownership.' },
      { name: 'name', type: 'VARCHAR(150)', nullable: false, isPk: false, isFk: false, description: 'Title of service (e.g. Suburban Land appraisals).' },
      { name: 'description', type: 'TEXT', nullable: false, isPk: false, isFk: false, description: 'Description.' },
      { name: 'image_keyword', type: 'VARCHAR(100)', nullable: true, isPk: false, isFk: false, description: 'Vibe graphic template keyword.' },
      { name: 'attachment_name', type: 'VARCHAR(250)', nullable: true, isPk: false, isFk: false, description: 'Document name distributed to consumers.' }
    ],
    indexes: [
      { name: 'services_pkey', columns: 'id', type: 'B-Tree UNIQUE', description: 'Primary key.' },
      { name: 'idx_services_company', columns: 'company_id', type: 'B-Tree', description: 'Speeds up dynamic services loading per tenant.' }
    ],
    ddl: `CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  image_keyword VARCHAR(100),
  attachment_name VARCHAR(250)
);`
  },
  {
    name: 'products',
    description: 'Inventory/Product listings, pricing rates, and availability indexes referenced in rule-based chat flow.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'Primary key.' },
      { name: 'company_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'companies(id)', description: 'Links asset to company ownership.' },
      { name: 'name', type: 'VARCHAR(150)', nullable: false, isPk: false, isFk: false, description: 'Name (e.g. Corner Plot - Block A)' },
      { name: 'price', type: 'NUMERIC(14,2)', nullable: false, isPk: false, isFk: false, description: 'Price rate.' },
      { name: 'currency', type: 'VARCHAR(10)', nullable: false, isPk: false, isFk: false, description: 'Currency (default: USD)' },
      { name: 'is_available', type: 'BOOLEAN', nullable: false, isPk: false, isFk: false, description: 'Availability index toggle.' },
      { name: 'description', type: 'TEXT', nullable: true, isPk: false, isFk: false, description: 'Short technical descriptions.' }
    ],
    indexes: [
      { name: 'idx_products_company_avail', columns: 'company_id, is_available', type: 'B-Tree', description: 'Filters active stock arrays instantly.' }
    ],
    ddl: `CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  price NUMERIC(14,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  description TEXT
);`
  },
  {
    name: 'menus',
    description: 'Active menu container. A company can map different menu routing pipelines for different branches/channels.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'Primary identifier.' },
      { name: 'company_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'companies(id)', description: 'Links menu structure to tenant.' },
      { name: 'name', type: 'VARCHAR(100)', nullable: false, isPk: false, isFk: false, description: 'Label, e.g. Primary WhatsApp Auto-Welcome' },
      { name: 'is_primary', type: 'BOOLEAN', nullable: false, isPk: false, isFk: false, description: 'If true, targets inbound un-escalated channel messages.' }
    ],
    indexes: [
      { name: 'idx_menus_is_primary', columns: 'company_id, is_primary', type: 'B-Tree', description: 'Locks down default routing structure.' }
    ],
    ddl: `CREATE TABLE menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT TRUE
);`
  },
  {
    name: 'menu_items',
    description: 'Individual tree nodes defining options, menu digits, response types, and parent-child relationships (enables multi-level nesting!).',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'ID.' },
      { name: 'menu_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'menus(id)', description: 'Belongs to a specific menu layout.' },
      { name: 'key', type: 'VARCHAR(10)', nullable: false, isPk: false, isFk: false, description: 'User input key (e.g. 1, 2, a, 9).' },
      { name: 'label', type: 'VARCHAR(100)', nullable: false, isPk: false, isFk: false, description: 'Display content of menu, e.g. Pricing & Rates' },
      { name: 'action_type', type: 'VARCHAR(50)', nullable: false, isPk: false, isFk: false, description: 'Trigger type: [text_response, list_services, list_products, list_faqs, escalate_visit, escalate_callback, escalate_agent, nested_menu]' },
      { name: 'response_content', type: 'TEXT', nullable: true, isPk: false, isFk: false, description: 'Static response copy returned to user if static action.' },
      { name: 'parent_item_id', type: 'UUID', nullable: true, isPk: false, isFk: true, references: 'menu_items(id)', description: 'Points to high-level option for deep nested trees.' },
      { name: 'order', type: 'INT', nullable: false, isPk: false, isFk: false, description: 'Output display sorting sequence.' }
    ],
    indexes: [
      { name: 'idx_menu_items_routing', columns: 'menu_id, parent_item_id, key', type: 'B-Tree UNIQUE', description: 'Powers deterministic single-hop routing evaluations when parsing webhook payload.' }
    ],
    ddl: `CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_id UUID NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
  key VARCHAR(10) NOT NULL,
  label VARCHAR(100) NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  response_content TEXT,
  parent_item_id UUID REFERENCES menu_items(id) ON DELETE SET NULL,
  "order" INT NOT NULL DEFAULT 0
);`
  },
  {
    name: 'faqs',
    description: 'Company FAQ database. Categorized entries searched or presented during dynamic user inquiries.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'ID.' },
      { name: 'company_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'companies(id)', description: 'Links faq to company.' },
      { name: 'category', type: 'VARCHAR(100)', nullable: false, isPk: false, isFk: false, description: 'Category grouping (e.g. Deeds, Sizing).' },
      { name: 'question', type: 'TEXT', nullable: false, isPk: false, isFk: false, description: 'Target query.' },
      { name: 'answer', type: 'TEXT', nullable: false, isPk: false, isFk: false, description: 'Target reply.' }
    ],
    indexes: [
      { name: 'faqs_pkey', columns: 'id', type: 'B-Tree UNIQUE', description: 'Primary key.' }
    ],
    ddl: `CREATE TABLE faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  category VARCHAR(100) NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL
);`
  },
  {
    name: 'leads',
    description: 'SaaS Customer registry. Tracks basic contact attributes, active CRM pipelines state, and notes.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'ID.' },
      { name: 'name', type: 'VARCHAR(100)', nullable: false, isPk: false, isFk: false, description: 'Prospect clean full name.' },
      { name: 'phone', type: 'VARCHAR(24)', nullable: false, isPk: false, isFk: false, description: 'E.164 unique mobile identifier used to root inbound webhook triggers.' },
      { name: 'email', type: 'VARCHAR(150)', nullable: true, isPk: false, isFk: false, description: 'Email address.' },
      { name: 'status', type: 'VARCHAR(40)', nullable: false, isPk: false, isFk: false, description: 'Pipeline stage: [new, interested, visit_requested, callback_requested, assigned, closed_won, closed_lost]' },
      { name: 'assigned_agent', type: 'VARCHAR(100)', nullable: true, isPk: false, isFk: false, description: 'Human representative in charge.' },
      { name: 'last_interaction', type: 'TIMESTAMP WITH TZ', nullable: false, isPk: false, isFk: false, description: 'Sort criteria for live dashboard feed.' },
      { name: 'notes', type: 'TEXT', nullable: true, isPk: false, isFk: false, description: 'Representative notes regarding ongoing client discussions.' },
      { name: 'created_at', type: 'TIMESTAMP WITH TZ', nullable: false, isPk: false, isFk: false, description: 'Infield creation timestamp.' }
    ],
    indexes: [
      { name: 'idx_leads_phone_uq', columns: 'phone', type: 'B-Tree UNIQUE', description: 'Guarantees absolute contact entity deduplication during automated excel ingestion.' }
    ],
    ddl: `CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(24) UNIQUE NOT NULL,
  email VARCHAR(150),
  status VARCHAR(40) NOT NULL DEFAULT 'new',
  assigned_agent VARCHAR(100),
  last_interaction TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
  },
  {
    name: 'conversations',
    description: 'Active thread controller. Orchestrates handoff, tracking current nesting path or locking takeover status.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'ID.' },
      { name: 'lead_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'leads(id)', description: 'Links conversation session to target customer.' },
      { name: 'current_menu_node_id', type: 'UUID', nullable: true, isPk: false, isFk: true, references: 'menu_items(id)', description: 'Stores current nested dynamic path.' },
      { name: 'is_escalated', type: 'BOOLEAN', nullable: false, isPk: false, isFk: false, description: 'If true, dynamic auto BOT is muted, forwarding responses to human agent.' },
      { name: 'provider', type: 'VARCHAR(30)', nullable: false, isPk: false, isFk: false, description: 'Simulated communication port. Values: [msg91, meta, telegram, sms]' },
      { name: 'unread_count', type: 'INT', nullable: false, isPk: false, isFk: false, description: 'Message unread counter.' },
      { name: 'last_message_at', type: 'TIMESTAMP WITH TZ', nullable: false, isPk: false, isFk: false, description: 'Timestamp.' }
    ],
    indexes: [
      { name: 'idx_conversations_escalation', columns: 'is_escalated', type: 'B-Tree', description: 'Filters urgent takeover items in Operator Inbox.' }
    ],
    ddl: `CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  current_menu_node_id UUID REFERENCES menu_items(id) ON DELETE SET NULL,
  is_escalated BOOLEAN NOT NULL DEFAULT FALSE,
  provider VARCHAR(30) NOT NULL DEFAULT 'msg91',
  unread_count INT NOT NULL DEFAULT 0,
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
  },
  {
    name: 'messages',
    description: 'Un-decoupled granular chat exchanges. Connects system outputs and customer webhook inputs.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'ID.' },
      { name: 'conversation_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'conversations(id)', description: 'Target session thread.' },
      { name: 'sender_type', type: 'VARCHAR(30)', nullable: false, isPk: false, isFk: false, description: 'Identify sender: [customer, system_bot, agent].' },
      { name: 'sender_name', type: 'VARCHAR(100)', nullable: false, isPk: false, isFk: false, description: 'Friendly sender visual name.' },
      { name: 'content', type: 'TEXT', nullable: false, isPk: false, isFk: false, description: 'Body text.' },
      { name: 'timestamp', type: 'TIMESTAMP WITH TZ', nullable: false, isPk: false, isFk: false, description: 'Dispatch epoch.' }
    ],
    indexes: [
      { name: 'idx_messages_chrono', columns: 'conversation_id, timestamp ASC', type: 'B-Tree', description: 'Sequences complete chat flow correctly.' }
    ],
    ddl: `CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_type VARCHAR(30) NOT NULL,
  sender_name VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
  },
  {
    name: 'activities',
    description: 'Audit logs tracking webhook dispatches, CRM status transitions, note logging, and manual takeover triggers.',
    columns: [
      { name: 'id', type: 'UUID', nullable: false, isPk: true, isFk: false, description: 'ID.' },
      { name: 'lead_id', type: 'UUID', nullable: false, isPk: false, isFk: true, references: 'leads(id)', description: 'Target audit profile.' },
      { name: 'type', type: 'VARCHAR(45)', nullable: false, isPk: false, isFk: false, description: 'Logs type: [status_change, menu_click, escalation, notes_added, manual_message, import].' },
      { name: 'description', type: 'TEXT', nullable: false, isPk: false, isFk: false, description: 'Description, e.g. Status changed from NEW to VISIT_REQUESTED.' },
      { name: 'timestamp', type: 'TIMESTAMP WITH TZ', nullable: false, isPk: false, isFk: false, description: 'Time.' }
    ],
    indexes: [
      { name: 'idx_activities_lead', columns: 'lead_id', type: 'B-Tree', description: 'Loads lifecycle log trace on request.' }
    ],
    ddl: `CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  type VARCHAR(45) NOT NULL,
  description TEXT NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`
  }
];

export default function DatabaseVisualizer() {
  const [activeTable, setActiveTable] = useState<string>(DATABASE_CATALOG[7].name); // Default to leads
  const [copiedData, setCopiedData] = useState<string | null>(null);

  const currentTable = DATABASE_CATALOG.find(t => t.name === activeTable) || DATABASE_CATALOG[7];

  const handleCopyDDL = (ddlStr: string, key: string) => {
    navigator.clipboard.writeText(ddlStr);
    setCopiedData(key);
    setTimeout(() => setCopiedData(null), 2500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="database-visualizer-root">
      {/* Schema Navigation Rail - 3 columns */}
      <div className="lg:col-span-3 flex flex-col gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 pl-2 mb-1 flex items-center gap-1.5 select-none">
          <Database size={13} className="text-emerald-500" />
          <span>Tables ({DATABASE_CATALOG.length})</span>
        </span>
        <div className="flex flex-col gap-1.5 select-none">
          {DATABASE_CATALOG.map((tbl) => {
            const isSelected = tbl.name === activeTable;
            return (
              <button
                key={tbl.name}
                onClick={() => setActiveTable(tbl.name)}
                className={`w-full text-left px-3.5 py-3 rounded-xl border text-sm font-semibold transition-all duration-150 flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-700 hover:bg-zinc-50'
                }`}
                id={`db-tbl-nav-${tbl.name}`}
              >
                <code className="font-mono text-xs">{tbl.name}</code>
                {isSelected && <span className="w-1.5 h-1.5 bg-emerald-550 bg-emerald-600 rounded-full"></span>}
              </button>
            );
          })}
        </div>

        {/* ER Map Helper Card */}
        <div className="mt-4 p-4 rounded-xl border border-zinc-200 bg-zinc-50/50 select-none">
          <div className="flex items-center gap-2 mb-2 text-zinc-800">
            <GitCommit size={14} className="text-emerald-500 shrink-0" />
            <h5 className="font-bold text-xs uppercase tracking-wider">Referential Key Locks</h5>
          </div>
          <p className="text-[11px] text-zinc-500 leading-relaxed mb-3">
            Strict SQL foreign key triggers isolate business integrity.
          </p>
          <div className="flex flex-col gap-1.5 font-mono text-[9px] text-zinc-400">
            <div>• <strong className="text-zinc-650 text-zinc-600">services | products</strong> ─► <strong className="text-emerald-600">companies(id)</strong></div>
            <div>• <strong className="text-zinc-650 text-zinc-600">menu_items</strong> ─► <strong className="text-emerald-600">menus(id) | parent(id)</strong></div>
            <div>• <strong className="text-zinc-650 text-zinc-600">conversations</strong> ─► <strong className="text-emerald-600">leads(id) | menu_items(id)</strong></div>
            <div>• <strong className="text-zinc-650 text-zinc-600">messages | activities</strong> ─► <strong className="text-emerald-600">conversations | leads</strong></div>
          </div>
        </div>
      </div>

      {/* Main Metadata Inspector - 9 columns */}
      <div className="lg:col-span-9 flex flex-col gap-6" id="db-meta-panel">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-start justify-between border-b border-zinc-100 pb-4 mb-4 gap-3">
            <div>
              <h3 className="text-base font-bold text-zinc-900 tracking-tight flex items-center gap-2 flex-wrap">
                <code className="font-mono bg-zinc-100 px-2.5 py-0.5 rounded text-emerald-600 font-bold text-sm">CREATE TABLE {currentTable.name}</code>
              </h3>
              <p className="text-xs text-zinc-500 leading-normal mt-1 italic">
                {currentTable.description}
              </p>
            </div>
            
            <button
              onClick={() => handleCopyDDL(currentTable.ddl, currentTable.name)}
              className="px-3.5 py-1.5 border border-zinc-200 hover:border-zinc-300 text-zinc-700 bg-white hover:bg-zinc-50 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
            >
              {copiedData === currentTable.name ? (
                <>
                  <Check size={13} className="text-emerald-605 text-emerald-600" />
                  <span className="text-emerald-600">DDL Copied!</span>
                </>
              ) : (
                <>
                  <Code size={13} className="text-zinc-500" />
                  <span>Copy SQL DDL</span>
                </>
              )}
            </button>
          </div>

          {/* Column attributes list */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-sans text-xs">
              <thead>
                <tr className="border-b border-zinc-200 text-[10px] font-bold uppercase tracking-wider text-zinc-400 bg-zinc-50/50">
                  <th className="py-2.5 px-3">Column Name</th>
                  <th className="py-2.5 px-3">Schema Class</th>
                  <th className="py-2.5 px-3 text-center">Constraints</th>
                  <th className="py-2.5 px-3">Role & Field Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-xs text-zinc-700">
                {currentTable.columns.map((col) => (
                  <tr key={col.name} className="hover:bg-zinc-50/40 transition-colors">
                    <td className="py-3 px-3 font-mono font-bold text-zinc-900">{col.name}</td>
                    <td className="py-3 px-3 font-mono text-zinc-500">{col.type}</td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {col.isPk && (
                          <span className="bg-red-50 text-red-650 text-red-600 border border-red-100 rounded px-1.5 py-0.5 text-[9px] font-bold flex items-center gap-0.5" title="Primary Key constraint">
                            <Key size={10} className="shrink-0" />
                            <span>PK</span>
                          </span>
                        )}
                        {col.isFk && (
                          <span className="bg-emerald-50 text-emerald-655 text-emerald-600 border border-emerald-100 rounded px-1.5 py-0.5 text-[9px] font-bold" title={`Foreign Key: references ${col.references}`}>
                            FK ─► {col.references}
                          </span>
                        )}
                        {!col.nullable && !col.isPk && (
                          <span className="bg-zinc-100 border border-zinc-200 text-zinc-500 rounded px-1.5 py-0.5 text-[8px] font-bold uppercase" title="Required">
                            not null
                          </span>
                        )}
                        {col.nullable && (
                          <span className="text-zinc-300 font-mono text-[9px]" title="Nullable field">null</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-zinc-600 leading-normal leading-relaxed">{col.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Indexes & Sample Seeding - Bottom Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Indexing Map */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800 border-b border-zinc-100 pb-2 mb-3 flex items-center gap-1.5 select-none">
              <Eye size={13} className="text-emerald-500" />
              <span>Indexes & Core Query Locks</span>
            </h4>
            <div className="flex flex-col gap-3.5">
              {currentTable.indexes.map((idx) => (
                <div key={idx.name} className="p-3 border border-zinc-150 bg-zinc-50/60 rounded-xl">
                  <div className="flex items-center justify-between mb-1 select-none">
                    <span className="font-mono text-xs font-bold text-zinc-900">{idx.name}</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-zinc-200 bg-white text-zinc-500 rounded-md">{idx.type}</span>
                  </div>
                  <div className="text-[10px] text-zinc-500 font-bold font-mono mb-1.5 select-none">Target Columns: {idx.columns}</div>
                  <p className="text-xs text-zinc-600 leading-relaxed italic">{idx.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* DDL Quick view */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-2 mb-3 select-none">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800 flex items-center gap-1.5">
                <Code size={13} className="text-emerald-500" />
                <span>Certified DDL Script</span>
              </h4>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed mb-3 select-none">
              Relational database engine compatible creation SQL syntax. Ready for migration executions.
            </p>
            <div className="rounded-xl border border-zinc-200 bg-zinc-900 p-3.5 flex-1 overflow-auto max-h-[220px]">
              <pre className="font-mono text-[10px] text-zinc-200 selection:bg-emerald-500 selection:text-white leading-relaxed whitespace-pre">
                <code>{currentTable.ddl}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
