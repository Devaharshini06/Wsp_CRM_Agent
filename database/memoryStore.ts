import * as fs from 'fs';
import * as path from 'path';

// Memory DB Store fallback when PostgreSQL is unreachable
export interface CompanySettings {
  id: string;
  name: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  updated_at?: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  image_keyword: string;
  attachment_name: string;
  created_at: string;
}

export interface ProductItem {
  id: string;
  name: string;
  price: number;
  currency: string;
  is_available: boolean;
  description: string;
  created_at: string;
}

export interface MenuOption {
  id: string;
  key_trigger: string;
  label: string;
  action_type: string;
  response_content: string;
  parent_option_id: string | null;
  sort_order: number;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  created_at: string;
}

export interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

export interface LeadItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  assigned_agent: string | null;
  last_interaction: string;
  notes: string;
  created_at: string;
}

export interface ConversationItem {
  id: string;
  lead_id: string;
  lead_name: string;
  lead_phone: string;
  current_menu_node_id: string | null;
  is_escalated: boolean;
  provider: string;
  unread_count: number;
  last_message_at: string;
  conversation_state?: string;
  current_product_id?: string | null;
  current_quantity?: number | null;
  session_open?: boolean;
  session_expiry?: string | null;
  template_sent?: boolean;
  template_id?: string | null;
  delivery_request_id?: string | null;
}

export interface MessageItem {
  id: string;
  conversation_id: string;
  sender_type: string;
  sender_name: string;
  content: string;
  timestamp: string;
  metadata_payload: any;
}

export interface ActivityItem {
  id: string;
  lead_id: string;
  activity_type: string;
  description: string;
  timestamp: string;
}

export interface CustomerOrderItem {
  id: string;
  lead_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  status: string;
  created_at: string;
}

export const memoryStore = {
  companies: [] as CompanySettings[],
  services: [] as ServiceItem[],
  products: [] as ProductItem[],
  menu_options: [] as MenuOption[],
  faqs: [] as FaqItem[],
  users: [] as UserItem[],
  leads: [] as LeadItem[],
  conversations: [] as ConversationItem[],
  messages: [] as MessageItem[],
  activities: [] as ActivityItem[],
  customer_orders: [] as CustomerOrderItem[],
  customer_requests: [] as any[],
  webhook_audit_logs: [] as any[],
};

// Seed initial data
export function seedMemoryStore() {
  const dbJsonPath = path.join(process.cwd(), 'database.json');
  let data: any = null;
  if (fs.existsSync(dbJsonPath)) {
    try {
      const rawData = fs.readFileSync(dbJsonPath, 'utf8');
      data = JSON.parse(rawData);
    } catch (e) {
      console.error('[Memory DB] Failed to parse database.json', e);
    }
  }

  if (!data) {
    // Platform-level fallback records
    data = {
      company: {
        id: "comp-1",
        name: "Apex Horizons Landholdings",
        description: "Pre-certified premium township and commercial land developers. Committed to structural integrity, ecological greenbelts, and zero-liability clear land titles.",
        email: "connect@apexhorizons.com",
        phone: "+91 91100 88800",
        address: "Tower C-502, Tech City Core, Gurgaon, Haryana, 122018",
        website: "https://apexhorizons.com"
      },
      services: [
        {
          id: "srv-1",
          name: "Suburban Plots Appraisals",
          description: "Personalized premium plot valuations and sizing alignments within Metro high-growth sectors. Includes virtual visual mapping and drainage readiness checks.",
          image_keyword: "residential_land",
          attachment_name: "residential_plannings_v3.pdf",
          created_at: new Date().toISOString()
        },
        {
          id: "srv-2",
          name: "High-Traffic Retail Placement",
          description: "Siting parameters and commercial demographic modeling for retail kiosks and anchor franchises. Designed to capture critical footfall indices.",
          image_keyword: "commercial_retail",
          attachment_name: "retail_franchise_packet.zip",
          created_at: new Date().toISOString()
        },
        {
          id: "srv-3",
          name: "Luxury Farmhouse Plots",
          description: "Vast exclusive acreage with modular water harvesters, backup solar grids, and fully demarcated physical border concrete fencing.",
          image_keyword: "luxury_villas",
          attachment_name: "luxury_villa_brochure.pdf",
          created_at: new Date().toISOString()
        }
      ],
      products: [
        {
          id: "prod-1",
          name: "Corner Plot, Block A (600 sq.yd.)",
          price: 85000,
          currency: "USD",
          is_available: true,
          description: "East-facing double-sided access with a 12m wide sector feeder road. Immediate construction clearance.",
          created_at: new Date().toISOString()
        },
        {
          id: "prod-2",
          name: "Premium Avenue Plot, Block C (455 sq.yd.)",
          price: 64000,
          currency: "USD",
          is_available: true,
          description: "Direct frontage facing Central Park Eco-Reserve. High appreciation potential.",
          created_at: new Date().toISOString()
        },
        {
          id: "prod-3",
          name: "Commercial Space No. 12 (1,200 sq.ft.)",
          price: 155000,
          currency: "USD",
          is_available: false,
          description: "High-yield commercial bay perfect for automated bank kiosks, pharmacies, or organic cafés.",
          created_at: new Date().toISOString()
        },
        {
          id: "prod-4",
          name: "Suburban Plot, Block E (300 sq.yd.)",
          price: 39000,
          currency: "USD",
          is_available: true,
          description: "Ideal introductory plot for customized multi-generational building templates.",
          created_at: new Date().toISOString()
        }
      ],
      menuOptions: [
        {
          id: "menu-1",
          key_trigger: "1",
          label: "About Apex Landholdings",
          action_type: "text_response",
          response_content: "Apex Horizons Landholdings is Gurgaon's leading developer of green townships. We hold 200+ acres of fully-zoned residential land and hold key credit ratings from state banks. Contact: connect@apexhorizons.com",
          parent_option_id: null,
          sort_order: 1
        },
        {
          id: "menu-2",
          key_trigger: "2",
          label: "Explore Premium Services portfolio",
          action_type: "list_services",
          response_content: "Retrieving dynamic Services registry from our database...",
          parent_option_id: null,
          sort_order: 2
        },
        {
          id: "menu-3",
          key_trigger: "3",
          label: "View Current Inventory & Pricing",
          action_type: "list_products",
          response_content: "Fetching real-time product inventory database availability logs...",
          parent_option_id: null,
          sort_order: 3
        },
        {
          id: "menu-4",
          key_trigger: "4",
          label: "Browse Common FAQs",
          action_type: "list_faqs",
          response_content: "Opening company FAQ catalog. Please enter dynamic sub-menu options:",
          parent_option_id: null,
          sort_order: 4
        },
        {
          id: "menu-5",
          key_trigger: "5",
          label: "Schedule Immediate Site Visit (Escalation)",
          action_type: "escalate_visit",
          response_content: "Connecting with our Site Coordinator scheduling terminal...",
          parent_option_id: null,
          sort_order: 5
        },
        {
          id: "menu-6",
          key_trigger: "6",
          label: "Request Voice Callback (Escalation)",
          action_type: "escalate_callback",
          response_content: "Your details will immediately queue to our automated callback dialer...",
          parent_option_id: null,
          sort_order: 6
        },
        {
          id: "menu-7",
          key_trigger: "7",
          label: "Talk to Live Representative (Escalation)",
          action_type: "escalate_agent",
          response_content: "Halting automation sequence and locking thread to live agent desk...",
          parent_option_id: null,
          sort_order: 7
        }
      ],
      faqs: [
        {
          id: "faq-1",
          category: "Deeds & Zoning",
          question: "Do you have RERA approvals and clear search titles?",
          answer: "Yes, every township holds double-guaranteed green clearances. RERA registration documents are fully certified and can be inspected in person.",
          created_at: new Date().toISOString()
        },
        {
          id: "faq-2",
          category: "Payment Schedules",
          question: "What are the installment schedules for plots?",
          answer: "We support a customized 10% booking fee, followed by 40% on layout demarcation, and the remaining 50% at registry execution.",
          created_at: new Date().toISOString()
        },
        {
          id: "faq-3",
          category: "Site Amenities",
          question: "Are electricity grids and piping systems fully connected?",
          answer: "Yes, our townships boast automated rainwater collectors, high-tension lines, internal underground electricity lines, and fiber optic feeds.",
          created_at: new Date().toISOString()
        }
      ],
      leads: [
        {
          id: "ld-1",
          name: "Jane Miller",
          phone: "+919876543210",
          email: "jane.miller@gmail.com",
          status: "visit_requested",
          assigned_agent: "Admin",
          last_interaction: new Date().toISOString(),
          notes: "Completed digital menu survey and submitted a request for a physical Site Visit on Friday. Highly interested in premium corner plots in Sector-3.",
          created_at: new Date().toISOString()
        },
        {
          id: "ld-2",
          name: "Vikram Singh",
          phone: "+919812345670",
          email: "v.singh@gmail.com",
          status: "callback_requested",
          assigned_agent: "Admin",
          last_interaction: new Date().toISOString(),
          notes: "Exceeded dynamic BOT limits after asking detailed questions about legal search reports. Automated webhook created Callback status.",
          created_at: new Date().toISOString()
        },
        {
          id: "ld-3",
          name: "Richard Green",
          phone: "+919123456789",
          email: "r.green@yahoo.com",
          status: "new",
          assigned_agent: "Admin",
          last_interaction: new Date().toISOString(),
          notes: "Excel imported lead. System initiated dynamic welcome prompt, customer replied once asking about general location coordinates.",
          created_at: new Date().toISOString()
        }
      ],
      conversations: [
        {
          id: "con-1",
          lead_id: "ld-1",
          lead_name: "Jane Miller",
          lead_phone: "+919876543210",
          current_menu_node_id: null,
          is_escalated: true,
          provider: "msg91",
          unread_count: 0,
          last_message_at: new Date().toISOString()
        },
        {
          id: "con-2",
          lead_id: "ld-2",
          lead_name: "Vikram Singh",
          lead_phone: "+919812345670",
          current_menu_node_id: null,
          is_escalated: true,
          provider: "telegram",
          unread_count: 1,
          last_message_at: new Date().toISOString()
        },
        {
          id: "con-3",
          lead_id: "ld-3",
          lead_name: "Richard Green",
          lead_phone: "+919123456789",
          current_menu_node_id: null,
          is_escalated: false,
          provider: "sms",
          unread_count: 0,
          last_message_at: new Date().toISOString()
        }
      ],
      messages: [
        {
          id: "msg-1",
          conversation_id: "con-1",
          sender_type: "system_bot",
          sender_name: "Apex Auto-Service",
          content: "Welcome to Apex Horizons Landholdings!\n\n1. About Apex Landholdings\n2. Explore Premium Services portfolio\n3. View Current Inventory & Pricing\n4. Browse Common FAQs\n5. Schedule Immediate Site Visit (Escalation)\n6. Request Voice Callback (Escalation)\n7. Talk to Live Representative (Escalation)\n\nPlease respond with the option number you wish to explore.",
          timestamp: new Date().toISOString(),
          metadata_payload: {}
        },
        {
          id: "msg-2",
          conversation_id: "con-1",
          sender_type: "customer",
          sender_name: "Jane Miller",
          content: "5",
          timestamp: new Date().toISOString(),
          metadata_payload: {}
        },
        {
          id: "msg-3",
          conversation_id: "con-1",
          sender_type: "system_bot",
          sender_name: "Apex Auto-Service",
          content: "Connecting with our Site Coordinator scheduling terminal...\n\nPlease enter your desired Site Visit Date & Time (e.g., Friday 3:00 PM) to confirm.",
          timestamp: new Date().toISOString(),
          metadata_payload: {}
        },
        {
          id: "msg-4",
          conversation_id: "con-1",
          sender_type: "customer",
          sender_name: "Jane Miller",
          content: "Friday 3:00 PM",
          timestamp: new Date().toISOString(),
          metadata_payload: {}
        },
        {
          id: "msg-5",
          conversation_id: "con-1",
          sender_type: "system_bot",
          sender_name: "Apex Auto-Service",
          content: "Your Site Visit schedule has been successfully filed in our PostgreSQL CRM.\n\nStatus transition active: Visit Requested \uD83D\uDFE2\nAssigning lead manager. A representative is joining the thread to wrap documentation.",
          timestamp: new Date().toISOString(),
          metadata_payload: {}
        },
        {
          id: "msg-6",
          conversation_id: "con-1",
          sender_type: "agent",
          sender_name: "Admin",
          content: "Hello Jane, I'm an Admin. I've received your request for Sector-3 site visit this Friday at 3:00 PM. I am setting it up with our on-site team, and I will SMS you the digital pass. Do you need a cab pickup?",
          timestamp: new Date().toISOString(),
          metadata_payload: {}
        }
      ],
      activities: [
        {
          id: "act-1",
          lead_id: "ld-1",
          activity_type: "import",
          description: "Imported from excel_upload parsing stream.",
          timestamp: new Date().toISOString()
        },
        {
          id: "act-2",
          lead_id: "ld-1",
          activity_type: "menu_click",
          description: "Triggered dynamic menu: option '5' - Schedule Immediate Site Visit.",
          timestamp: new Date().toISOString()
        },
        {
          id: "act-3",
          lead_id: "ld-1",
          activity_type: "escalation",
          description: "Escalated thread to manual agent queue after requesting Friday 3:00 PM slot.",
          timestamp: new Date().toISOString()
        },
        {
          id: "act-4",
          lead_id: "ld-1",
          activity_type: "manual_message",
          description: "Admin replied manually to finalize site tour arrangements.",
          timestamp: new Date().toISOString()
        }
      ]
    };
  }

  if (data.company) {
    memoryStore.companies = [data.company];
  }
  if (Array.isArray(data.services)) {
    memoryStore.services = [...data.services];
  }
  if (Array.isArray(data.products)) {
    memoryStore.products = [...data.products];
  }
  if (Array.isArray(data.menuOptions)) {
    memoryStore.menu_options = [...data.menuOptions];
  }
  if (Array.isArray(data.faqs)) {
    memoryStore.faqs = [...data.faqs];
  }
  if (Array.isArray(data.leads)) {
    memoryStore.leads = [...data.leads];
  }
  if (Array.isArray(data.conversations)) {
    memoryStore.conversations = [...data.conversations];
  }
  if (Array.isArray(data.messages)) {
    memoryStore.messages = [...data.messages];
  }
  if (Array.isArray(data.activities)) {
    memoryStore.activities = [...data.activities];
  }
  if (Array.isArray(data.customerOrders)) {
    memoryStore.customer_orders = [...data.customerOrders];
  } else {
    memoryStore.customer_orders = [];
  }
}

// Helper to convert parameters to string/values
function getParam(params: any[], indexPlaceholder: string): any {
  // e.g. "$1" -> index 0
  const match = indexPlaceholder.match(/\$(\d+)/);
  if (match) {
    const idx = parseInt(match[1], 10) - 1;
    return params[idx];
  }
  return undefined;
}

// In-Memory SQL Runner
export async function queryMemory(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
  const norm = text.replace(/\s+/g, ' ').trim();
  const lower = norm.toLowerCase();

  // Create table or indexes (no-op)
  if (lower.startsWith('create table') || lower.startsWith('create index')) {
    return { rows: [], rowCount: 0 };
  }

  // --- COMPANIES ---
  if (lower.includes('companies')) {
    if (lower.includes('count(*)')) {
      return { rows: [{ count: String(memoryStore.companies.length) }], rowCount: 1 };
    }
    if (lower.includes('insert')) {
      const id = params[0];
      const name = params[1];
      const desc = params[2];
      const email = params[3];
      const phone = params[4];
      const address = params[5];
      const website = params[6];
      const existing = memoryStore.companies.find(c => c.id === id);
      if (!existing) {
        memoryStore.companies.push({ id, name, description: desc, email, phone, address, website, updated_at: new Date().toISOString() });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('update companies')) {
      // Form: UPDATE companies SET field1 = $1, ... WHERE id = $7
      // Let's locate the ID parameter
      const id = params[params.length - 1];
      const existing = memoryStore.companies.find(c => c.id === id);
      if (existing) {
        // Find fields in the set clause
        const setPart = norm.substring(norm.indexOf('SET') + 3, norm.indexOf('WHERE')).trim();
        const assignments = setPart.split(',').map(s => s.trim());
        assignments.forEach((assign, assignIdx) => {
          const parts = assign.split('=').map(p => p.trim());
          if (parts.length === 2) {
            const field = parts[0];
            const valPlaceholder = parts[1];
            if (valPlaceholder.startsWith('$')) {
              const val = getParam(params, valPlaceholder);
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            } else if (valPlaceholder === '?') {
              const val = params[assignIdx];
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            }
          }
        });
        existing.updated_at = new Date().toISOString();
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('limit 1')) {
      return { rows: memoryStore.companies.slice(0, 1), rowCount: Math.min(1, memoryStore.companies.length) };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.companies.find(c => c.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    return { rows: memoryStore.companies, rowCount: memoryStore.companies.length };
  }

  // --- SERVICES ---
  if (lower.includes('services')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const name = params[1];
      const description = params[2];
      const image_keyword = params[3];
      const attachment_name = params[4];
      const created_at = params[5] || new Date().toISOString();
      const existing = memoryStore.services.find(s => s.id === id);
      if (!existing) {
        memoryStore.services.push({ id, name, description, image_keyword, attachment_name, created_at });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('delete from')) {
      const id = params[0];
      const idx = memoryStore.services.findIndex(s => s.id === id);
      if (idx !== -1) {
        memoryStore.services.splice(idx, 1);
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.services.find(s => s.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    const sorted = [...memoryStore.services].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- PRODUCTS ---
  if (lower.includes('from products') || lower.includes('into products') || lower.includes('delete from products') || lower.includes('update products')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const name = params[1];
      const price = parseFloat(params[2]);
      const currency = params[3] || 'USD';
      const is_available = params[4] ?? true;
      let stock_quantity = 10;
      let description = '';
      let created_at = new Date().toISOString();

      if (params.length === 8) {
        stock_quantity = parseInt(params[5], 10) ?? 10;
        description = params[6] || '';
        created_at = params[7] || new Date().toISOString();
      } else {
        description = params[5] || '';
        created_at = params[6] || new Date().toISOString();
      }

      const existing = memoryStore.products.find(p => p.id === id);
      if (!existing) {
        memoryStore.products.push({
          id,
          name,
          price,
          currency,
          is_available: is_available === true || is_available === 'true' || is_available === 1 || is_available === '1',
          stock_quantity,
          description,
          created_at
        } as any);
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('update products')) {
      const id = params[params.length - 1];
      const existing = memoryStore.products.find(p => p.id === id);
      if (existing) {
        const setPart = norm.substring(norm.indexOf('SET') + 3, norm.indexOf('WHERE')).trim();
        const assignments = setPart.split(',').map(s => s.trim());
        assignments.forEach((assign, assignIdx) => {
          const parts = assign.split('=').map(p => p.trim());
          if (parts.length === 2) {
            const field = parts[0];
            const valPlaceholder = parts[1];
            let val: any = undefined;
            if (valPlaceholder.startsWith('$')) {
              val = getParam(params, valPlaceholder);
            } else if (valPlaceholder === '?') {
              val = params[assignIdx];
            }
            if (val !== undefined) {
              if (field === 'price') {
                (existing as any).price = parseFloat(val) || 0;
              } else if (field === 'stock_quantity') {
                (existing as any).stock_quantity = parseInt(val, 10) ?? 10;
              } else if (field === 'is_available') {
                (existing as any).is_available = val === true || val === 'true' || val === 1 || val === '1';
              } else {
                (existing as any)[field] = val;
              }
            }
          }
        });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('delete from')) {
      const id = params[0];
      const idx = memoryStore.products.findIndex(p => p.id === id);
      if (idx !== -1) {
        memoryStore.products.splice(idx, 1);
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.products.find(p => p.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    const sorted = [...memoryStore.products].sort((a, b) => a.name.localeCompare(b.name));
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- MENU_OPTIONS ---
  if (lower.includes('menu_options')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const key_trigger = params[1];
      const label = params[2];
      const action_type = params[3] || 'text_response';
      const response_content = params[4] || '';
      const parent_option_id = params[5] || null;
      const sort_order = parseInt(params[6], 10) || 0;
      const existing = memoryStore.menu_options.find(m => m.id === id);
      if (!existing) {
        memoryStore.menu_options.push({ id, key_trigger, label, action_type, response_content, parent_option_id, sort_order });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('delete from')) {
      const id = params[0];
      const idx = memoryStore.menu_options.findIndex(m => m.id === id);
      if (idx !== -1) {
        memoryStore.menu_options.splice(idx, 1);
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.menu_options.find(m => m.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    const sorted = [...memoryStore.menu_options].sort((a, b) => a.sort_order - b.sort_order);
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- FAQS ---
  if (lower.includes('faqs')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const category = params[1];
      const question = params[2];
      const answer = params[3];
      const created_at = params[4] || new Date().toISOString();
      const existing = memoryStore.faqs.find(f => f.id === id);
      if (!existing) {
        memoryStore.faqs.push({ id, category, question, answer, created_at });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('delete from')) {
      const id = params[0];
      const idx = memoryStore.faqs.findIndex(f => f.id === id);
      if (idx !== -1) {
        memoryStore.faqs.splice(idx, 1);
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.faqs.find(f => f.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    const sorted = [...memoryStore.faqs].sort((a, b) => a.category.localeCompare(b.category));
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- USERS ---
  if (lower.includes('users')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const name = params[1];
      const email = params[2];
      const role = params[3] || 'agent';
      const created_at = params[4] || new Date().toISOString();
      const existing = memoryStore.users.find(u => u.id === id);
      if (!existing) {
        memoryStore.users.push({ id, name, email, role, created_at });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.users.find(u => u.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    return { rows: memoryStore.users, rowCount: memoryStore.users.length };
  }

  // --- LEADS ---
  if (lower.includes('from leads') || lower.includes('into leads') || lower.includes('update leads')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const name = params[1];
      const phone = params[2];
      const email = params[3];
      const status = params[4] || 'new';
      const assigned_agent = params[5] || null;
      const last_interaction = params[6] || new Date().toISOString();
      const notes = params[7] || '';
      const created_at = params[8] || new Date().toISOString();

      let existing = memoryStore.leads.find(l => l.id === id);
      if (!existing) {
        // Also check conflict resolution
        existing = { id, name, phone, email, status, assigned_agent, last_interaction, notes, created_at };
        memoryStore.leads.push(existing);
      } else {
        // If ON CONFLICT exists, we can optionally update it.
        if (norm.includes('ON CONFLICT') && norm.includes('UPDATE')) {
          existing.name = name;
          existing.phone = phone;
          existing.email = email;
          existing.status = status;
          existing.assigned_agent = assigned_agent;
          existing.last_interaction = last_interaction;
          existing.notes = notes;
        }
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('update leads')) {
      const id = params[params.length - 1];
      const existing = memoryStore.leads.find(l => l.id === id);
      if (existing) {
        const setPart = norm.substring(norm.indexOf('SET') + 3, norm.indexOf('WHERE')).trim();
        const assignments = setPart.split(',').map(s => s.trim());
        assignments.forEach((assign, assignIdx) => {
          const parts = assign.split('=').map(p => p.trim());
          if (parts.length === 2) {
            const field = parts[0];
            const valPlaceholder = parts[1];
            if (valPlaceholder.startsWith('$')) {
              const val = getParam(params, valPlaceholder);
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            } else if (valPlaceholder === '?') {
              const val = params[assignIdx];
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            }
          }
        });
        existing.last_interaction = new Date().toISOString();
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.leads.find(l => l.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    const sorted = [...memoryStore.leads].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- CONVERSATIONS ---
  if (lower.includes('from conversations') || lower.includes('into conversations') || lower.includes('update conversations') || lower.includes('join conversations') || lower === 'select * from conversations') {
    if (lower.includes('insert')) {
      const id = params[0];
      const lead_id = params[1];
      const lead_name = params[2] || '';
      const lead_phone = params[3] || '';
      const current_menu_node_id = params[4] || null;
      const is_escalated = params[5] ?? false;
      const provider = params[6] || 'msg91';
      const unread_count = params[7] || 0;
      const last_message_at = params[8] || new Date().toISOString();
      const existing = memoryStore.conversations.find(c => c.id === id);
      if (!existing) {
        memoryStore.conversations.push({ id, lead_id, lead_name, lead_phone, current_menu_node_id, is_escalated, provider, unread_count, last_message_at });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('update conversations')) {
      const id = params[params.length - 1];
      const existing = memoryStore.conversations.find(c => c.id === id);
      if (existing) {
        const setPart = norm.substring(norm.indexOf('SET') + 3, norm.indexOf('WHERE')).trim();
        const assignments = setPart.split(',').map(s => s.trim());
        assignments.forEach((assign, assignIdx) => {
          const parts = assign.split('=').map(p => p.trim());
          if (parts.length === 2) {
            const field = parts[0];
            const valPlaceholder = parts[1];
            if (valPlaceholder.startsWith('$')) {
              const val = getParam(params, valPlaceholder);
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            } else if (valPlaceholder === '?') {
              const val = params[assignIdx];
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            }
          }
        });
        existing.last_message_at = new Date().toISOString();
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.conversations.find(c => c.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    if (lower.includes('where lead_id =')) {
      const lead_id = params[0];
      const rows = memoryStore.conversations.filter(c => c.lead_id === lead_id);
      return { rows, rowCount: rows.length };
    }
    const sorted = [...memoryStore.conversations].sort((a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime());
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- MESSAGES ---
  if (lower.includes('from messages') || lower.includes('into messages') || lower.includes('update messages') || lower.includes('join messages') || lower.startsWith('select * from messages')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const conversation_id = params[1];
      const sender_type = params[2];
      const sender_name = params[3];
      const content = params[4];
      const timestamp = params[5] || new Date().toISOString();
      const metadata_payload = typeof params[6] === 'string' ? JSON.parse(params[6]) : (params[6] || {});
      const existing = memoryStore.messages.find(m => m.id === id);
      if (!existing) {
        memoryStore.messages.push({ id, conversation_id, sender_type, sender_name, content, timestamp, metadata_payload });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where conversation_id =')) {
      const conversation_id = params[0];
      const rows = memoryStore.messages.filter(m => m.conversation_id === conversation_id)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
      return { rows, rowCount: rows.length };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.messages.find(m => m.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    return { rows: memoryStore.messages, rowCount: memoryStore.messages.length };
  }

  // --- ACTIVITIES ---
  if (lower.includes('activities')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const lead_id = params[1];
      const activity_type = params[2];
      const description = params[3];
      const timestamp = params[4] || new Date().toISOString();
      const existing = memoryStore.activities.find(a => a.id === id);
      if (!existing) {
        memoryStore.activities.push({ id, lead_id, activity_type, description, timestamp });
      }
      return { rows: [], rowCount: 1 };
    }
    if (lower.includes('where id =')) {
      const id = params[0];
      const row = memoryStore.activities.find(a => a.id === id);
      return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
    }
    const limitPlaceholder = norm.match(/LIMIT\s+(\$\d+)/i);
    let limitVal = memoryStore.activities.length;
    if (limitPlaceholder) {
      const val = getParam(params, limitPlaceholder[1]);
      if (val !== undefined) limitVal = parseInt(val, 10);
    }
    const sorted = [...memoryStore.activities].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, limitVal);
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- CUSTOMER ORDERS ---
  if (lower.includes('customer_orders')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const lead_id = params[1];
      const product_id = params[2];
      const product_name = params[3];
      const quantity = parseInt(params[4], 10);
      const unit_price = parseFloat(params[5]);
      const total_price = parseFloat(params[6]);
      const status = params[7] || 'pending';
      const created_at = params[8] || new Date().toISOString();
      
      const existing = memoryStore.customer_orders.find(o => o.id === id);
      if (!existing) {
        memoryStore.customer_orders.push({
          id,
          lead_id,
          product_id,
          product_name,
          quantity,
          unit_price,
          total_price,
          status,
          created_at: created_at instanceof Date ? created_at.toISOString() : String(created_at)
        });
      }
      return { rows: [], rowCount: 1 };
    }
    
    if (lower.includes('update customer_orders')) {
      const id = params[params.length - 1];
      const existing = memoryStore.customer_orders.find(o => o.id === id);
      if (existing) {
        const setPart = norm.substring(norm.indexOf('SET') + 3, norm.indexOf('WHERE')).trim();
        const assignments = setPart.split(',').map(s => s.trim());
        assignments.forEach((assign, assignIdx) => {
          const parts = assign.split('=').map(p => p.trim());
          if (parts.length === 2) {
            const field = parts[0];
            const valPlaceholder = parts[1];
            if (valPlaceholder.startsWith('$')) {
              const val = getParam(params, valPlaceholder);
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            } else if (valPlaceholder === '?') {
              const val = params[assignIdx];
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            }
          }
        });
      }
      return { rows: [], rowCount: 1 };
    }

    // Joint selects (getAll and getById)
    const rows = memoryStore.customer_orders.map(co => {
      const l = memoryStore.leads.find(ld => ld.id === co.lead_id);
      const p = memoryStore.products.find(prod => prod.id === co.product_id);
      return {
        ...co,
        lead_name: l ? l.name : 'Unknown',
        lead_phone: l ? l.phone : 'Unknown',
        db_product_name: p ? p.name : 'Unknown Product'
      };
    });

    if (lower.includes('where co.id =')) {
      const id = params[0];
      const filtered = rows.filter(r => r.id === id);
      return { rows: filtered, rowCount: filtered.length };
    }

    const sorted = [...rows].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- CUSTOMER REQUESTS ---
  if (lower.includes('customer_requests')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const lead_id = params[1];
      const request_type = params[2];
      const status = params[3] || 'pending';
      const created_at = params[4] || new Date().toISOString();

      const existing = memoryStore.customer_requests.find(r => r.id === id);
      if (!existing) {
        memoryStore.customer_requests.push({
          id,
          lead_id,
          request_type,
          status,
          created_at: created_at instanceof Date ? created_at.toISOString() : String(created_at)
        });
      }
      return { rows: [], rowCount: 1 };
    }

    if (lower.includes('update customer_requests')) {
      const id = params[params.length - 1];
      const existing = memoryStore.customer_requests.find(r => r.id === id);
      if (existing) {
        const setPart = norm.substring(norm.indexOf('SET') + 3, norm.indexOf('WHERE')).trim();
        const assignments = setPart.split(',').map(s => s.trim());
        assignments.forEach((assign, assignIdx) => {
          const parts = assign.split('=').map(p => p.trim());
          if (parts.length === 2) {
            const field = parts[0];
            const valPlaceholder = parts[1];
            if (valPlaceholder.startsWith('$')) {
              const val = getParam(params, valPlaceholder);
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            } else if (valPlaceholder === '?') {
              const val = params[assignIdx];
              if (val !== undefined) {
                (existing as any)[field] = val;
              }
            }
          }
        });
      }
      return { rows: [], rowCount: 1 };
    }

    const rows = memoryStore.customer_requests.map(cr => {
      const l = memoryStore.leads.find(ld => ld.id === cr.lead_id);
      return {
        ...cr,
        lead_name: l ? l.name : 'Unknown',
        lead_phone: l ? l.phone : 'Unknown'
      };
    });

    if (lower.includes('where cr.id =') || lower.includes('where id =')) {
      const id = params[0];
      const filtered = rows.filter(r => r.id === id);
      return { rows: filtered, rowCount: filtered.length };
    }

    const sorted = [...rows].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return { rows: sorted, rowCount: sorted.length };
  }

  // --- WEBHOOK AUDIT LOGS ---
  if (lower.includes('webhook_audit_logs')) {
    if (lower.includes('insert')) {
      const id = params[0];
      const recipient_id = params[1];
      const message_type = params[2];
      const payload = typeof params[3] === 'string' ? JSON.parse(params[3]) : (params[3] || {});
      const crm_update_result = params[4] || '';
      const timestamp = params[5] || new Date().toISOString();

      const existing = memoryStore.webhook_audit_logs.find(r => r.id === id);
      if (!existing) {
        memoryStore.webhook_audit_logs.push({
          id,
          recipient_id,
          message_type,
          payload,
          crm_update_result,
          timestamp: timestamp instanceof Date ? timestamp.toISOString() : String(timestamp)
        });
      }
      return { rows: [], rowCount: 1 };
    }

    if (lower.includes('where id =')) {
      const id = params[0];
      const filtered = memoryStore.webhook_audit_logs.filter(r => r.id === id);
      return { rows: filtered, rowCount: filtered.length };
    }

    const sorted = [...memoryStore.webhook_audit_logs].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return { rows: sorted, rowCount: sorted.length };
  }

  return { rows: [], rowCount: 0 };
}
