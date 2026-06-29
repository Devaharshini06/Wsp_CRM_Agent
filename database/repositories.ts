import { query, getDbStatus } from './connection';
import { memoryStore } from './memoryStore';

// --- Type Maps & Formatter Utilities ---

function mapCompany(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    email: row.email || '',
    phone: row.phone || '',
    address: row.address || '',
    website: row.website || '',
    updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : undefined
  };
}

function mapService(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    image_keyword: row.image_keyword || '',
    attachment_name: row.attachment_name || '',
    created_at: row.created_at ? new Date(row.created_at).toISOString() : undefined
  };
}

function mapProduct(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    price: parseFloat(row.price) || 0,
    currency: row.currency || 'USD',
    is_available: row.is_available,
    stock_quantity: (row.stock_quantity === null || row.stock_quantity === undefined || isNaN(parseInt(row.stock_quantity, 10))) ? 0 : parseInt(row.stock_quantity, 10),
    description: row.description || '',
    created_at: row.created_at ? new Date(row.created_at).toISOString() : undefined
  };
}

function mapMenuOption(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    key_trigger: row.key_trigger,
    label: row.label,
    action_type: row.action_type || 'text_response',
    response_content: row.response_content || '',
    parent_option_id: row.parent_option_id,
    sort_order: row.sort_order || 0
  };
}

function mapFaq(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    category: row.category || '',
    question: row.question,
    answer: row.answer,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : undefined
  };
}

function mapUser(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role || 'agent',
    created_at: row.created_at ? new Date(row.created_at).toISOString() : undefined
  };
}

function mapLead(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    status: row.status || 'new',
    assigned_agent: row.assigned_agent || undefined,
    last_interaction: row.last_interaction ? new Date(row.last_interaction).toISOString() : new Date().toISOString(),
    notes: row.notes || '',
    created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
  };
}

function mapConversation(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    lead_id: row.lead_id,
    lead_name: row.lead_name || '',
    lead_phone: row.lead_phone || '',
    current_menu_node_id: row.current_menu_node_id,
    is_escalated: row.is_escalated,
    provider: row.provider || 'msg91',
    unread_count: row.unread_count || 0,
    last_message_at: row.last_message_at ? new Date(row.last_message_at).toISOString() : new Date().toISOString(),
    conversation_state: row.conversation_state || 'IDLE',
    current_product_id: row.current_product_id || null,
    current_quantity: row.current_quantity !== undefined && row.current_quantity !== null ? parseInt(row.current_quantity, 10) : null,
    session_open: row.session_open === 1 || row.session_open === true || false,
    session_expiry: row.session_expiry ? new Date(row.session_expiry).toISOString() : null,
    template_sent: row.template_sent === 1 || row.template_sent === true || false,
    template_id: row.template_id || null,
    delivery_request_id: row.delivery_request_id || null
  };
}

function mapMessage(row: any) {
  if (!row) return null;
  let metadata = {};
  if (row.metadata_payload) {
    try {
      metadata = typeof row.metadata_payload === 'string' ? JSON.parse(row.metadata_payload) : row.metadata_payload;
    } catch (e) {
      metadata = row.metadata_payload;
    }
  }
  return {
    id: row.id,
    conversation_id: row.conversation_id,
    sender_type: row.sender_type,
    sender_name: row.sender_name,
    content: row.content,
    timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
    metadata_payload: metadata
  };
}

function mapActivity(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    lead_id: row.lead_id,
    activity_type: row.activity_type,
    description: row.description || '',
    timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString()
  };
}

// --- REPOSITORIES ---

export class CompanySettingsRepository {
  static async get() {
    const res = await query('SELECT * FROM companies LIMIT 1');
    if (res.rows.length === 0) return null;
    return mapCompany(res.rows[0]);
  }

  static async update(id: string, fields: any) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const [key, val] of Object.entries(fields)) {
      if (key === 'id') continue;
      sets.push(`${key} = ?`);
      vals.push(val);
    }
    vals.push(id);
    
    await query(
      `UPDATE companies SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      vals
    );
    
    const res = await query('SELECT * FROM companies WHERE id = ?', [id]);
    return mapCompany(res.rows[0]);
  }
}

export class ServicesRepository {
  static async getAll() {
    const res = await query('SELECT * FROM services ORDER BY created_at ASC');
    return res.rows.map(mapService);
  }

  static async getById(id: string) {
    const res = await query('SELECT * FROM services WHERE id = ?', [id]);
    return res.rows.length ? mapService(res.rows[0]) : null;
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO services (id, name, description, image_keyword, attachment_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [item.id, item.name, item.description, item.image_keyword, item.attachment_name, item.created_at || new Date()]
    );
    return this.getById(item.id);
  }

  static async delete(id: string) {
    await query('DELETE FROM services WHERE id = ?', [id]);
  }
}

export class ProductsRepository {
  static async getAll() {
    const res = await query('SELECT * FROM products ORDER BY created_at ASC');
    return res.rows.map(mapProduct);
  }

  static async getById(id: string) {
    const res = await query('SELECT * FROM products WHERE id = ?', [id]);
    return res.rows.length ? mapProduct(res.rows[0]) : null;
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO products (id, name, price, currency, is_available, stock_quantity, description, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [item.id, item.name, item.price, item.currency, item.is_available, item.stock_quantity ?? 10, item.description, item.created_at || new Date()]
    );
    return this.getById(item.id);
  }

  static async update(id: string, fields: any) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const [key, val] of Object.entries(fields)) {
      if (key === 'id' || key === 'created_at') continue;
      sets.push(`${key} = ?`);
      vals.push(val);
    }
    vals.push(id);

    await query(
      `UPDATE products SET ${sets.join(', ')} WHERE id = ?`,
      vals
    );
    return this.getById(id);
  }

  static async delete(id: string) {
    await query('DELETE FROM products WHERE id = ?', [id]);
  }
}

export class MenuOptionsRepository {
  static async getAll() {
    const res = await query('SELECT * FROM menu_options ORDER BY sort_order ASC');
    return res.rows.map(mapMenuOption);
  }

  static async getById(id: string) {
    const res = await query('SELECT * FROM menu_options WHERE id = ?', [id]);
    return res.rows.length ? mapMenuOption(res.rows[0]) : null;
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO menu_options (id, key_trigger, label, action_type, response_content, parent_option_id, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [item.id, item.key_trigger, item.label, item.action_type, item.response_content, item.parent_option_id, item.sort_order]
    );
    return this.getById(item.id);
  }

  static async update(id: string, fields: any) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const [key, val] of Object.entries(fields)) {
      if (key === 'id') continue;
      sets.push(`${key} = ?`);
      vals.push(val);
    }
    vals.push(id);

    await query(
      `UPDATE menu_options SET ${sets.join(', ')} WHERE id = ?`,
      vals
    );
    return this.getById(id);
  }

  static async delete(id: string) {
    await query('DELETE FROM menu_options WHERE id = ?', [id]);
  }
}

export class FaqsRepository {
  static async getAll() {
    const res = await query('SELECT * FROM faqs ORDER BY created_at ASC');
    return res.rows.map(mapFaq);
  }

  static async getById(id: string) {
    const res = await query('SELECT * FROM faqs WHERE id = ?', [id]);
    return res.rows.length ? mapFaq(res.rows[0]) : null;
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO faqs (id, category, question, answer, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [item.id, item.category, item.question, item.answer, item.created_at || new Date()]
    );
    return this.getById(item.id);
  }

  static async delete(id: string) {
    await query('DELETE FROM faqs WHERE id = ?', [id]);
  }
}

export class UsersRepository {
  static async getAll() {
    const res = await query('SELECT * FROM users ORDER BY created_at ASC');
    return res.rows.map(mapUser);
  }

  static async getById(id: string) {
    const res = await query('SELECT * FROM users WHERE id = ?', [id]);
    return res.rows.length ? mapUser(res.rows[0]) : null;
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO users (id, name, email, role, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [item.id, item.name, item.email, item.role, item.created_at || new Date()]
    );
    return this.getById(item.id);
  }
}

export class LeadsRepository {
  static async getAll() {
    const res = await query('SELECT * FROM leads ORDER BY created_at DESC');
    return res.rows.map(mapLead);
  }

  static async getById(id: string) {
    const res = await query('SELECT * FROM leads WHERE id = ?', [id]);
    return res.rows.length ? mapLead(res.rows[0]) : null;
  }

  static async getByPhone(phone: string) {
    if (!phone) return null;
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone) return null;
    const res = await query('SELECT * FROM leads');
    // Substring end-matching to replicate the exact end-matching end-inclusive algorithm from the JSON version!
    const matches = res.rows.filter(row => {
      if (!row || !row.phone) return false;
      const dbPhone = row.phone.replace(/\D/g, '');
      return dbPhone === cleanPhone || dbPhone.endsWith(cleanPhone) || cleanPhone.endsWith(dbPhone);
    });
    return matches.length ? mapLead(matches[0]) : null;
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO leads (id, name, phone, email, status, assigned_agent, last_interaction, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item.id, item.name, item.phone, item.email || '', item.status || 'new', item.assigned_agent, item.last_interaction || new Date(), item.notes || '', item.created_at || new Date()]
    );
    return this.getById(item.id);
  }

  static async update(id: string, fields: any) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const [key, val] of Object.entries(fields)) {
      if (key === 'id' || key === 'created_at') continue;
      sets.push(`${key} = ?`);
      vals.push(val);
    }
    vals.push(id);

    await query(
      `UPDATE leads SET ${sets.join(', ')}, last_interaction = CURRENT_TIMESTAMP WHERE id = ?`,
      vals
    );
    return this.getById(id);
  }
}

export class ConversationsRepository {
  static async getAll() {
    const res = await query('SELECT * FROM conversations ORDER BY last_message_at DESC');
    return res.rows.map(mapConversation);
  }

  static async getById(id: string) {
    const res = await query('SELECT * FROM conversations WHERE id = ?', [id]);
    return res.rows.length ? mapConversation(res.rows[0]) : null;
  }

  static async getByLeadId(leadId: string) {
    const res = await query('SELECT * FROM conversations WHERE lead_id = ?', [leadId]);
    return res.rows.length ? mapConversation(res.rows[0]) : null;
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO conversations (id, lead_id, lead_name, lead_phone, current_menu_node_id, is_escalated, provider, unread_count, last_message_at, conversation_state, current_product_id, current_quantity, session_open, session_expiry, template_sent, template_id, delivery_request_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.lead_id,
        item.lead_name,
        item.lead_phone,
        item.current_menu_node_id,
        item.is_escalated,
        item.provider,
        item.unread_count,
        item.last_message_at || new Date(),
        item.conversation_state || 'IDLE',
        item.current_product_id || null,
        item.current_quantity || null,
        item.session_open || false,
        item.session_expiry || null,
        item.template_sent || false,
        item.template_id || null,
        item.delivery_request_id || null
      ]
    );
    return this.getById(item.id);
  }

  static async update(id: string, fields: any) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const [key, val] of Object.entries(fields)) {
      if (key === 'id') continue;
      sets.push(`${key} = ?`);
      vals.push(val);
    }
    vals.push(id);

    await query(
      `UPDATE conversations SET ${sets.join(', ')} WHERE id = ?`,
      vals
    );
    return this.getById(id);
  }
}

export class MessagesRepository {
  static async getHistoryByConversationId(conversationId: string) {
    const res = await query('SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC', [conversationId]);
    return res.rows.map(mapMessage);
  }

  static async create(item: any) {
    const metaStr = item.metadata_payload ? JSON.stringify(item.metadata_payload) : null;
    await query(
      `INSERT IGNORE INTO messages (id, conversation_id, sender_type, sender_name, content, timestamp, metadata_payload)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [item.id, item.conversation_id, item.sender_type, item.sender_name, item.content, item.timestamp || new Date(), metaStr]
    );
    const res = await query('SELECT * FROM messages WHERE id = ?', [item.id]);
    return mapMessage(res.rows[0]);
  }

  static async updateMetadataByMsgId(msg91MessageId: string, status: string) {
    try {
      const dbStatus = await getDbStatus();
      if (dbStatus.database === 'fallback') {
        const msg = memoryStore.messages.find(m => {
          const meta = m.metadata_payload;
          if (!meta) return false;
          return meta.msg91_message_id === msg91MessageId || 
                 meta.message_id === msg91MessageId ||
                 (meta.msg91Response && meta.msg91Response.message_id === msg91MessageId);
        });
        if (msg) {
          if (!msg.metadata_payload) msg.metadata_payload = {};
          msg.metadata_payload.delivery_status = status;
        }
        return;
      }

      await query(
        `UPDATE messages 
         SET metadata_payload = JSON_SET(COALESCE(metadata_payload, '{}'), '$.delivery_status', ?) 
         WHERE JSON_UNQUOTE(JSON_EXTRACT(metadata_payload, '$.msg91_message_id')) = ? 
            OR JSON_UNQUOTE(JSON_EXTRACT(metadata_payload, '$.message_id')) = ?
            OR JSON_UNQUOTE(JSON_EXTRACT(metadata_payload, '$.msg91Response.message_id')) = ?`,
        [status, msg91MessageId, msg91MessageId, msg91MessageId]
      );
    } catch (err) {
      console.error('[MessagesRepository] Failed to update delivery metadata status:', err);
    }
  }
}

export class ActivitiesRepository {
  static async getAll(limitVal: number = 120) {
    const res = await query('SELECT * FROM activities ORDER BY timestamp DESC LIMIT ?', [limitVal]);
    return res.rows.map(mapActivity);
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO activities (id, lead_id, activity_type, description, timestamp)
       VALUES (?, ?, ?, ?, ?)`,
      [item.id, item.lead_id, item.activity_type, item.description, item.timestamp || new Date()]
    );
    const res = await query('SELECT * FROM activities WHERE id = ?', [item.id]);
    return mapActivity(res.rows[0]);
  }
}

export class CustomerOrdersRepository {
  static async getAll() {
    const res = await query(`
      SELECT co.*, l.name as lead_name, l.phone as lead_phone, p.name as db_product_name 
      FROM customer_orders co
      LEFT JOIN leads l ON co.lead_id = l.id
      LEFT JOIN products p ON co.product_id = p.id
      ORDER BY co.created_at DESC
    `);
    return res.rows.map(row => ({
      id: row.id,
      lead_id: row.lead_id,
      lead_name: row.lead_name || 'Unknown',
      lead_phone: row.lead_phone || 'Unknown',
      product_id: row.product_id,
      product_name: row.product_name || row.db_product_name || 'Unknown Product',
      quantity: parseInt(row.quantity, 10),
      unit_price: parseFloat(row.unit_price),
      total_price: parseFloat(row.total_price),
      status: row.status,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
    }));
  }

  static async getById(id: string) {
    const res = await query(`
      SELECT co.*, l.name as lead_name, l.phone as lead_phone, p.name as db_product_name 
      FROM customer_orders co
      LEFT JOIN leads l ON co.lead_id = l.id
      LEFT JOIN products p ON co.product_id = p.id
      WHERE co.id = ?
    `, [id]);
    if (!res.rows.length) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      lead_id: row.lead_id,
      lead_name: row.lead_name || 'Unknown',
      lead_phone: row.lead_phone || 'Unknown',
      product_id: row.product_id,
      product_name: row.product_name || row.db_product_name || 'Unknown Product',
      quantity: parseInt(row.quantity, 10),
      unit_price: parseFloat(row.unit_price),
      total_price: parseFloat(row.total_price),
      status: row.status,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
    };
  }

  static async create(item: any) {
    let productName = item.product_name;
    if (!productName && item.product_id) {
      const prod = await query('SELECT name FROM products WHERE id = ?', [item.product_id]);
      if (prod.rows.length) {
        productName = prod.rows[0].name;
      }
    }
    await query(
      `INSERT IGNORE INTO customer_orders (id, lead_id, product_id, product_name, quantity, unit_price, total_price, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.lead_id,
        item.product_id,
        productName || 'Unknown Product',
        item.quantity,
        item.unit_price,
        item.total_price,
        item.status || 'pending',
        item.created_at || new Date()
      ]
    );
    return this.getById(item.id);
  }

  static async update(id: string, fields: any) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const [key, val] of Object.entries(fields)) {
      if (key === 'id') continue;
      sets.push(`${key} = ?`);
      vals.push(val);
    }
    vals.push(id);

    await query(
      `UPDATE customer_orders SET ${sets.join(', ')} WHERE id = ?`,
      vals
    );
    return this.getById(id);
  }
}

export class CustomerRequestsRepository {
  static async getAll() {
    const res = await query('SELECT cr.*, l.name as lead_name, l.phone as lead_phone FROM customer_requests cr LEFT JOIN leads l ON cr.lead_id = l.id ORDER BY cr.created_at DESC');
    return res.rows.map(row => ({
      id: row.id,
      lead_id: row.lead_id,
      lead_name: row.lead_name || 'Unknown',
      lead_phone: row.lead_phone || 'Unknown',
      request_type: row.request_type,
      status: row.status,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
    }));
  }

  static async getById(id: string) {
    const res = await query('SELECT cr.*, l.name as lead_name, l.phone as lead_phone FROM customer_requests cr LEFT JOIN leads l ON cr.lead_id = l.id WHERE cr.id = ?', [id]);
    if (!res.rows.length) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      lead_id: row.lead_id,
      lead_name: row.lead_name || 'Unknown',
      lead_phone: row.lead_phone || 'Unknown',
      request_type: row.request_type,
      status: row.status,
      created_at: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString()
    };
  }

  static async create(item: any) {
    await query(
      `INSERT IGNORE INTO customer_requests (id, lead_id, request_type, status, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        item.id,
        item.lead_id,
        item.request_type,
        item.status || 'pending',
        item.created_at || new Date()
      ]
    );
    return this.getById(item.id);
  }

  static async update(id: string, fields: any) {
    const sets: string[] = [];
    const vals: any[] = [];

    for (const [key, val] of Object.entries(fields)) {
      if (key === 'id') continue;
      sets.push(`${key} = ?`);
      vals.push(val);
    }
    vals.push(id);

    await query(
      `UPDATE customer_requests SET ${sets.join(', ')} WHERE id = ?`,
      vals
    );
    return this.getById(id);
  }
}

export class WebhookAuditLogsRepository {
  static async getAll(limitVal: number = 100) {
    const res = await query('SELECT * FROM webhook_audit_logs ORDER BY timestamp DESC LIMIT ?', [limitVal]);
    return res.rows.map(row => ({
      id: row.id,
      recipient_id: row.recipient_id,
      message_type: row.message_type,
      payload: typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {}),
      crm_update_result: row.crm_update_result || '',
      timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString()
    }));
  }

  static async create(item: any) {
    const payloadStr = typeof item.payload === 'string' ? item.payload : JSON.stringify(item.payload || {});
    await query(
      `INSERT IGNORE INTO webhook_audit_logs (id, recipient_id, message_type, payload, crm_update_result, timestamp)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.recipient_id,
        item.message_type,
        payloadStr,
        item.crm_update_result,
        item.timestamp || new Date()
      ]
    );
    const res = await query('SELECT * FROM webhook_audit_logs WHERE id = ?', [item.id]);
    if (res.rows.length === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      recipient_id: row.recipient_id,
      message_type: row.message_type,
      payload: typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {}),
      crm_update_result: row.crm_update_result || '',
      timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString()
    };
  }
}
