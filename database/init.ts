import fs from 'fs';
import path from 'path';
import { query, pool, testConnection } from './connection';

export async function initializeDatabase() {
  console.log('[DB] Starting database initialization and migration checks...');
  
  const connected = await testConnection();
  if (!connected && process.env.ENABLE_FALLBACK !== 'true') {
    throw new Error('MySQL Connection Failed');
  }

  try {
    // 1. Read and execute schema definition
    const schemaPath = path.join(process.cwd(), 'database', 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      throw new Error(`Schema file not found at: ${schemaPath}`);
    }
    
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    // Split and execute statements sequentially for safe multi-statement execution
    const statements = schemaSql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    for (const stmt of statements) {
      // Skip empty or purely comment lines
      if (stmt.startsWith('--') && stmt.split('\n').every(line => line.trim().startsWith('--') || line.trim() === '')) {
        continue;
      }
      await query(stmt);
    }
    console.log('[DB] Database schema tables verified/created successfully.');

    // Migration columns check for existing installations
    if (connected) {
      try {
        const columnsCheck = await query("SHOW COLUMNS FROM conversations LIKE 'session_open'");
        if (columnsCheck.rows.length === 0) {
          console.log('[DB] Missing columns detected. Running migrations on conversations table...');
          await query("ALTER TABLE conversations ADD COLUMN session_open BOOLEAN DEFAULT FALSE");
          await query("ALTER TABLE conversations ADD COLUMN session_expiry TIMESTAMP NULL");
          await query("ALTER TABLE conversations ADD COLUMN template_sent BOOLEAN DEFAULT FALSE");
          await query("ALTER TABLE conversations ADD COLUMN template_id VARCHAR(100) NULL");
          await query("ALTER TABLE conversations ADD COLUMN delivery_request_id VARCHAR(100) NULL");
          console.log('[DB] Migrations executed successfully.');
        }
      } catch (err) {
        console.warn('[DB WARNING] Error running conversations migrations:', err);
      }
    }

    // 2. Check if we need to migrate/seed from database.json
    const companyCheck = await query('SELECT COUNT(*) AS count FROM companies');
    const companyCount = parseInt(companyCheck.rows[0].count || companyCheck.rows[0]['COUNT(*)'] || 0, 10);

    if (companyCount === 0) {
      console.log('[DB] Database is empty. Initiating automatic migration...');
      
      const dbJsonPath = path.join(process.cwd(), 'database.json');
      let data: any = null;
      if (fs.existsSync(dbJsonPath)) {
        try {
          const rawData = fs.readFileSync(dbJsonPath, 'utf8');
          data = JSON.parse(rawData);
          console.log('[DB] Loaded migration data from database.json.');
        } catch (err) {
          console.error('[DB ERROR] Error parsing database.json:', err);
        }
      }

      if (!data) {
        console.warn('[DB WARNING] database.json file missing or invalid. Seeding with fallback platform-level records...');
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
              attachment_name: "residential_plannings_v3.pdf"
            },
            {
              id: "srv-2",
              name: "High-Traffic Retail Placement",
              description: "Siting parameters and commercial demographic modeling for retail kiosks and anchor franchises. Designed to capture critical footfall indices.",
              image_keyword: "commercial_retail",
              attachment_name: "retail_franchise_packet.zip"
            },
            {
              id: "srv-3",
              name: "Luxury Farmhouse Plots",
              description: "Vast exclusive acreage with modular water harvesters, backup solar grids, and fully demarcated physical border concrete fencing.",
              image_keyword: "luxury_villas",
              attachment_name: "luxury_villa_brochure.pdf"
            }
          ],
          products: [
            {
              id: "prod-1",
              name: "Corner Plot, Block A (600 sq.yd.)",
              price: 85000,
              currency: "INR",
              is_available: true,
              description: "East-facing double-sided access with a 12m wide sector feeder road. Immediate construction clearance."
            },
            {
              id: "prod-2",
              name: "Premium Avenue Plot, Block C (455 sq.yd.)",
              price: 64000,
              currency: "INR",
              is_available: true,
              description: "Direct frontage facing Central Park Eco-Reserve. High appreciation potential."
            },
            {
              id: "prod-3",
              name: "Commercial Space No. 12 (1,200 sq.ft.)",
              price: 155000,
              currency: "INR",
              is_available: false,
              description: "High-yield commercial bay perfect for automated bank kiosks, pharmacies, or organic cafés."
            },
            {
              id: "prod-4",
              name: "Suburban Plot, Block E (300 sq.yd.)",
              price: 39000,
              currency: "INR",
              is_available: true,
              description: "Ideal introductory plot for customized multi-generational building templates."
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
              answer: "Yes, every township holds double-guaranteed green clearances. RERA registration documents are fully certified and can be inspected in person."
            },
            {
              id: "faq-2",
              category: "Payment Schedules",
              question: "What are the installment schedules for plots?",
              answer: "We support a customized 10% booking fee, followed by 40% on layout demarcation, and the remaining 50% at registry execution."
            },
            {
              id: "faq-3",
              category: "Site Amenities",
              question: "Are electricity grids and piping systems fully connected?",
              answer: "Yes, our townships boast automated rainwater collectors, high-tension lines, internal underground electricity lines, and fiber optic feeds."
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
              last_interaction: "2026-06-22T02:10:00Z",
              notes: "Completed digital menu survey and submitted a request for a physical Site Visit on Friday. Highly interested in premium corner plots in Sector-3.",
              created_at: "2026-06-21T10:00:00Z"
            },
            {
              id: "ld-2",
              name: "Vikram Singh",
              phone: "+919812345670",
              email: "v.singh@gmail.com",
              status: "callback_requested",
              assigned_agent: "Admin",
              last_interaction: "2026-06-22T02:05:00Z",
              notes: "Exceeded dynamic BOT limits after asking detailed questions about legal search reports. Automated webhook created Callback status.",
              created_at: "2026-06-21T11:15:00Z"
            },
            {
              id: "ld-3",
              name: "Richard Green",
              phone: "+919123456789",
              email: "r.green@yahoo.com",
              status: "new",
              assigned_agent: "Admin",
              last_interaction: "2026-06-22T00:30:00Z",
              notes: "Excel imported lead. System initiated dynamic welcome prompt, customer replied once asking about general location coordinates.",
              created_at: "2026-06-22T00:00:00Z"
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
              last_message_at: "2026-06-22T02:10:00Z"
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
              last_message_at: "2026-06-22T02:05:00Z"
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
              last_message_at: "2026-06-22T00:30:00Z"
            }
          ],
          messages: [
            {
              id: "msg-1",
              conversation_id: "con-1",
              sender_type: "system_bot",
              sender_name: "Apex Auto-Service",
              content: "Welcome to Apex Horizons Landholdings!\n\n1. About Apex Landholdings\n2. Explore Premium Services portfolio\n3. View Current Inventory & Pricing\n4. Browse Common FAQs\n5. Schedule Immediate Site Visit (Escalation)\n6. Request Voice Callback (Escalation)\n7. Talk to Live Representative (Escalation)\n\nPlease respond with the option number you wish to explore.",
              timestamp: "2026-06-21T10:00:00Z"
            },
            {
              id: "msg-2",
              conversation_id: "con-1",
              sender_type: "customer",
              sender_name: "Jane Miller",
              content: "5",
              timestamp: "2026-06-21T10:02:00Z"
            },
            {
              id: "msg-3",
              conversation_id: "con-1",
              sender_type: "system_bot",
              sender_name: "Apex Auto-Service",
              content: "Connecting with our Site Coordinator scheduling terminal...\n\nPlease enter your desired Site Visit Date & Time (e.g., Friday 3:00 PM) to confirm.",
              timestamp: "2026-06-21T10:02:30Z"
            },
            {
              id: "msg-4",
              conversation_id: "con-1",
              sender_type: "customer",
              sender_name: "Jane Miller",
              content: "Friday 3:00 PM",
              timestamp: "2026-06-21T10:03:00Z"
            },
            {
              id: "msg-5",
              conversation_id: "con-1",
              sender_type: "system_bot",
              sender_name: "Apex Auto-Service",
              content: "Your Site Visit schedule has been successfully filed in our PostgreSQL CRM.\n\nStatus transition active: Visit Requested 🟢\nAssigning lead manager. A representative is joining the thread to wrap documentation.",
              timestamp: "2026-06-21T10:03:15Z"
            },
            {
              id: "msg-6",
              conversation_id: "con-1",
              sender_type: "agent",
              sender_name: "Admin",
              content: "Hello Jane, I'm an Admin. I've received your request for Sector-3 site visit this Friday at 3:00 PM. I am setting it up with our on-site team, and I will SMS you the digital pass. Do you need a cab pickup?",
              timestamp: "2026-06-22T02:10:00Z"
            }
          ],
          activities: [
            {
              id: "act-1",
              lead_id: "ld-1",
              activity_type: "import",
              description: "Imported from excel_upload parsing stream.",
              timestamp: "2026-06-21T10:00:00Z"
            },
            {
              id: "act-2",
              lead_id: "ld-1",
              activity_type: "menu_click",
              description: "Triggered dynamic menu: option '5' - Schedule Immediate Site Visit.",
              timestamp: "2026-06-21T10:02:00Z"
            },
            {
              id: "act-3",
              lead_id: "ld-1",
              activity_type: "escalation",
              description: "Escalated thread to manual agent queue after requesting Friday 3:00 PM slot.",
              timestamp: "2026-06-21T10:03:15Z"
            },
            {
              id: "act-4",
              lead_id: "ld-1",
              activity_type: "manual_message",
              description: "Admin replied manually to finalize site tour arrangements.",
              timestamp: "2026-06-22T02:10:00Z"
            }
          ]
        };
           // A. Migrate Company
      if (data.company) {
        const c = data.company;
        await query(
          `INSERT IGNORE INTO companies (id, name, description, email, phone, address, website)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [c.id, c.name, c.description, c.email, c.phone, c.address, c.website]
        );
        console.log('[DB] Migrated Company configuration.');
      }

      // B. Migrate Services
      if (Array.isArray(data.services)) {
        for (const s of data.services) {
          await query(
            `INSERT IGNORE INTO services (id, name, description, image_keyword, attachment_name, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [s.id, s.name, s.description, s.image_keyword, s.attachment_name, s.created_at || new Date()]
          );
        }
        console.log(`[DB] Migrated ${data.services.length} services.`);
      }

      // C. Migrate Products
      if (Array.isArray(data.products)) {
        for (const p of data.products) {
          await query(
            `INSERT IGNORE INTO products (id, name, price, currency, is_available, stock_quantity, description, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [p.id, p.name, p.price, p.currency || 'INR', p.is_available ?? true, p.stockQuantity ?? 10, p.description, p.created_at || new Date()]
          );
        }
        console.log(`[DB] Migrated ${data.products.length} products.`);
      }

      // D. Migrate Menu Options
      if (Array.isArray(data.menuOptions)) {
        for (const m of data.menuOptions) {
          await query(
            `INSERT IGNORE INTO menu_options (id, key_trigger, label, action_type, response_content, parent_option_id, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [m.id, m.key_trigger, m.label, m.action_type || m.action_type, m.response_content, m.parent_option_id, m.sort_order || 0]
          );
        }
        console.log(`[DB] Migrated ${data.menuOptions.length} menu options.`);
      }

      // E. Migrate FAQs
      if (Array.isArray(data.faqs)) {
        for (const f of data.faqs) {
          await query(
            `INSERT IGNORE INTO faqs (id, category, question, answer, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [f.id, f.category, f.question, f.answer, f.created_at || new Date()]
          );
        }
        console.log(`[DB] Migrated ${data.faqs.length} FAQs.`);
      }

      // F. Migrate Leads
      if (Array.isArray(data.leads)) {
        for (const l of data.leads) {
          await query(
            `INSERT IGNORE INTO leads (id, name, phone, email, status, assigned_agent, last_interaction, notes, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [l.id, l.name, l.phone, l.email, l.status || 'new', l.assigned_agent, l.last_interaction || new Date(), l.notes, l.created_at || new Date()]
          );
        }
        console.log(`[DB] Migrated ${data.leads.length} leads.`);
      }

      // G. Migrate Conversations
      if (Array.isArray(data.conversations)) {
        for (const c of data.conversations) {
          await query(
            `INSERT IGNORE INTO conversations (id, lead_id, lead_name, lead_phone, current_menu_node_id, is_escalated, provider, unread_count, last_message_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [c.id, c.lead_id, c.lead_name, c.lead_phone, c.current_menu_node_id, c.is_escalated ?? false, c.provider || 'msg91', c.unread_count || 0, c.last_message_at || new Date()]
          );
        }
        console.log(`[DB] Migrated ${data.conversations.length} conversations.`);
      }

      // H. Migrate Messages
      if (Array.isArray(data.messages)) {
        for (const m of data.messages) {
          await query(
            `INSERT IGNORE INTO messages (id, conversation_id, sender_type, sender_name, content, timestamp, metadata_payload)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [m.id, m.conversation_id, m.sender_type, m.sender_name, m.content, m.timestamp || new Date(), JSON.stringify(m.metadata_payload || {})]
          );
        }
        console.log(`[DB] Migrated ${data.messages.length} messages.`);
      }

      // I. Migrate Activities
      if (Array.isArray(data.activities)) {
        for (const a of data.activities) {
          await query(
            `INSERT IGNORE INTO activities (id, lead_id, activity_type, description, timestamp)
             VALUES (?, ?, ?, ?, ?)`,
            [a.id, a.lead_id, a.activity_type || a.type, a.description, a.timestamp || new Date()]
          );
        }
        console.log(`[DB] Migrated ${data.activities.length} activities.`);
      }   }

      console.log('[DB] Automatic data seeding completed successfully.');
    } else {
      console.log('[DB] Schema and pre-existing records found. Database seeding/migration bypassed.');
    }
  } catch (err: any) {
    console.error('[DB ERROR] Failure during database initialization:', err);
    throw err;
  }
}
