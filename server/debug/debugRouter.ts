import express from 'express';
import { WebhookAuditLogsRepository } from '../../database/repositories';
import { getDbStatus, query } from '../../database/connection';

const debugRouter = express.Router();

// Middleware to protect developer APIs
export const requireDebug = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (process.env.ENABLE_DEBUG_TOOLS === 'true') {
    next();
  } else {
    res.status(403).json({ error: "Forbidden: Debugging tools are disabled." });
  }
};

// --- IN-MEMORY REQUEST RECORDER (API INSPECTOR) ---
export interface ApiLogEntry {
  id: string;
  time: string;
  method: string;
  endpoint: string;
  duration: number;
  statusCode: number;
  success: boolean;
  requestPayload?: any;
  requestHeaders?: any;
  responseBody?: any;
}

export const apiLogs: ApiLogEntry[] = [];

export function apiLoggerMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  const start = Date.now();
  const originalSend = res.send;
  let responseBody: any = null;

  // Capture the response body
  res.send = function (body) {
    try {
      responseBody = JSON.parse(body);
    } catch (e) {
      responseBody = body;
    }
    return originalSend.apply(res, arguments as any);
  };

  res.on('finish', () => {
    const url = req.originalUrl || req.url;
    // Avoid logging debug logs or static assets to prevent noise
    if (url.includes('/api/debug/logs') || url.includes('/assets/') || url.includes('vite')) return;

    const duration = Date.now() - start;
    const logEntry: ApiLogEntry = {
      id: `api-log-${Math.random().toString(36).slice(2, 10)}`,
      time: new Date().toISOString(),
      method: req.method,
      endpoint: url,
      duration,
      statusCode: res.statusCode,
      success: res.statusCode >= 200 && res.statusCode < 400,
      requestPayload: req.body,
      requestHeaders: req.headers,
      responseBody
    };

    apiLogs.unshift(logEntry);
    if (apiLogs.length > 100) {
      apiLogs.pop();
    }
  });

  next();
}

// Apply protection to all debug endpoints in this router
debugRouter.use(requireDebug);

// 1. Database Verification Endpoint
debugRouter.get('/database/verify', async (req, res) => {
  try {
    const isProd = process.env.NODE_ENV === 'production';
    const dbStatus = await getDbStatus();
    
    // Row counts
    const tables = ['companies', 'leads', 'conversations', 'messages', 'products', 'customer_orders', 'webhook_audit_logs'];
    const rowCounts: Record<string, number> = {};
    
    for (const table of tables) {
      try {
        const countRes = await query(`SELECT COUNT(*) AS count FROM ${table}`);
        const countVal = countRes.rows[0].count !== undefined ? countRes.rows[0].count : countRes.rows[0]['COUNT(*)'];
        rowCounts[table] = parseInt(countVal || 0, 10);
      } catch (err) {
        rowCounts[table] = 0;
      }
    }
    
    // Parse host and dbName from connection URL
    let host = 'localhost';
    let databaseName = 'whatsapp_crm';
    try {
      const dbUrl = process.env.DATABASE_URL || '';
      if (dbUrl) {
        const cleanUrl = dbUrl.replace('mysql://', '');
        const hostPart = cleanUrl.split('@')[1] || cleanUrl;
        host = hostPart.split('/')[0] || 'localhost';
        const dbPart = hostPart.split('/')[1] || 'whatsapp_crm';
        databaseName = dbPart.split('?')[0] || 'whatsapp_crm';
      }
    } catch (e) {}

    res.json({
      provider: dbStatus.database === 'fallback' ? 'Memory Fallback' : 'MySQL',
      connectionStatus: dbStatus.connected ? 'Connected' : 'Disconnected',
      databaseName,
      connectedHost: host,
      currentMode: isProd ? 'production' : 'development',
      rowCounts
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. MSG91 Gateway Health / Metadata Endpoint
debugRouter.get('/msg91/health', async (req, res) => {
  try {
    const authKey = process.env.MSG91_AUTH_KEY || '';
    const senderId = process.env.MSG91_SENDER_ID || '';
    const appUrl = process.env.APP_URL || 'https://ais-dev.run.app';
    const webhookUrl = `${appUrl}/api/webhooks/msg91`;
    
    res.json({
      endpoint: 'https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/',
      senderId: senderId ? `${senderId.substring(0, Math.min(3, senderId.length))}***` : 'MISSING',
      authKeyLoaded: authKey ? `${authKey.substring(0, 4)}... (length: ${authKey.length})` : 'MISSING',
      webhookUrl,
      environment: process.env.NODE_ENV || 'development',
      isConfigured: !!authKey && !!senderId
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Webhook Audit Logs Endpoint
debugRouter.get('/webhooks/audit-logs', async (req, res) => {
  try {
    const logs = await WebhookAuditLogsRepository.getAll();
    res.json(logs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4. MSG91 Dispatch Test Endpoint
debugRouter.post('/msg91/test-dispatch', async (req, res) => {
  try {
    const { phone, content, type, template_id, variables } = req.body;
    
    const authKey = process.env.MSG91_AUTH_KEY || '';
    const senderId = process.env.MSG91_SENDER_ID || '';
    const url = 'https://control.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/';

    if (!phone) {
      return res.status(400).json({ error: "Recipient phone number is required" });
    }

    const cleanPhone = phone.replace(/\D/g, '');
    let payload: any = {};

    if (type === 'template') {
      const parameters = (variables || []).map((v: string) => ({
        type: 'text',
        text: v
      }));
      payload = {
        integrated_number: senderId,
        recipient_number: cleanPhone,
        content_type: 'template',
        payload: {
          messaging_product: 'whatsapp',
          to: cleanPhone,
          type: 'template',
          template: {
            name: template_id || 'test_template',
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
    } else {
      payload = {
        integrated_number: senderId,
        recipient_number: cleanPhone,
        content_type: 'text',
        text: content || 'Hello from WhatsApp CRM CRM Operator Desk Diagnostics!'
      };
    }

    const headers = {
      'Content-Type': 'application/json',
      'authkey': authKey
    };

    let httpResponseCode = 0;
    let responseBody = '';
    let reachedMsg91 = false;
    let msg91Accepted = false;
    let errorDetail = '';

    const startTime = Date.now();
    if (process.env.NODE_ENV === 'development') {
      const maskedAuthKey = authKey 
        ? `${authKey.substring(0, Math.min(6, authKey.length))}********************` 
        : 'MISSING';
      console.log(`
======================================================================
[MSG91 OUTBOUND INITIATION - DIAGNOSTICS]
----------------------------------------------------------------------
- Timestamp:         ${new Date().toISOString()}
- Trigger Source:    Production Diagnostics Testing Panel
- Endpoint URL:      ${url}
- HTTP Method:       POST
- Integrated Number: ${senderId}
- Recipient Number:  ${cleanPhone}
${type === 'template' ? `- Template Name:     ${template_id}\n` : ''}- Masked AuthKey:    ${maskedAuthKey}
- Complete JSON Payload:
${JSON.stringify(payload, null, 2)}
======================================================================
`);
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payload)
      });
      reachedMsg91 = true;
      httpResponseCode = response.status;
      responseBody = await response.text();

      if (response.ok) {
        msg91Accepted = true;
      }
    } catch (fetchErr: any) {
      errorDetail = fetchErr.message || String(fetchErr);
    }

    let parsedResponseBody = null;
    try {
      if (responseBody) parsedResponseBody = JSON.parse(responseBody);
    } catch (pErr) {
      parsedResponseBody = responseBody;
    }

    if (process.env.NODE_ENV === 'development') {
      console.log(`
======================================================================
[MSG91 OUTBOUND RESPONSE - DIAGNOSTICS]
----------------------------------------------------------------------
- Timestamp:         ${new Date().toISOString()}
- HTTP Status:       ${httpResponseCode || 'FETCH_ERROR'}
- Execution Time:    ${Date.now() - startTime} ms
${errorDetail ? `- Exception:         ${errorDetail}\n` : ''}- Complete Response Body:
${JSON.stringify(parsedResponseBody || responseBody, null, 2)}
======================================================================
`);
    }

    res.json({
      endpoint: url,
      method: 'POST',
      requestHeaders: {
        'Content-Type': 'application/json',
        'authkey': authKey ? `${authKey.substring(0, 4)}... (length: ${authKey.length})` : 'MISSING'
      },
      requestPayload: payload,
      httpResponseCode,
      responseBody: parsedResponseBody,
      reachedMsg91,
      msg91Accepted,
      errorDetail,
      authKeyConfigured: !!authKey,
      senderIdConfigured: !!senderId
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. API Inspector logs endpoint
debugRouter.get('/debug/logs', async (req, res) => {
  res.json(apiLogs);
});

export default debugRouter;
