import dotenv from 'dotenv';
dotenv.config({ override: true });

import express from 'express';
import path from 'path';
import fs from 'fs';

export function logTrace(message: string) {
  console.log(message);
  try {
    fs.appendFileSync(path.join(process.cwd(), 'import-trace.log'), message + '\n');
  } catch (e) {
    console.error('Failed to write to import-trace.log:', e);
  }
}
import { createServer as createViteServer } from 'vite';
import { initializeDatabase } from './database/init';
import { getDbStatus, query } from './database/connection';
import {
  CompanySettingsRepository,
  ServicesRepository,
  ProductsRepository,
  MenuOptionsRepository,
  FaqsRepository,
  LeadsRepository,
  ConversationsRepository,
  MessagesRepository,
  ActivitiesRepository,
  CustomerOrdersRepository,
  CustomerRequestsRepository,
  WebhookAuditLogsRepository
} from './database/repositories';
import debugRouter, { apiLoggerMiddleware } from './server/debug/debugRouter';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(apiLoggerMiddleware);

app.get('/api/config', (req, res) => {
  res.json({
    enableDebugTools: process.env.ENABLE_DEBUG_TOOLS !== 'false',
    nodeEnv: process.env.NODE_ENV || 'production'
  });
});

// --- DATABASE TYPES & DEFINITIONS ---
interface CompanySettings {
  id: string;
  name: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  updated_at?: string;
}

interface ServiceItem {
  id: string;
  name: string;
  description: string;
  image_keyword: string;
  attachment_name: string;
  created_at?: string;
}

interface ProductItem {
  id: string;
  name: string;
  price: number;
  currency: string;
  is_available: boolean;
  description: string;
  created_at?: string;
}

interface MenuOption {
  id: string;
  key_trigger: string;
  label: string;
  action_type: string;
  response_content: string;
  parent_option_id: string | null;
  sort_order: number;
}

interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  created_at?: string;
}

interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  assigned_agent?: string;
  last_interaction: string;
  notes: string;
  created_at: string;
}

interface Conversation {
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

interface Message {
  id: string;
  conversation_id: string;
  sender_type: 'customer' | 'system_bot' | 'agent';
  sender_name: string;
  content: string;
  timestamp: string;
  metadata_payload?: any;
}

interface Activity {
  id: string;
  lead_id: string;
  activity_type: string;
  description: string;
  timestamp: string;
}

// --- MSG91 CHANNEL PROVIDER LAYER ---
export interface IChannelProvider {
  sendMessage(phone: string, text: string, triggerSource?: string): Promise<any>;
  sendTemplate(phone: string, templateId: string, variables: string[], triggerSource?: string): Promise<any>;
}

export class Msg91Provider implements IChannelProvider {
  private authKey: string;
  private senderId: string;

  constructor() {
    this.authKey = process.env.MSG91_AUTH_KEY || '';
    this.senderId = process.env.MSG91_SENDER_ID || '';
  }

  private printDevBeforeLog(triggerSource: string, url: string, method: string, recipient: string, templateId?: string, payload?: any) {
    if (process.env.NODE_ENV === 'development') {
      const maskedAuthKey = this.authKey 
        ? `${this.authKey.substring(0, Math.min(6, this.authKey.length))}********************` 
        : 'MISSING';
      console.log(`
======================================================================
[MSG91 OUTBOUND INITIATION]
----------------------------------------------------------------------
- Timestamp:         ${new Date().toISOString()}
- Trigger Source:    ${triggerSource}
- Endpoint URL:      ${url}
- HTTP Method:       ${method}
- Integrated Number: ${this.senderId}
- Recipient Number:  ${recipient}
${templateId ? `- Template Name:     ${templateId}\n` : ''}- Masked AuthKey:    ${maskedAuthKey}
- Complete JSON Payload:
${JSON.stringify(payload, null, 2)}
======================================================================
`);
    }
  }

  private printDevAfterLog(status: number | string, responseBody: any, durationMs: number, exception?: any) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`
======================================================================
[MSG91 OUTBOUND RESPONSE]
----------------------------------------------------------------------
- Timestamp:         ${new Date().toISOString()}
- HTTP Status:       ${status}
- Execution Time:    ${durationMs} ms
${exception ? `- Exception:         ${exception.message || exception}\n` : ''}- Complete Response Body:
${JSON.stringify(responseBody, null, 2)}
======================================================================
`);
    }
  }

  private async fetchWithRetry(url: string, options: any, maxRetries = 3, initialDelay = 1000): Promise<any> {
    let delay = initialDelay;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 8000); // 8 second timeout
      try {
        if (url.includes('whatsapp-outbound-message')) {
          logTrace(`[TRACE] 4. Immediately before fetch(), printing:`);
          logTrace(`  - URL: ${url}`);
          logTrace(`  - HTTP Method: ${options.method || 'GET'}`);
          logTrace(`  - Complete JSON body: ${options.body}`);
          const headers = options.headers || {};
          const authkey = headers['authkey'] || headers['Authkey'] || headers['authKey'] || 'N/A';
          logTrace(`  - authkey (first 6 chars): ${authkey !== 'N/A' ? authkey.substring(0, 6) : 'N/A'}`);
          let parsedBody = {};
          try {
            parsedBody = options.body ? JSON.parse(options.body) : {};
          } catch (e) {}
          logTrace(`  - integrated_number: ${(parsedBody as any).integrated_number || 'N/A'}`);
          logTrace(`  - recipient_number: ${(parsedBody as any).recipient_number || 'N/A'}`);
          
          logTrace(`[TRACE] 6. Confirming whether the execution reached fetch(): YES`);
        }

        const response = await fetch(url, {
          ...options,
          signal: controller.signal
        });
        
        clearTimeout(id);

        // Read response ONLY ONCE
        const responseText = await response.text();
              
        // Print raw response
        console.log(responseText);
              
        if (url.includes('whatsapp-outbound-message')) {
            logTrace(`[TRACE] 5. Immediately after fetch(), printing:`);
            logTrace(`  - HTTP status: ${response.status}`);
            logTrace(`  - Complete response body: ${responseText}`);
        }
        
        let responseJson: any = {};
        
        try {
            responseJson = responseText
                ? JSON.parse(responseText)
                : {};
        } catch {
            responseJson = responseText;
        }
        
        if (!response.ok) {
            throw {
                status: response.status,
                message: responseText
            };
        }
        
        return {
            status: response.status,
            body: responseJson
        };

      } catch (error: any) {
        clearTimeout(id);
        console.warn(`[MSG91 RETRY] Attempt ${attempt} failed with error: ${error.message || error}`);
        
        // Fail fast on permanent non-retryable HTTP status codes
        if (error.status === 400 || error.status === 401 || error.status === 403 || error.status === 404 || attempt === maxRetries) {
          throw error; // Propagate the error immediately
        }
        
        // Wait for exponential backoff delay
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2; // exponential backoff
      }
    }
  }

  async sendMessage(phone: string, text: string, triggerSource = 'Manual Operator Send'): Promise<any> {
    const cleanPhone = phone.replace(/\D/g, '');
    const url = 'https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/';
    
    const payload = {
      integrated_number: this.senderId,
      recipient_number: cleanPhone,
      content_type: 'text',
      text: text
    };

    const startTime = Date.now();
    this.printDevBeforeLog(triggerSource, url, 'POST', cleanPhone, undefined, payload);

    if (!this.authKey || !this.senderId) {
      throw new Error(`[MSG91 ERROR] MSG91_AUTH_KEY or MSG91_SENDER_ID is missing. Outbound dispatch aborted.`);
    }

    try {
      console.log(
          JSON.stringify(payload, null, 2)
      );
      const result = await this.fetchWithRetry(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'authkey': this.authKey
        },
        body: JSON.stringify(payload)
      });
      const duration = Date.now() - startTime;
      this.printDevAfterLog(result.status, result.body, duration);
      return result.body;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      const status = error.status || 'FETCH_ERROR';
      this.printDevAfterLog(status, { error: error.message || String(error) }, duration, error);
      throw error;
    }
  }

  async sendTemplate(phone: string, templateId: string, variables: string[], triggerSource = 'Campaign/Welcome'): Promise<any> {
    const cleanPhone = phone.replace(/\D/g, '');
    const url = 'https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/';

    const parameters = [
        {
            type: 'text',
            parameter_name: 'name',
            text: variables[0]
        }
    ];

    const payload = {
      integrated_number: this.senderId,
      recipient_number: cleanPhone,
      content_type: 'template',
      payload: {
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'template',
        template: {
          name: templateId,
          language: {
            code: 'en'
          },
          components: [
            {
              type: 'body',
              parameters: parameters
            }
          ]
        }
      }
    };

    const startTime = Date.now();
    this.printDevBeforeLog(triggerSource, url, 'POST', cleanPhone, templateId, payload);

    if (!this.authKey || !this.senderId) {
      logTrace(`[TRACE] 6. Confirming whether the execution reached fetch(): NO, fetch() was not reached.`);
      logTrace(`[TRACE] 7. Return statement or exception that prevented it: Error("[MSG91 ERROR] MSG91_AUTH_KEY or MSG91_SENDER_ID is missing. Outbound dispatch aborted.")`);
      throw new Error(`[MSG91 ERROR] MSG91_AUTH_KEY or MSG91_SENDER_ID is missing. Outbound dispatch aborted.`);
    }

    try {
      console.log(
          JSON.stringify(payload, null, 2)
      );
      const result = await this.fetchWithRetry(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'authkey': this.authKey
        },
        body: JSON.stringify(payload)
      });
      const duration = Date.now() - startTime;
      this.printDevAfterLog(result.status, result.body, duration);
      return result.body;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      const status = error.status || 'FETCH_ERROR';
      this.printDevAfterLog(status, { error: error.message || String(error) }, duration, error);
      throw error;
    }
  }
}

// Instance initialization
export const msg91Provider = new Msg91Provider();

// Helper generators
const makeId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

function assertActiveWhatsAppSession(conv: any) {
  const now = new Date();
  
  if (!conv.session_open) {
    throw new Error(`[WHATSAPP POLICY VIOLATION] Session is closed. Customer (${conv.lead_phone}) has never initiated a session or responded to a template.`);
  }
  
  if (!conv.session_expiry) {
    throw new Error(`[WHATSAPP POLICY VIOLATION] Session expiry timestamp is missing. Customer (${conv.lead_phone}) session is invalid.`);
  }
  
  const expiry = new Date(conv.session_expiry);
  if (now.getTime() > expiry.getTime()) {
    // Auto-close in background
    ConversationsRepository.update(conv.id, { session_open: false, conversation_state: 'IDLE' })
      .catch(err => console.error('[DB EXCEPTION] Failed auto-closing expired session:', err));
    
    throw new Error(`[WHATSAPP POLICY VIOLATION] 24-hour session has expired (Expired at: ${conv.session_expiry}, Current time: ${now.toISOString()}). Free-form messages are forbidden outside active sessions.`);
  }
}

// --- APP ROUTERS ---

// Standard Health & Indicators
app.get('/api/health', (req, res) => {
  res.json({
    status: "online",
    timestamp: new Date().toISOString(),
    database: "MySQL pool connected",
    transport_adapter: "IChannelProvider (Express core active)"
  });
});

app.get('/api/db-status', async (req, res) => {
  try {
    const status = await getDbStatus();
    res.json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- COMPANY METADATA ---
app.get('/api/config/company', async (req, res) => {
  try {
    const company = await CompanySettingsRepository.get();
    res.json(company);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/config/company', async (req, res) => {
  try {
    const company = await CompanySettingsRepository.get();
    if (!company) {
      return res.status(404).json({ error: "Company settings not found." });
    }
    const updated = await CompanySettingsRepository.update(company.id, req.body);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- SERVICES REGISTRY ---
app.get('/api/config/services', async (req, res) => {
  try {
    const services = await ServicesRepository.getAll();
    res.json(services);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/config/services', async (req, res) => {
  try {
    const payload = req.body;
    if (payload.id) {
      const existing = await ServicesRepository.getById(payload.id);
      if (existing) {
        return res.status(200).json(existing);
      }
    }
    const newService = {
      id: payload.id || makeId('srv'),
      name: payload.name,
      description: payload.description || '',
      image_keyword: payload.image_keyword || 'custom_service',
      attachment_name: payload.attachment_name || 'brochure.pdf',
      created_at: new Date().toISOString()
    };
    const saved = await ServicesRepository.create(newService);
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/config/services/:id', async (req, res) => {
  try {
    const existing = await ServicesRepository.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ detail: "Service registry entry not found." });
    }
    await ServicesRepository.delete(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- PRODUCTS INVENTORY ---
app.get('/api/config/products', async (req, res) => {
  try {
    const products = await ProductsRepository.getAll();
    res.json(products);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/config/products', async (req, res) => {
  try {
    const payload = req.body;
    if (payload.id) {
      const existing = await ProductsRepository.getById(payload.id);
      if (existing) {
        return res.status(200).json(existing);
      }
    }
    const newProduct = {
      id: payload.id || makeId('prod'),
      name: payload.name,
      price: parseFloat(payload.price) || 0,
      currency: payload.currency || 'INR',
      is_available: payload.is_available ?? true,
      stock_quantity: payload.stock_quantity !== undefined ? parseInt(payload.stock_quantity, 10) : 10,
      description: payload.description || '',
      created_at: new Date().toISOString()
    };
    const saved = await ProductsRepository.create(newProduct);
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/config/products/:id', async (req, res) => {
  try {
    const existing = await ProductsRepository.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ detail: "Product inventory item not found." });
    }
    const payload = req.body;
    if (payload.price !== undefined) {
      payload.price = parseFloat(payload.price);
    }
    if (payload.stock_quantity !== undefined) {
      payload.stock_quantity = parseInt(payload.stock_quantity, 10);
    }
    const updated = await ProductsRepository.update(req.params.id, payload);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/config/products/:id', async (req, res) => {
  try {
    const existing = await ProductsRepository.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ detail: "Product inventory item not found." });
    }
    await ProductsRepository.delete(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- FAQS DATASET ---
app.get('/api/config/faqs', async (req, res) => {
  try {
    const faqs = await FaqsRepository.getAll();
    res.json(faqs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/config/faqs', async (req, res) => {
  try {
    const payload = req.body;
    if (payload.id) {
      const existing = await FaqsRepository.getById(payload.id);
      if (existing) {
        return res.status(200).json(existing);
      }
    }
    const newFaq = {
      id: payload.id || makeId('faq'),
      category: payload.category,
      question: payload.question,
      answer: payload.answer,
      created_at: new Date().toISOString()
    };
    const saved = await FaqsRepository.create(newFaq);
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/config/faqs/:id', async (req, res) => {
  try {
    const existing = await FaqsRepository.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ detail: "FAQ item entry not found." });
    }
    await FaqsRepository.delete(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- INTERACTIVE MENU NODES ---
app.get('/api/config/menu-options', async (req, res) => {
  try {
    const menu = await MenuOptionsRepository.getAll();
    res.json(menu);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/config/menu-options', async (req, res) => {
  try {
    const payload = req.body;
    if (payload.id) {
      const existing = await MenuOptionsRepository.getById(payload.id);
      if (existing) {
        return res.status(200).json(existing);
      }
    }
    const newMenu = {
      id: payload.id || makeId('opt'),
      key_trigger: payload.key_trigger,
      label: payload.label,
      action_type: payload.action_type || 'text_response',
      response_content: payload.response_content || '',
      parent_option_id: payload.parent_option_id || null,
      sort_order: parseInt(payload.sort_order) || 0
    };
    const saved = await MenuOptionsRepository.create(newMenu);
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/config/menu-options/:id', async (req, res) => {
  try {
    const existing = await MenuOptionsRepository.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ detail: "Interactive menu option node not found." });
    }
    const payload = req.body;
    if (payload.sort_order !== undefined) {
      payload.sort_order = parseInt(payload.sort_order);
    }
    const updated = await MenuOptionsRepository.update(req.params.id, payload);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/config/menu-options/:id', async (req, res) => {
  try {
    const existing = await MenuOptionsRepository.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ detail: "Interactive menu option node not found." });
    }
    await MenuOptionsRepository.delete(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- LEADS & CRM ENGINES ---
app.get('/api/leads', async (req, res) => {
  try {
    const leads = await LeadsRepository.getAll();
    res.json(leads);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/leads', async (req, res) => {
  try {
    const payload = req.body;
    const existing = await LeadsRepository.getByPhone(payload.phone);
    if (existing) {
      return res.status(400).json({ detail: "A customer profile with this phone number already exists." });
    }

    const lead_id = payload.id || makeId('ld');
    const now = new Date().toISOString();
    
    const newLead = {
      id: lead_id,
      name: payload.name,
      phone: payload.phone,
      email: payload.email || '',
      status: payload.status || 'new',
      assigned_agent: payload.assigned_agent,
      last_interaction: now,
      notes: payload.notes || '',
      created_at: now
    };
    
    const savedLead = await LeadsRepository.create(newLead);

    // Initialize Conversation thread
    const conv_id = makeId('con');
    const newConv = {
      id: conv_id,
      lead_id: lead_id,
      lead_name: payload.name,
      lead_phone: payload.phone,
      current_menu_node_id: null,
      is_escalated: false,
      provider: 'msg91',
      unread_count: 0,
      last_message_at: now
    };
    await ConversationsRepository.create(newConv);

    // Initialize Activity register
    const newAct = {
      id: makeId('act'),
      lead_id: lead_id,
      activity_type: "import",
      description: "Lead registration profiles synced to central MySQL database repository.",
      timestamp: now
    };
    await ActivitiesRepository.create(newAct);

    res.status(201).json(savedLead);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/leads/:lead_id', async (req, res) => {
  try {
    const lead = await LeadsRepository.getById(req.params.lead_id);
    if (!lead) {
      return res.status(404).json({ detail: "Lead registry profile not found." });
    }

    const payload = req.body;
    const oldStatus = lead.status;
    const newStatus = payload.status;
    const statusChanged = newStatus !== undefined && newStatus !== oldStatus;

    const updated = await LeadsRepository.update(req.params.lead_id, payload);

    if (statusChanged) {
      const actLog = {
        id: makeId('act'),
        lead_id: req.params.lead_id,
        activity_type: "status_change",
        description: `Status workflow transitioned from '${oldStatus}' to '${newStatus}'.`,
        timestamp: new Date().toISOString()
      };
      await ActivitiesRepository.create(actLog);
    }

    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Bulk Import Excel Leads
app.post('/api/leads/import', async (req, res) => {
  logTrace(`[TRACE] 1. The exact moment POST /api/leads/import is entered at: ${new Date().toISOString()}`);
  try {
    const { rows } = req.body;
    console.log("\n========== BACKEND RECEIVED ==========");
    console.log("Rows received:", rows.length);
    console.table(rows);
    console.log("======================================\n");
    if (!rows || !Array.isArray(rows)) {
      return res.status(400).json({ detail: "Spreadsheet records missing." });
    }

    let imported_count = 0;
    let duplicate_count = 0;
    const now = new Date().toISOString();

    for (const row of rows) {
      console.log("\nProcessing Lead");
      console.log("----------------");
      console.log("Name :", row.name);
      console.log("Phone:", row.phone);
      console.log("Checking duplicate:", row.phone);
      const exists = await LeadsRepository.getByPhone(row.phone);
      console.log(
          "Duplicate?",
          exists ? "YES - skipping" : "NO - continuing"
      );
      if (exists) {
        duplicate_count++;
        continue;
      }

      const lead_id = makeId('ld-excel');
      const newLead = {
        id: lead_id,
        name: row.name,
        phone: row.phone,
        email: row.email || '',
        status: 'new',
        last_interaction: now,
        notes: "Uploaded via Bulk XLSX Customer Spreadsheet Ledger.",
        created_at: now
      };
      await LeadsRepository.create(newLead);

      const conv_id = makeId('con-excel');
      const newConv = {
        id: conv_id,
        lead_id: lead_id,
        lead_name: row.name,
        lead_phone: row.phone,
        current_menu_node_id: null,
        is_escalated: false,
        provider: 'msg91',
        unread_count: 0,
        last_message_at: now,
        conversation_state: 'AWAITING_CUSTOMER_REPLY',
        current_product_id: null,
        current_quantity: null,
        session_open: false,
        session_expiry: null,
        template_sent: true,
        template_id: 'crm_test',
        delivery_request_id: null
      };
      await ConversationsRepository.create(newConv);

      let requestId: string | null = null;
      let msg91Response: any = null;

      // Real welcome template notification via MSG91
      try {
        logTrace(`[TRACE] 2. The exact line where sendTemplate() is invoked: server.ts:832`);
        logTrace(`[TRACE] 3. The exact runtime value of:`);
        logTrace(`  - phone: "${row.phone}"`);
        logTrace(`  - templateId: "crm_test"`);
        logTrace(`  - variables: ${JSON.stringify([row.name])}`);
        
        console.log("\nSending Template");
        console.log({
            phone: row.phone,
            template: "crm_test",
            variables: [row.name]
        });
        msg91Response = await msg91Provider.sendTemplate(
          row.phone,
          'crm_test',
          [row.name],
          'CSV Spreadsheet Bulk Import Welcome Template'
        );
        requestId = msg91Response?.data?.message_uuid || msg91Response?.message_uuid || null;
        
        await ConversationsRepository.update(conv_id, {
          delivery_request_id: requestId
        });
      } catch (sendErr) {
        console.error(`[MSG91 CSV IMPORT SEND ERROR] Failed to send bulk welcome template to ${row.phone}:`, sendErr);
      }

      const welcomeMsgContent = `[Template Message] ID: crm_test | Variables: [${row.name}]`;
      const welcomeMsg = {
        id: makeId('msg-excel'),
        conversation_id: conv_id,
        sender_type: "system_bot" as const,
        sender_name: "Welcome Gateway",
        content: welcomeMsgContent,
        timestamp: now,
        metadata_payload: {
          template_id: 'crm_test',
          variables: [row.name],
          msg91Response
        }
      };
      await MessagesRepository.create(welcomeMsg);

      const act = {
        id: makeId('act-excel'),
        lead_id: lead_id,
        activity_type: "import",
        description: "Profile imported via master spreadsheets uploader and Welcome MSG91 dispatch triggered.",
        timestamp: now
      };
      await ActivitiesRepository.create(act);
      imported_count++;
    }

    res.json({
      status: "success",
      processed: rows.length,
      imported: imported_count,
      duplicates_skipped: duplicate_count
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- CONVERSATIONS CONTROLLERS ---
app.get('/api/conversations', async (req, res) => {
  try {
    const conversations = await ConversationsRepository.getAll();
    res.json(conversations);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/conversations/:id', async (req, res) => {
  try {
    const conv = await ConversationsRepository.getById(req.params.id);
    if (!conv) {
      return res.status(404).json({ detail: "Conversation session thread not found." });
    }
    const history = await MessagesRepository.getHistoryByConversationId(req.params.id);
    res.json({
      ...conv,
      messages: history
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/conversations/:id/read', async (req, res) => {
  try {
    const conv = await ConversationsRepository.getById(req.params.id);
    if (!conv) {
      return res.status(404).json({ detail: "Conversation session thread not found." });
    }
    const updated = await ConversationsRepository.update(req.params.id, { unread_count: 0 });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/conversations/:id/escalate', async (req, res) => {
  try {
    const conv = await ConversationsRepository.getById(req.params.id);
    if (!conv) {
      return res.status(404).json({ detail: "Conversation session thread not found." });
    }
    const isEscalatedVal = req.query.is_escalated === 'true';
    const updated = await ConversationsRepository.update(req.params.id, { is_escalated: isEscalatedVal });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- MESSAGING AND AUTOMATED INTERACTIVE REPLY TRANSPORT ---
app.post('/api/messages/send', async (req, res) => {
  try {
    const { conversation_id, content, sender_name } = req.body;
    const conv = await ConversationsRepository.getById(conversation_id);
    if (!conv) {
      return res.status(404).json({ detail: "Conversation session thread not found." });
    }

    // Policy Check: Enforce active WhatsApp session rules
    try {
      assertActiveWhatsAppSession(conv);
    } catch (policyErr: any) {
      console.warn(`[WHATSAPP POLICY BLOCK] ${policyErr.message}`);
      return res.status(403).json({ error: policyErr.message });
    }

    const now = new Date().toISOString();
    const newMsg = {
      id: makeId('msg'),
      conversation_id,
      sender_type: 'agent',
      sender_name: sender_name || 'Operator Desk',
      content,
      timestamp: now
    };

    const savedMsg = await MessagesRepository.create(newMsg);
    await ConversationsRepository.update(conversation_id, { last_message_at: now });

    // Try to send via MSG91 WhatsApp Outbound
    try {
      const lead = await LeadsRepository.getById(conv.lead_id);
      if (lead && lead.phone) {
        msg91Provider.sendMessage(lead.phone, content)
          .then(async (msg91Response) => {
            const msg91MsgId = msg91Response?.message_id || msg91Response?.msg91_message_id;
            if (msg91MsgId) {
              const meta = { msg91_message_id: msg91MsgId, delivery_status: 'sent', msg91Response };
              await query(
                `UPDATE messages SET metadata_payload = ? WHERE id = ?`,
                [JSON.stringify(meta), savedMsg.id]
              );
            }
          })
          .catch(err => {
            console.error(`[MSG91 BACKGROUND DISPATCH ERROR] Failed to send message to ${lead.phone}:`, err);
          });
      }
    } catch (err) {
      console.error('[MSG91 DISPATCH EXCEPTION]', err);
    }

    res.status(201).json(savedMsg);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- DETERMINISTIC BOT WORKFLOW ENGINE STATE MACHINE ---
async function processBotResponse(conversation_id: string, messageText: string): Promise<any> {
  try {
    const conv = await ConversationsRepository.getById(conversation_id);
    if (!conv || conv.is_escalated) return null;

    const inputClean = messageText.trim();
    const inputLower = inputClean.toLowerCase();
    const leadId = conv.lead_id;

    let state = conv.conversation_state || 'IDLE';
    
    // --- CONVERSATION LIFECYCLE FOR CLOSED CONVERSATION ---
    if (state === 'CLOSED') {
      const reactivateKeywords = ['hello', 'hi', 'hey', 'menu', 'inventory'];
      const isReactivate = reactivateKeywords.some(keyword => {
        const kw = keyword.toLowerCase();
        return inputLower === kw || inputLower.includes(kw);
      });
      if (isReactivate) {
        state = 'IDLE';
      } else {
        // stop automated menu prompts - return null so no message is generated
        return null;
      }
    }

    let botReplyText = '';
    let nextState = state;
    let nextProductId = conv.current_product_id || null;
    let nextQuantity = conv.current_quantity || null;
    let isEscalated = false;
    let leadStatusUpdate: string | null = null;
    let activityType = 'menu_click';
    let activityDesc = '';

    const products = await ProductsRepository.getAll();

    // Direct / indirect triggers for View Inventory
    const isViewInventoryTrigger = 
      inputLower === 'view inventory' || 
      inputLower === '📦 view inventory' || 
      ((state === 'IDLE' || state === 'BROWSING_PRODUCTS') && inputClean === '3') || 
      inputLower.includes('inventory') || 
      inputLower.includes('browse products');

    if (isViewInventoryTrigger) {
      state = 'IDLE'; // Reset state machine to browse catalog
    }

    if (state === 'IDLE') {
      if (isViewInventoryTrigger) {
        nextState = 'BROWSING_PRODUCTS';
        botReplyText = `*📦 Real-Estate & Plot Inventory Catalog*:\n\nPlease select a product by typing its name from the choices below:\n\n` +
          products.map(p => `🔹 *${p.name}*\nPrice: ₹${p.price.toLocaleString()} INR`).join('\n\n') +
          `\n\n_To view, simply reply with the exact or partial product name (e.g., "Corner Plot Block A" or "Suburban Plot Block E")._`;
        
        activityDesc = "Customer requested available inventory catalog.";
      } else {
        // Normal static menu trigger matching
        const menuOptions = await MenuOptionsRepository.getAll();
        const matchedMenu = menuOptions.find(mo => mo.key_trigger === inputClean);
        if (matchedMenu) {
          botReplyText = matchedMenu.response_content;
          activityDesc = `Automated menu navigation: '${matchedMenu.label}'`;
          if (matchedMenu.action_type === 'list_services') {
            const services = await ServicesRepository.getAll();
            botReplyText = `*Services Portfolio*:\n\n` + 
              services.map((s, idx) => `*${idx + 1}. ${s.name}*\n${s.description}\n📎 Brochure: ${s.attachment_name}`).join('\n\n') +
              `\n\n_Type any menu option index to go back._`;
          } else if (matchedMenu.action_type === 'list_faqs') {
            const faqs = await FaqsRepository.getAll();
            botReplyText = `*Frequently Asked Questions*:\n\n` + 
              faqs.map((f, idx) => `*Q: ${f.question}*\n*A*: ${f.answer}`).join('\n\n');
          } else if (matchedMenu.action_type === 'escalate_visit') {
            isEscalated = false;
            leadStatusUpdate = 'visit_requested';
            botReplyText = `*SITE VISIT REQUEST ESCALATION 🟣*\n\nYour site visit calendar scheduling has triggered a direct priority ticket inside our operator dashboard.\n\nOur Representative is coordinating with the on-site team. Status Changed: *Visit Requested* 🟢\n\n_Feel free to continue chatting with the assistant and viewing plots/pricing in the menu!_`;
            
            // Log structured site visit request
            const reqId = makeId('req');
            await query(
              `INSERT INTO customer_requests (id, lead_id, request_type, status, created_at)
               VALUES (?, ?, ?, ?, ?)`,
              [reqId, leadId, 'site_visit', 'pending', new Date()]
            );
          } else if (matchedMenu.action_type === 'escalate_callback') {
            isEscalated = false;
            leadStatusUpdate = 'callback_requested';
            botReplyText = `*CALLBACK REQUEST ESCALATION 📞*\n\nWe have automatically queued your number (${conv.lead_phone}) inside our auto-callback CRM list.\n\nOur representatives will call you. Status: *Callback Requested* 🟢\n\n_Feel free to continue chatting with the assistant and viewing plots/pricing in the menu!_`;
            
            // Log structured callback request
            const reqId = makeId('req');
            await query(
              `INSERT INTO customer_requests (id, lead_id, request_type, status, created_at)
               VALUES (?, ?, ?, ?, ?)`,
              [reqId, leadId, 'callback', 'pending', new Date()]
            );
          } else if (matchedMenu.action_type === 'escalate_agent') {
            isEscalated = false;
            leadStatusUpdate = 'assigned';
            botReplyText = `*REPRESENTATIVE QUEUED 🧑‍💻*\n\nA Sales Manager is joining this thread shortly. Status: *Assigned* 🟢\n\n_Feel free to continue chatting with the assistant and viewing plots/pricing in the menu while you wait!_`;
          }
        } else {
          // Fallback main menu directions
          const menuOptionsList = await MenuOptionsRepository.getAll();
          botReplyText = `*Welcome to Apex Assistant*:\n\nPlease select one of the following interactive menu options below:\n\n` +
            menuOptionsList.map(m => `🔘 *${m.label}* (Reply *${m.key_trigger}*)`).join('\n') +
            `\n\n_Or reply directly with index number, or type *View Inventory* to see available listings._`;
        }
      }
    } else if (state === 'BROWSING_PRODUCTS') {
      const cleanInput = inputLower.replace(/[^a-z0-9]/g, '');
      const matchedProduct = products.find(p => {
        const cleanProdName = p.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        return cleanProdName.includes(cleanInput) || cleanInput.includes(cleanProdName);
      });

      if (matchedProduct) {
        nextState = 'VIEWING_PRODUCT';
        nextProductId = matchedProduct.id;
        botReplyText = `*🏢 Product Portfolio Details*:\n\n` +
          `*Name*: ${matchedProduct.name}\n` +
          `*Price*: $${matchedProduct.price.toLocaleString()} ${matchedProduct.currency}\n` +
          `*Description*: ${matchedProduct.description}\n\n` +
          `Please click or reply with your chosen action:\n` +
          `🛒 *Purchase* - Begin purchase workflow\n` +
          `📞 *Request Callback* - Request callback enquiry\n` +
          `🏢 *Schedule Visit* - Arrange site inspection\n` +
          `⬅ *Back* - Return to product catalog`;
        activityDesc = `Viewing product: ${matchedProduct.name}`;
      } else if (inputLower === 'back' || inputLower === '⬅ back') {
        nextState = 'IDLE';
        const menuOptionsList = await MenuOptionsRepository.getAll();
        botReplyText = `*Welcome back*:\n\n` +
          menuOptionsList.map(m => `🔘 *${m.label}* (Reply *${m.key_trigger}*)`).join('\n') +
          `\n\n_Or select an option directly or type *View Inventory* to see listings._`;
        activityDesc = "Returned to primary menu.";
      } else {
        botReplyText = `Sorry, no matches found for "${inputClean}".\n\n` +
          `*Active Real-Estate Plots Available*:\n` +
          products.map(p => `🔹 *${p.name}*`).join('\n') +
          `\n\nType the product name exactly, or type *Back* to return to main menu.`;
      }
    } else if (state === 'VIEWING_PRODUCT') {
      const product = products.find(p => p.id === nextProductId);
      if (!product) {
        nextState = 'IDLE';
        nextProductId = null;
        botReplyText = "Selected product was not found. Returning to main menu. Type 'View Inventory' to start again.";
      } else {
        if (inputLower.includes('purchase') || inputLower.includes('buy') || inputClean === '1') {
          nextState = 'ENTERING_QUANTITY';
          botReplyText = `🛒 *Purchase Enquiry [${product.name}]*:\n\nPlease enter the *quantity* of units you wish to purchase (e.g., 1, 5, 10):`;
          activityDesc = `Initiated sales checkout for ${product.name}`;
        } else if (inputLower.includes('callback') || inputLower.includes('request callback') || inputClean === '2') {
          nextState = 'IDLE';
          nextProductId = null;
          leadStatusUpdate = 'callback_requested';
          activityType = 'escalation';
          activityDesc = `Requested callback for product: ${product.name}`;

          await CustomerOrdersRepository.create({
            id: makeId('ord'),
            lead_id: leadId,
            product_id: product.id,
            quantity: 1,
            unit_price: product.price,
            total_price: product.price,
            status: 'callback_requested'
          });

          // Log structured callback request
          const reqId = makeId('req');
          await query(
            `INSERT INTO customer_requests (id, lead_id, request_type, status, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [reqId, leadId, 'callback', 'pending', new Date()]
          );

          botReplyText = `📞 *Callback Enquiry Saved*:\n\nYour callback request regarding *${product.name}* has been logged inside our system.\n\nA Sales executive will dial your register phone (${conv.lead_phone}) within 10 minutes.\n\nType *View Inventory* to browse again.`;
        } else if (inputLower.includes('visit') || inputLower.includes('schedule') || inputClean === '3') {
          nextState = 'IDLE';
          nextProductId = null;
          leadStatusUpdate = 'visit_requested';
          activityType = 'escalation';
          activityDesc = `Requested site visit for product: ${product.name}`;

          await CustomerOrdersRepository.create({
            id: makeId('ord'),
            lead_id: leadId,
            product_id: product.id,
            quantity: 1,
            unit_price: product.price,
            total_price: product.price,
            status: 'visit_requested'
          });

          // Log structured site visit request
          const reqId = makeId('req');
          await query(
            `INSERT INTO customer_requests (id, lead_id, request_type, status, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [reqId, leadId, 'site_visit', 'pending', new Date()]
          );

          botReplyText = `🏢 *Site Visit Requested*:\n\nWe have queued a visit appraisal booking for *${product.name}*.\n\nOur township site manager will contact you on ${conv.lead_phone} shortly to schedule a date.\n\nType *View Inventory* to browse again.`;
        } else if (inputLower.includes('back') || inputLower === '⬅ back' || inputClean === '4') {
          nextState = 'BROWSING_PRODUCTS';
          nextProductId = null;
          botReplyText = `*📦 Real-Estate & Plot Inventory Catalog*:\n\nPlease select a product by typing its name:\n\n` +
            products.map(p => `🔹 *${p.name}*\nPrice: ₹${p.price.toLocaleString()} INR`).join('\n\n') +
            `\n\n_Or type Back to return to main menu._`;
          activityDesc = "Returned to inventory catalog view.";
        } else {
          botReplyText = `Please click or select an option for *${product.name}*:\n\n` +
            `🛒 *Purchase* - Buy product\n` +
            `📞 *Request Callback* - Receive agent call\n` +
            `🏢 *Schedule Visit* - Physically tour site\n` +
            `⬅ *Back* - Return to list`;
        }
      }
    } else if (state === 'ENTERING_QUANTITY') {
      const qtyParsed = parseInt(inputClean.replace(/[^0-9]/g, ''), 10);
      const product = products.find(p => p.id === nextProductId);

      if (!product) {
        nextState = 'IDLE';
        nextProductId = null;
        botReplyText = "Session product missing. Returning to main menu. Type 'View Inventory' to start again.";
      } else if (isNaN(qtyParsed) || qtyParsed <= 0) {
        botReplyText = `⚠️ *Invalid Quantity input*:\n\nPlease enter a positive integer number representing quantity for *${product.name}*:`;
      } else {
        nextState = 'ORDER_CONFIRMATION';
        nextQuantity = qtyParsed;
        const total = product.price * qtyParsed;
        botReplyText = `📋 *Purchase Order Receipt Confirmation*:\n\n` +
          `🏢 *Product*: ${product.name}\n` +
          `💵 *Unit Price*: ₹${product.price.toLocaleString()} INR\n` +
          `🔢 *Quantity*: ${qtyParsed}\n` +
          `💰 *Total Price*: *₹${total.toLocaleString()} INR*\n\n` +
          `Would you like to confirm this purchase enquiry?\n` +
          `✅ *Confirm* - Finalize order ledger\n` +
          `❌ *Cancel* - Cancel and reset`;
        activityDesc = `Staged sales order of ${qtyParsed} x ${product.name}. Awaiting confirmation.`;
      }
    } else if (state === 'ORDER_CONFIRMATION') {
      const product = products.find(p => p.id === nextProductId);
      if (!product) {
        nextState = 'IDLE';
        nextProductId = null;
        nextQuantity = null;
        botReplyText = "Session product lost. Returning to main menu.";
      } else {
        if (inputLower.includes('confirm') || inputLower.includes('yes') || inputClean === '1') {
          const orderId = makeId('ord');
          const qty = nextQuantity || 1;
          const total = product.price * qty;

          await CustomerOrdersRepository.create({
            id: orderId,
            lead_id: leadId,
            product_id: product.id,
            quantity: qty,
            unit_price: product.price,
            total_price: total,
            status: 'confirmed'
          });

          // Deduct stock quantity and update availability
          const currentStock = product.stock_quantity ?? 10;
          const newStock = Math.max(0, currentStock - qty);
          const isStillAvailable = newStock > 0;
          await ProductsRepository.update(product.id, {
            stock_quantity: newStock,
            is_available: isStillAvailable
          });

          leadStatusUpdate = 'interested';
          activityType = 'status_change';
          activityDesc = `Confirmed Sales Order: ${qty} x ${product.name} (Total: ₹${total.toLocaleString()} INR)`;

          botReplyText = `🎉 *Sales Order Confirmed! Reference: ${orderId}*\n\n` +
            `Thank you for confirming your transaction with *Apex Landholdings*.\n\n` +
            `*Product*: ${product.name}\n` +
            `*Quantity*: ${qty}\n` +
            `*Total Price*: ₹${total.toLocaleString()} INR\n\n` +
            `Our legal contract desk will dial you on ${conv.lead_phone} to execute physical land register documentation shortly!\n\n` +
            `*What would you like to do next?*\n` +
            `1️⃣ *Browse More Products*\n` +
            `2️⃣ *Main Menu*\n` +
            `3️⃣ *Request Callback*\n` +
            `4️⃣ *End Chat*`;

          nextState = 'POST_ORDER';
          nextProductId = null;
          nextQuantity = null;
        } else if (inputLower.includes('cancel') || inputLower.includes('no') || inputClean === '2') {
          botReplyText = `❌ *Order Cancelled*:\n\nYour order checkout has been aborted.\n\nReturning to main menu. Type *View Inventory* to browse again.`;
          nextState = 'IDLE';
          nextProductId = null;
          nextQuantity = null;
          activityDesc = "Cancelled sales check-out.";
        } else {
          const total = product.price * (nextQuantity || 1);
          botReplyText = `Please confirm or cancel your purchase:\n\n` +
            `🏢 *Product*: ${product.name}\n` +
            `🔢 *Quantity*: ${nextQuantity}\n` +
            `💰 *Total Price*: ₹${total.toLocaleString()} INR\n\n` +
            `✅ *Confirm*\n` +
            `❌ *Cancel*`;
        }
      }
    } else if (state === 'POST_ORDER') {
      if (inputLower.includes('browse') || inputLower.includes('more products') || inputClean === '1') {
        nextState = 'BROWSING_PRODUCTS';
        botReplyText = `*📦 Real-Estate & Plot Inventory Catalog*:\n\nPlease select a product by typing its name from the choices below:\n\n` +
          products.map(p => `🔹 *${p.name}*\nPrice: ₹${p.price.toLocaleString()} INR`).join('\n\n') +
          `\n\n_To view, simply reply with the exact or partial product name (e.g., "Corner Plot Block A" or "Suburban Plot Block E")._`;
        activityDesc = "Customer requested available inventory catalog.";
      } else if (inputLower.includes('main menu') || inputLower.includes('menu') || inputClean === '2') {
        nextState = 'IDLE';
        const menuOptionsList = await MenuOptionsRepository.getAll();
        botReplyText = `*Welcome back*:\n\n` +
          menuOptionsList.map(m => `🔘 *${m.label}* (Reply *${m.key_trigger}*)`).join('\n') +
          `\n\n_Or select an option directly or type *View Inventory* to see listings._`;
        activityDesc = "Returned to primary menu.";
      } else if (inputLower.includes('callback') || inputLower.includes('request callback') || inputClean === '3') {
        nextState = 'IDLE';
        leadStatusUpdate = 'callback_requested';
        activityType = 'escalation';
        activityDesc = "Requested callback from post-order menu";

        // Log structured callback request
        const reqId = makeId('req');
        await query(
          `INSERT INTO customer_requests (id, lead_id, request_type, status, created_at)
           VALUES (?, ?, ?, ?, ?)`,
          [reqId, leadId, 'callback', 'pending', new Date()]
        );

        botReplyText = `📞 *Callback Enquiry Saved*:\n\nYour callback request has been logged inside our system.\n\nA Sales executive will dial your register phone (${conv.lead_phone}) within 10 minutes.\n\nType *View Inventory* to browse again.`;
      } else if (inputLower.includes('end chat') || inputLower.includes('end') || inputClean === '4') {
        nextState = 'CLOSED';
        botReplyText = `🛑 *Chat Ended*:\n\nThank you for chatting with us. If you ever want to start again, simply reply with "hello" or "menu". Goodbye!`;
        activityDesc = "Ended chat session.";
      } else {
        botReplyText = `Please select an option below:\n\n` +
          `1️⃣ *Browse More Products*\n` +
          `2️⃣ *Main Menu*\n` +
          `3️⃣ *Request Callback*\n` +
          `4️⃣ *End Chat*`;
      }
    }

    // 1. Create and persist bot message
    const botMsgId = makeId('msg');
    const savedBotMsg = await MessagesRepository.create({
      id: botMsgId,
      conversation_id,
      sender_type: 'system_bot',
      sender_name: 'Apex Engine Bot',
      content: botReplyText,
      timestamp: new Date().toISOString()
    });

    // 2. Persist state tracking columns
    await ConversationsRepository.update(conversation_id, {
      last_message_at: savedBotMsg.timestamp,
      conversation_state: nextState,
      current_product_id: nextProductId,
      current_quantity: nextQuantity,
      is_escalated: isEscalated ? true : conv.is_escalated
    });

    // 3. Update Lead status
    if (leadStatusUpdate || isEscalated) {
      const isEscalationAction = isEscalated || (leadStatusUpdate && ['visit_requested', 'callback_requested', 'assigned'].includes(leadStatusUpdate));
      await LeadsRepository.update(leadId, {
        status: leadStatusUpdate || undefined,
        last_interaction: savedBotMsg.timestamp,
        assigned_agent: isEscalationAction ? 'Admin' : undefined
      });
    }

    // 4. Create activity logs
    if (activityDesc) {
      await ActivitiesRepository.create({
        id: makeId('act'),
        lead_id: leadId,
        activity_type: activityType,
        description: activityDesc,
        timestamp: savedBotMsg.timestamp
      });
    }

    return savedBotMsg;
  } catch (err) {
    console.error('[processBotResponse Error]:', err);
    return null;
  }
}

function isBotGeneratedMessage(content: string): boolean {
  if (!content) return false;
  const c = content.toLowerCase();
  return (
    c.includes('order cancelled') ||
    c.includes('sales order confirmed') ||
    c.includes('callback enquiry saved') ||
    c.includes('site visit requested') ||
    c.includes('real-estate & plot inventory catalog') ||
    c.includes('please click or select an option')
  );
}

app.post('/api/messages/receive', async (req, res) => {
  try {
    const { conversation_id, content, sender_name } = req.body;
    
    // Ignore any bot-generated message loops
    if (isBotGeneratedMessage(content)) {
      console.log('[API] Ignoring bot-generated outbound message:', content);
      return res.status(200).json({ status: 'ignored', detail: 'Outbound bot message callback ignored.' });
    }

    const conv = await ConversationsRepository.getById(conversation_id);
    if (!conv) {
      return res.status(404).json({ detail: "Conversation thread not found." });
    }

    const now = new Date().toISOString();
    const customerName = sender_name || conv.lead_name;
    
    const newMsg = {
      id: makeId('msg'),
      conversation_id,
      sender_type: 'customer',
      sender_name: customerName,
      content,
      timestamp: now
    };

    const savedMsg = await MessagesRepository.create(newMsg);
    
    const expiryDate = new Date();
    expiryDate.setHours(expiryDate.getHours() + 24);
    const expiryTimestamp = expiryDate.toISOString();

    await ConversationsRepository.update(conversation_id, {
      unread_count: conv.unread_count + 1,
      last_message_at: now,
      session_open: true,
      session_expiry: expiryTimestamp,
      conversation_state: 'ACTIVE'
    });

    // Run deterministic bot engine state machine response if not escalated
    if (!conv.is_escalated) {
      setTimeout(async () => {
        try {
          const botMsg = await processBotResponse(conversation_id, content);
          if (botMsg && botMsg.content && conv.lead_phone) {
            // Also dispatch via MSG91!
            await msg91Provider.sendMessage(conv.lead_phone, botMsg.content, 'Customer Sandbox Simulator Automated Reply');
          }
        } catch (e) {
          console.error('[AUTO BOT SYSTEM EXCEPTION]:', e);
        }
      }, 500);
    }

    res.status(201).json(savedMsg);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/messages/bot', async (req, res) => {
  try {
    const { conversation_id, content } = req.body;
    const conv = await ConversationsRepository.getById(conversation_id);
    if (!conv) {
      return res.status(404).json({ detail: "Conversation thread not found." });
    }

    // Policy Check: Enforce active WhatsApp session rules
    try {
      assertActiveWhatsAppSession(conv);
    } catch (policyErr: any) {
      console.warn(`[WHATSAPP POLICY BLOCK] ${policyErr.message}`);
      return res.status(403).json({ error: policyErr.message });
    }

    const now = new Date().toISOString();
    const newMsg = {
      id: makeId('msg'),
      conversation_id,
      sender_type: 'system_bot',
      sender_name: "Apex Engine Bot",
      content,
      timestamp: now
    };

    const savedMsg = await MessagesRepository.create(newMsg);
    await ConversationsRepository.update(conversation_id, { last_message_at: now });

    // Real-time dispatch via MSG91
    try {
      const lead = await LeadsRepository.getById(conv.lead_id);
      if (lead && lead.phone) {
        await msg91Provider.sendMessage(lead.phone, content, 'System Bot Direct Outbound Trigger');
      }
    } catch (sendErr) {
      console.error(`[MSG91 DIRECT BOT ERROR] Failed sending to ${conv.lead_phone}:`, sendErr);
    }

    res.status(201).json(savedMsg);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- GENERIC ACTIVITY TRACKER AUDITING LOGS ---
app.get('/api/activities', async (req, res) => {
  try {
    const limitVal = parseInt(req.query.limit as string) || 120;
    const list = await ActivitiesRepository.getAll(limitVal);
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/activities', async (req, res) => {
  try {
    const payload = req.body;
    const newAct = {
      id: makeId('act'),
      lead_id: payload.lead_id,
      activity_type: payload.activity_type,
      description: payload.description,
      timestamp: new Date().toISOString()
    };
    const saved = await ActivitiesRepository.create(newAct);
    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- CUSTOMER ORDERS ENDPOINTS ---
app.get('/api/debug/customer-orders', async (req, res) => {
  try {
    const list = await CustomerOrdersRepository.getAll();
    const confirmed = list.filter(r => r.status === 'confirmed');
    const total_revenue = confirmed.reduce((sum, r) => sum + Number(r.total_price || 0), 0);
    res.json({
      total_orders: list.length,
      confirmed_orders: confirmed.length,
      total_revenue,
      rows: list
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/customer-orders', async (req, res) => {
  try {
    const list = await CustomerOrdersRepository.getAll();
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/customer-requests', async (req, res) => {
  try {
    const list = await CustomerRequestsRepository.getAll();
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/customer-requests/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const fields = req.body;
    const updated = await CustomerRequestsRepository.update(id, fields);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/customer-orders', async (req, res) => {
  try {
    const payload = req.body;
    const newOrder = {
      id: makeId('ord'),
      lead_id: payload.lead_id,
      product_id: payload.product_id,
      quantity: payload.quantity,
      unit_price: payload.unit_price,
      total_price: payload.total_price,
      status: payload.status || 'pending',
      created_at: new Date().toISOString()
    };
    const saved = await CustomerOrdersRepository.create(newOrder);

    if (newOrder.status === 'confirmed') {
      const product = await ProductsRepository.getById(payload.product_id);
      if (product) {
        const currentStock = product.stock_quantity ?? 10;
        const newStock = Math.max(0, currentStock - (payload.quantity || 1));
        const isStillAvailable = newStock > 0;
        await ProductsRepository.update(payload.product_id, {
          stock_quantity: newStock,
          is_available: isStillAvailable
        });
      }
    }

    res.status(201).json(saved);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// --- MSG91 WEBHOOK INGESTION & TEMPLATE TRANSMISSION CUSTOM ROUTERS ---

app.post('/api/messages/send-template', async (req, res) => {
  const { phone, template_id, variables } = req.body;
  if (!phone || !template_id) {
    return res.status(400).json({ error: "Missing phone or template_id in payload." });
  }

  const now = new Date().toISOString();
  const cleanPhone = phone.replace(/\D/g, '');

  console.log(`[TEMPLATE DISPATCH] Dispatched template ${template_id} to ${cleanPhone}`);

  try {
    // 1. Dispatch template using provider
    const msg91Response = await msg91Provider.sendTemplate(cleanPhone, template_id, variables || []);

    // 2. Find or create the corresponding Lead and Conversation
    let lead = await LeadsRepository.getByPhone(cleanPhone);
    if (!lead) {
      const leadId = makeId('ld');
      lead = {
        id: leadId,
        name: `WhatsApp Lead (${phone})`,
        phone: phone,
        email: '',
        status: 'new',
        assigned_agent: undefined,
        last_interaction: now,
        notes: `Profile auto-generated upon template dispatch. Template: ${template_id}`,
        created_at: now
      };
      await LeadsRepository.create(lead);

      const convId = makeId('con');
      const newConv = {
        id: convId,
        lead_id: leadId,
        lead_name: lead.name,
        lead_phone: lead.phone,
        current_menu_node_id: null,
        is_escalated: false,
        provider: 'msg91',
        unread_count: 0,
        last_message_at: now,
        conversation_state: 'IDLE',
        current_product_id: null,
        current_quantity: null,
        session_open: false,
        session_expiry: null,
        template_sent: false,
        template_id: null,
        delivery_request_id: null
      };
      await ConversationsRepository.create(newConv);
    }

    let conv = await ConversationsRepository.getByLeadId(lead.id);
    if (!conv) {
      const convId = makeId('con');
      conv = {
        id: convId,
        lead_id: lead.id,
        lead_name: lead.name,
        lead_phone: lead.phone,
        current_menu_node_id: null,
        is_escalated: false,
        provider: 'msg91',
        unread_count: 0,
        last_message_at: now,
        conversation_state: 'IDLE',
        current_product_id: null,
        current_quantity: null,
        session_open: false,
        session_expiry: null,
        template_sent: false,
        template_id: null,
        delivery_request_id: null
      };
      await ConversationsRepository.create(conv);
    }

    // 3. Register the template dispatch message
    const variablesStr = (variables || []).join(', ');
    const templateContentDescription = `[Template Message] ID: ${template_id} ${variablesStr ? `| Variables: [${variablesStr}]` : ''}`;
    
    const messageId = makeId('msg');
    const newMsg = {
      id: messageId,
      conversation_id: conv.id,
      sender_type: 'agent' as const,
      sender_name: 'Apex Campaign Engine',
      content: templateContentDescription,
      timestamp: now,
      metadata_payload: {
        template_id,
        variables,
        msg91Response
      }
    };
    await MessagesRepository.create(newMsg);

    // 4. Update Conversation interaction
    await ConversationsRepository.update(conv.id, { last_message_at: now });
    await LeadsRepository.update(lead.id, { last_interaction: now });

    // 5. Update Activity register
    const newAct = {
      id: makeId('act'),
      lead_id: lead.id,
      activity_type: "broadcast",
      description: `Dispatched campaign template '${template_id}' via MSG91 gateway.`,
      timestamp: now
    };
    await ActivitiesRepository.create(newAct);

    res.status(201).json({
      status: "success",
      message: `Template successfully sent.`,
      lead_id: lead.id,
      conversation_id: conv.id,
      message_id: messageId,
      msg91Response
    });
  } catch (error: any) {
    console.error(`[TEMPLATE EXCEPTION] failed dispatching template:`, error);
    res.status(500).json({ error: error.message || 'Failed dispatching template via MSG91' });
  }
});

app.post('/api/webhooks/msg91', async (req, res) => {
  const payload = req.body;
  console.log('[MSG91 WEBHOOK] Raw payload received:', JSON.stringify(payload, null, 2));

  // --- DELIVERY STATUS WEBHOOK PARSING ---
  let statusUpdateMsgId = '';
  let statusUpdateValue = '';
  
  if (payload && payload.statuses && Array.isArray(payload.statuses) && payload.statuses.length > 0) {
    statusUpdateMsgId = payload.statuses[0].id;
    statusUpdateValue = payload.statuses[0].status; // sent, delivered, read
  } else if (payload && payload.entry && Array.isArray(payload.entry)) {
    try {
      const entryList = payload.entry;
      for (const entry of entryList) {
        if (entry.changes && Array.isArray(entry.changes)) {
          for (const change of entry.changes) {
            const val = change.value;
            if (val && val.statuses && Array.isArray(val.statuses) && val.statuses.length > 0) {
              statusUpdateMsgId = val.statuses[0].id;
              statusUpdateValue = val.statuses[0].status;
            }
          }
        }
      }
    } catch (e) {
      console.error('[MSG91 WEBHOOK] Error parsing Meta nested status format:', e);
    }
  } else if (payload && payload.message_id && payload.status) {
    statusUpdateMsgId = payload.message_id;
    statusUpdateValue = payload.status;
  }

  if (statusUpdateMsgId && statusUpdateValue) {
    console.log(`[MSG91 WEBHOOK] Detected status update: MsgID=${statusUpdateMsgId}, Status=${statusUpdateValue}`);
    await MessagesRepository.updateMetadataByMsgId(statusUpdateMsgId, statusUpdateValue);

    const crm_update_result = `Successfully updated message delivery status to "${statusUpdateValue}" in CRM database.`;
    await WebhookAuditLogsRepository.create({
      id: makeId('audit'),
      recipient_id: payload.phone || payload.to || 'Unknown',
      message_type: `status_${statusUpdateValue}`,
      payload: payload,
      crm_update_result: crm_update_result
    });

    return res.json({
      status: "success",
      message: "Delivery status updated",
      message_id: statusUpdateMsgId,
      delivery_status: statusUpdateValue
    });
  }

  // --- INBOUND CUSTOMER MESSAGE WEBHOOK PARSING ---
  let senderPhone = '';
  let messageText = '';
  let senderName = 'WhatsApp User';

  // 1. Try Meta nested format
  if (payload && payload.entry && Array.isArray(payload.entry)) {
    try {
      const entryList = payload.entry;
      for (const entry of entryList) {
        if (entry.changes && Array.isArray(entry.changes)) {
          for (const change of entry.changes) {
            const val = change.value;
            if (val && val.messages && Array.isArray(val.messages) && val.messages.length > 0) {
              const msg = val.messages[0];
              senderPhone = msg.from;
              if (msg.text && msg.text.body) {
                messageText = msg.text.body;
              } else if (msg.type === 'button' && msg.button) {
                messageText = msg.button.text;
              } else if (msg.button_reply) {
                messageText = msg.button_reply.title;
              } else if (msg.type === 'interactive') {
                if (msg.interactive?.button_reply) {
                  messageText = msg.interactive.button_reply.title;
                } else if (msg.interactive?.list_reply) {
                  messageText = msg.interactive.list_reply.title;
                }
              }
              
              if (val.contacts && Array.isArray(val.contacts) && val.contacts.length > 0) {
                const contact = val.contacts[0];
                if (contact.profile && contact.profile.name) {
                  senderName = contact.profile.name;
                }
              }
            }
          }
        }
      }
    } catch (e) {
      console.error('[MSG91 WEBHOOK] Error parsing Meta nested format:', e);
    }
  }

  // 2. Try simple flat format
  if (!senderPhone) {
    senderPhone = payload.sender || payload.from || payload.phone || payload.wa_id || '';
  }
  if (!messageText) {
    messageText = payload.text || payload.content || payload.message || payload.body || '';
  }
  if (senderName === 'WhatsApp User' && payload.sender_name) {
    senderName = payload.sender_name;
  }

  // Sanitize senderPhone
  if (senderPhone) {
    senderPhone = senderPhone.replace(/\D/g, '');
  }

  if (!senderPhone) {
    return res.status(400).json({ error: "Could not identify sender phone number from payload." });
  }
  if (!messageText) {
    return res.status(400).json({ error: "Could not extract message text content from payload." });
  }

  // Ignore bot-generated outbound message loops
  if (isBotGeneratedMessage(messageText)) {
    console.log('[MSG91 Webhook] Ignoring bot-generated outbound message:', messageText);
    return res.status(200).json({ status: 'ignored', detail: 'Outbound bot message callback ignored.' });
  }

  const cleanWebhookSender = senderPhone;

  let matchedLead = await LeadsRepository.getByPhone(cleanWebhookSender);
  const now = new Date().toISOString();

  if (!matchedLead) {
    console.log(`[MSG91 WEBHOOK] Phone ${senderPhone} did not match existing lead. Creating a new lead profile.`);
    const leadId = makeId('ld');
    matchedLead = {
      id: leadId,
      name: senderName || `WhatsApp Lead (${senderPhone})`,
      phone: senderPhone.startsWith('+') ? senderPhone : `+${senderPhone}`,
      email: '',
      status: 'new',
      assigned_agent: undefined,
      last_interaction: now,
      notes: 'Auto-created via inbound MSG91 WhatsApp webhook.',
      created_at: now
    };
    await LeadsRepository.create(matchedLead);

    // Initialize Conversation thread
    const convId = makeId('con');
    const newConv = {
      id: convId,
      lead_id: leadId,
      lead_name: matchedLead.name,
      lead_phone: matchedLead.phone,
      current_menu_node_id: null,
      is_escalated: false,
      provider: 'msg91',
      unread_count: 0,
      last_message_at: now,
      conversation_state: 'IDLE',
      current_product_id: null,
      current_quantity: null,
      session_open: false,
      session_expiry: null,
      template_sent: false,
      template_id: null,
      delivery_request_id: null
    };
    await ConversationsRepository.create(newConv);

    // Log Activity
    const act = {
      id: makeId('act'),
      lead_id: leadId,
      activity_type: "import",
      description: "Customer profile automatically registered via inbound MSG91 WhatsApp webhook link.",
      timestamp: now
    };
    await ActivitiesRepository.create(act);
  }

  // Find the conversation for this lead
  let conv = await ConversationsRepository.getByLeadId(matchedLead.id);
  if (!conv) {
    const convId = makeId('con');
    conv = {
      id: convId,
      lead_id: matchedLead.id,
      lead_name: matchedLead.name,
      lead_phone: matchedLead.phone,
      current_menu_node_id: null,
      is_escalated: false,
      provider: 'msg91',
      unread_count: 0,
      last_message_at: now,
      conversation_state: 'IDLE',
      current_product_id: null,
      current_quantity: null,
      session_open: false,
      session_expiry: null,
      template_sent: false,
      template_id: null,
      delivery_request_id: null
    };
    await ConversationsRepository.create(conv);
  }

  // 4. Create messages
  const messageId = makeId('msg');
  const newMsg = {
    id: messageId,
    conversation_id: conv.id,
    sender_type: 'customer' as const,
    sender_name: matchedLead.name,
    content: messageText,
    timestamp: now
  };
  await MessagesRepository.create(newMsg);

  // 5. Update Conversation state
  const expiryDate = new Date();
  expiryDate.setHours(expiryDate.getHours() + 24);
  const expiryTimestamp = expiryDate.toISOString();

  await ConversationsRepository.update(conv.id, {
    unread_count: conv.unread_count + 1,
    last_message_at: now,
    session_open: true,
    session_expiry: expiryTimestamp,
    conversation_state: 'ACTIVE'
  });
  await LeadsRepository.update(matchedLead.id, { last_interaction: now });

  // 6. Update Activity register
  const newAct = {
    id: makeId('act'),
    lead_id: matchedLead.id,
    activity_type: "interaction",
    description: `Received WhatsApp message: "${messageText.substring(0, 100)}${messageText.length > 100 ? '...' : ''}"`,
    timestamp: now
  };
  await ActivitiesRepository.create(newAct);

  let botResponseResult = 'Bot response ignored (session is escalated).';

  // Run deterministic bot engine state machine response if not escalated
  if (!conv.is_escalated) {
    const botMsg = await processBotResponse(conv.id, messageText);
    if (botMsg && botMsg.content) {
      botResponseResult = `Bot response triggered: "${botMsg.content.substring(0, 100)}..."`;
      // Dispatch automated bot reply via MSG91!
      msg91Provider.sendMessage(matchedLead.phone, botMsg.content)
        .then(async (msg91Response) => {
          const msg91MsgId = msg91Response?.message_id || msg91Response?.msg91_message_id;
          if (msg91MsgId) {
            const meta = { msg91_message_id: msg91MsgId, delivery_status: 'sent', msg91Response };
            await query(
              `UPDATE messages SET metadata_payload = ? WHERE id = ?`,
              [JSON.stringify(meta), botMsg.id]
            );
          }
        })
        .catch(err => {
          console.error('[MSG91 BOT SEND ERROR] Failed sending automated bot response to', matchedLead.phone, err);
        });
    } else {
      botResponseResult = 'Bot response evaluated as empty/ignored (state unchanged or CLOSED).';
    }
  }

  const crmResultStr = `CRM updated: Registered incoming message ${messageId} for lead ${matchedLead.name}. ${botResponseResult}`;

  // Log to Webhook Audit table
  await WebhookAuditLogsRepository.create({
    id: makeId('audit'),
    recipient_id: cleanWebhookSender,
    message_type: 'incoming_text',
    payload: payload,
    crm_update_result: crmResultStr
  });

  res.json({
    status: "success",
    message: "Inbound message parsed and CRM ledger updated.",
    lead_id: matchedLead.id,
    conversation_id: conv.id,
    message_id: messageId
  });
});

// --- PROGRAMMATIC COMPLETE AUTOMATIC INTEGRATION AUDIT ROUTE ---
app.post('/api/msg91/run-complete-audit', async (req, res) => {
  const auditPhone = '917396307111';
  const cleanPhone = '917396307111';
  const results: any[] = [];
  const now = new Date().toISOString();

  try {
    console.log(`[AUDIT] Starting complete automatic CRM MSG91 Integration Audit for ${auditPhone}...`);

    // 0. Clean up existing test state to keep repeatable
    const existingLead = await LeadsRepository.getByPhone(cleanPhone);
    if (existingLead) {
      const conv = await ConversationsRepository.getByLeadId(existingLead.id);
      if (conv) {
        await query('DELETE FROM messages WHERE conversation_id = ?', [conv.id]);
        await query('DELETE FROM conversations WHERE id = ?', [conv.id]);
      }
      await query('DELETE FROM customer_orders WHERE lead_id = ?', [existingLead.id]);
      await query('DELETE FROM customer_requests WHERE lead_id = ?', [existingLead.id]);
      await query('DELETE FROM activities WHERE lead_id = ?', [existingLead.id]);
      await query('DELETE FROM leads WHERE id = ?', [existingLead.id]);
    }

    // --- WORKFLOW 1: CSV Import Welcome Message ---
    let wf1Result: any = null;
    try {
      const importLeadId = makeId('ld-excel');
      const newLead = {
        id: importLeadId,
        name: "Audit Test CSV Lead",
        phone: cleanPhone,
        email: "csvtest@apex.com",
        status: 'new',
        last_interaction: now,
        notes: "Uploaded via Bulk XLSX Customer Spreadsheet Ledger.",
        created_at: now
      };
      await LeadsRepository.create(newLead);

      const convId = makeId('con-excel');
      await ConversationsRepository.create({
        id: convId,
        lead_id: importLeadId,
        lead_name: newLead.name,
        lead_phone: newLead.phone,
        current_menu_node_id: null,
        is_escalated: false,
        provider: 'msg91',
        unread_count: 0,
        last_message_at: now,
        conversation_state: 'AWAITING_CUSTOMER_REPLY',
        current_product_id: null,
        current_quantity: null,
        session_open: false,
        session_expiry: null,
        template_sent: true,
        template_id: 'crm_test',
        delivery_request_id: null
      });

      const welcomeMsgContent = `[Template Message] ID: crm_test | Variables: [Audit Test CSV Lead]`;
      const msgId = makeId('msg-excel');
      await MessagesRepository.create({
        id: msgId,
        conversation_id: convId,
        sender_type: "system_bot" as const,
        sender_name: "Welcome Gateway",
        content: welcomeMsgContent,
        timestamp: now
      });

      const msg91Res = await msg91Provider.sendTemplate(cleanPhone, 'crm_test', ["Audit Test CSV Lead"], 'CSV Spreadsheet Bulk Import Welcome Template');
      
      const requestId = msg91Res?.request_id || msg91Res?.data?.request_id || msg91Res?.data || null;
      await ConversationsRepository.update(convId, {
        delivery_request_id: requestId
      });

      wf1Result = {
        workflow: "Spreadsheet Bulk CSV/Excel Import Welcome Notification",
        trigger: "Upload leads via spreadsheet uploader",
        apiRoute: "POST /api/leads/import",
        backendFunction: "LeadsRepository.create() & msg91Provider.sendTemplate()",
        msg91Response: msg91Res,
        dispatched: true
      };
    } catch (e: any) {
      wf1Result = { workflow: "Spreadsheet Bulk CSV/Excel Import", error: e.message || String(e), dispatched: false };
    }
    results.push(wf1Result);

    // Get the newly created conversation
    const activeLead = await LeadsRepository.getByPhone(cleanPhone);
    const activeConv = activeLead ? await ConversationsRepository.getByLeadId(activeLead.id) : null;
    const convId = activeConv ? activeConv.id : 'con-audit';

    // --- WORKFLOW 2: Template Campaign Dispatch ---
    let wf2Result: any = null;
    try {
      const msg91Res = await msg91Provider.sendTemplate(cleanPhone, "crm_test", ["CRM Audit Client"], "Campaign Template Dispatch Workflow");
      wf2Result = {
        workflow: "Template Campaign Dispatch",
        trigger: "Operator dispatches bulk marketing template",
        apiRoute: "POST /api/messages/send-template",
        backendFunction: "msg91Provider.sendTemplate()",
        msg91Response: msg91Res,
        dispatched: true
      };
    } catch (e: any) {
      wf2Result = { workflow: "Template Campaign Dispatch", error: e.message || String(e), dispatched: false };
    }
    results.push(wf2Result);

    // --- WORKFLOW 3: Automated Bot Menu / Catalog Request ---
    let wf3Result: any = null;
    try {
      // Simulate customer reply opening/activating the WhatsApp 24-hour session
      const expiryDate = new Date();
      expiryDate.setHours(expiryDate.getHours() + 24);
      const expiryTimestamp = expiryDate.toISOString();
      await ConversationsRepository.update(convId, {
        session_open: true,
        session_expiry: expiryTimestamp,
        conversation_state: 'ACTIVE'
      });

      const botMsg = await processBotResponse(convId, "View Inventory");
      const msg91Res = botMsg ? await msg91Provider.sendMessage(cleanPhone, botMsg.content, 'Bot Inventory Catalogs Workflow') : null;
      wf3Result = {
        workflow: "Automated Bot Menu / Catalog Request",
        trigger: "Customer replies with keyword 'View Inventory'",
        apiRoute: "POST /api/messages/receive",
        backendFunction: "processBotResponse() & msg91Provider.sendMessage()",
        msg91Response: msg91Res,
        dispatched: !!msg91Res
      };
    } catch (e: any) {
      wf3Result = { workflow: "Automated Bot Menu", error: e.message || String(e), dispatched: false };
    }
    results.push(wf3Result);

    // --- WORKFLOW 4: Automated Bot Product Selection ---
    let wf4Result: any = null;
    try {
      const botMsg = await processBotResponse(convId, "Corner Plot Block A");
      const msg91Res = botMsg ? await msg91Provider.sendMessage(cleanPhone, botMsg.content, 'Bot Product Portfolio Details Workflow') : null;
      wf4Result = {
        workflow: "Automated Bot Product Selection",
        trigger: "Customer selects product 'Corner Plot Block A'",
        apiRoute: "POST /api/messages/receive",
        backendFunction: "processBotResponse() & msg91Provider.sendMessage()",
        msg91Response: msg91Res,
        dispatched: !!msg91Res
      };
    } catch (e: any) {
      wf4Result = { workflow: "Automated Bot Product Selection", error: e.message || String(e), dispatched: false };
    }
    results.push(wf4Result);

    // --- WORKFLOW 5: Automated Bot Purchase Flow (Checkout) ---
    let wf5Result: any = null;
    try {
      // Step A: "Purchase" keyword
      const botMsgA = await processBotResponse(convId, "Purchase");
      const msg91ResA = botMsgA ? await msg91Provider.sendMessage(cleanPhone, botMsgA.content, 'Bot Purchase Flow Part A') : null;

      // Step B: "1" quantity
      const botMsgB = await processBotResponse(convId, "1");
      const msg91ResB = botMsgB ? await msg91Provider.sendMessage(cleanPhone, botMsgB.content, 'Bot Purchase Flow Part B') : null;

      // Step C: "Confirm" order
      const botMsgC = await processBotResponse(convId, "Confirm");
      const msg91ResC = botMsgC ? await msg91Provider.sendMessage(cleanPhone, botMsgC.content, 'Bot Purchase Flow Part C') : null;

      wf5Result = {
        workflow: "Automated Bot Purchase Flow (Checkout)",
        trigger: "Customer executes complete purchase wizard sequence (Purchase -> 1 -> Confirm)",
        apiRoute: "POST /api/messages/receive (Sequential)",
        backendFunction: "processBotResponse() state transitions & msg91Provider.sendMessage()",
        msg91Responses: [msg91ResA, msg91ResB, msg91ResC],
        dispatched: !!msg91ResC
      };
    } catch (e: any) {
      wf5Result = { workflow: "Automated Bot Purchase Flow", error: e.message || String(e), dispatched: false };
    }
    results.push(wf5Result);

    // --- WORKFLOW 6: Automated Bot Callback Request ---
    let wf6Result: any = null;
    try {
      // Set to VIEWING_PRODUCT state for callback
      await ConversationsRepository.update(convId, { conversation_state: 'VIEWING_PRODUCT', current_product_id: 'prod-1' });
      const botMsg = await processBotResponse(convId, "Request Callback");
      const msg91Res = botMsg ? await msg91Provider.sendMessage(cleanPhone, botMsg.content, 'Bot Callback Escalation Workflow') : null;
      wf6Result = {
        workflow: "Automated Bot Callback Request",
        trigger: "Customer requests a callback regarding product catalog",
        apiRoute: "POST /api/messages/receive",
        backendFunction: "processBotResponse() & msg91Provider.sendMessage()",
        msg91Response: msg91Res,
        dispatched: !!msg91Res
      };
    } catch (e: any) {
      wf6Result = { workflow: "Automated Bot Callback Request", error: e.message || String(e), dispatched: false };
    }
    results.push(wf6Result);

    // --- WORKFLOW 7: Automated Bot Site Visit Scheduling ---
    let wf7Result: any = null;
    try {
      // Set to VIEWING_PRODUCT state for site visit
      await ConversationsRepository.update(convId, { conversation_state: 'VIEWING_PRODUCT', current_product_id: 'prod-1' });
      const botMsg = await processBotResponse(convId, "Schedule Visit");
      const msg91Res = botMsg ? await msg91Provider.sendMessage(cleanPhone, botMsg.content, 'Bot Site Visit Escalation Workflow') : null;
      wf7Result = {
        workflow: "Automated Bot Site Visit Scheduling",
        trigger: "Customer requests site visit",
        apiRoute: "POST /api/messages/receive",
        backendFunction: "processBotResponse() & msg91Provider.sendMessage()",
        msg91Response: msg91Res,
        dispatched: !!msg91Res
      };
    } catch (e: any) {
      wf7Result = { workflow: "Automated Bot Site Visit Scheduling", error: e.message || String(e), dispatched: false };
    }
    results.push(wf7Result);

    // --- WORKFLOW 8: Manual Operator Reply ---
    let wf8Result: any = null;
    try {
      const conv = await ConversationsRepository.getById(convId);
      if (conv) {
        assertActiveWhatsAppSession(conv);
      }
      const content = "Hello! This is a manual follow-up from Apex Horizons CRM Operator Desk. How may we assist you today?";
      const msg91Res = await msg91Provider.sendMessage(cleanPhone, content, 'Manual Operator Desk CRM Send');
      wf8Result = {
        workflow: "Manual Operator Reply",
        trigger: "Operator types message and clicks Send in CRM panel",
        apiRoute: "POST /api/messages/send",
        backendFunction: "msg91Provider.sendMessage()",
        msg91Response: msg91Res,
        dispatched: true
      };
    } catch (e: any) {
      wf8Result = { workflow: "Manual Operator Reply", error: e.message || String(e), dispatched: false };
    }
    results.push(wf8Result);

    // Query the resulting database state for the audit test phone number
    const leadsRec = await query("SELECT * FROM leads WHERE phone = ?", [cleanPhone]);
    const convsRec = await query("SELECT * FROM conversations WHERE lead_phone = ?", [cleanPhone]);
    
    // Get messages using clean SELECT to bypass conversation_id/conversations substring matching bug in memoryStore
    const allMsgs = await query("SELECT * FROM messages");
    const messagesRows = (allMsgs.rows || []).filter((msg: any) => 
      convsRec.rows && convsRec.rows.some((conv: any) => conv.id === msg.conversation_id)
    );

    const reqsRec = await query("SELECT cr.* FROM customer_requests cr JOIN leads l ON cr.lead_id = l.id WHERE l.phone = ?", [cleanPhone]);
    const ordersRec = await query("SELECT co.* FROM customer_orders co JOIN leads l ON co.lead_id = l.id WHERE l.phone = ?", [cleanPhone]);

    res.json({
      status: "success",
      timestamp: new Date().toISOString(),
      recipientVerified: auditPhone,
      message: "Successfully programmatically executed all 8 outbound CRM workflows. Check console logs for full raw HTTP fetch parameters.",
      auditLedger: results,
      databaseState: {
        leads: leadsRec.rows,
        conversations: convsRec.rows,
        messages: messagesRows,
        customer_requests: reqsRec.rows,
        customer_orders: ordersRec.rows
      }
    });

  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.use('/api', debugRouter);

// VITE MIDDLEWARE AND SERVING DYNAMIC CLIENT
async function startServer() {
  try {
    // Dynamically check and migrate database schema and seed data
    await initializeDatabase();
  } catch (err) {
    console.error('[DB FATAL] Database initialization failed. Check local MySQL status:', err);
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[EXPRESS] server successfully up and running on port ${PORT}`);
  });
}

startServer();
