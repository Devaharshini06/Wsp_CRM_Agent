# MSG91 WhatsApp Integration & Testing Guide

This guide details how to connect your real MSG91 account to this application, utilize the decoupled `IChannelProvider` adapter, send automated templates/text, and handle incoming user responses through Webhook integration.

---

## 1. Environment Configurations

Make sure to populate the following secure environment variables in your AI Studio application's **Secrets Panel** (or your local `.env` file):

```env
# 1. Your authentic MSG91 Auth Key 
MSG91_AUTH_KEY="your_msg91_auth_key_here"

# 2. Your WhatsApp Sender ID (or Integrated Number starting with country code, e.g. 919999888877)
MSG91_SENDER_ID="your_msg91_integrated_sender_number"
```

*Note: If these env variables are left empty, the application gracefully falls back to mock transmission logs so development is never blocked.*

---

## 2. Setting up MSG91 Account and Credentials

### Step A: Retrieve MSG91 Auth Key
1. Log into your [MSG91 User Dashboard](https://msg91.com).
2. Navigate to the **Authkey** menu section on the sidebar panel.
3. Generate or copy an active **Authkey** and save it in your Secrets.

### Step B: Setup WhatsApp Channel and Sender ID
1. In MSG91, click on the **WhatsApp** product.
2. Link your WhatsApp Business account (via Meta Embedded Signup).
3. Copy your approved **Integrated Number** (this is your `MSG91_SENDER_ID`, without formatting, e.g., `91XXXXXXXXXX`).

### Step C: Register WhatsApp Templates
1. In MSG91's WhatsApp portal, navigate to the **Templates** tab.
2. Create and submit a transaction template (e.g. `plots_brochure_v1` or `greeting_v2`).
3. Note placeholders parameters (e.g. `{{1}}`, `{{2}}`), which correlate with variables array elements.

---

## 3. Configuring the Inbound Webhook

To handle real-time customer replies, map MSG91's inbound event dispatcher to our API endpoint:

1. Copy your application's public URL (e.g., `https://ais-dev-...asia-southeast1.run.app`).
2. Inside MSG91's WhatsApp portal, go to **Webhook Settings / Webhooks** configuration.
3. Set the Webhook URL to:
   ```text
   https://<YOUR_YOUR_APP_URL>/api/webhooks/msg91
   ```
4. Check the box to listen to **Inbound Messages / Inbound Chats** events.

---

## 4. Operational API Specs & Testing Scenarios

Use terminal client commands or Postman blocks to mock or validate your pipeline flow:

### Test Case A: Simulate Inbound Customer Message (Meta-Webhook JSON format)
Fire a mock raw Meta WhatsApp subscription payload directly to your running webhook endpoint:

```bash
curl -X POST http://localhost:3000/api/webhooks/msg91 \
  -H "Content-Type: application/json" \
  -d '{
    "object": "whatsapp_business_account",
    "entry": [
      {
        "id": "1234567890",
        "changes": [
          {
            "value": {
              "messaging_product": "whatsapp",
              "metadata": {
                "display_phone_number": "1234567890",
                "phone_number_id": "987654321"
              },
              "contacts": [
                {
                  "profile": {
                    "name": "Jane Developer"
                  },
                  "wa_id": "919998887766"
                }
              ],
              "messages": [
                {
                  "from": "919998887766",
                  "id": "wamid.HBgLOTkxOTg4",
                  "timestamp": "1611111111",
                  "text": {
                    "body": "1"
                  },
                  "type": "text"
                }
              ]
            },
            "field": "messages"
          }
        ]
      }
    ]
  }'
```
*Expected Result*: 
* Creates or matches lead "Jane Developer" possessing phone "+919998887766".
* Initiates a conversation segment and adds "Jane Developer" message text `"1"`.
* Triggers an automated bot response since `"1"` triggers **About Apex Landholdings** menu node!

---

### Test Case B: Simulate Inbound Customer Message (Simple Flat JSON format)
For simpler mock integrations, you can also trigger using a flattened JSON payload:

```bash
curl -X POST http://localhost:3000/api/webhooks/msg91 \
  -H "Content-Type: application/json" \
  -d '{
    "sender": "919998887766",
    "sender_name": "Jane Developer",
    "text": "Hello, is any green township visual plot available?"
  }'
```
*Expected Result*:
* Appends inbound customer message stream on the CRM dashboard in real-time.

---

### Test Case C: Outbound Manual Message Sending (CRM Console triggered)
When an agent writes a text reply in the developer operator panel, the application dispatches an outbound raw text message to MSG91's API internally.

Verify using your server console logs:
```text
[MSG91 OUTBOUND] Dispatching text to 919998887766: "Hi, yes! We have multi-generational layout plots on MG Road."
```

---

### Test Case D: Campaign Template Broadcast Engine (Outbound)
To broadcast templates with customized variables via API payload representation:

```bash
curl -X POST http://localhost:3000/api/messages/send-template \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "+919998887766",
    "template_id": "plots_brochure_v1",
    "variables": ["Jane Developer", "MG Road Plot Brochure"]
  }'
```
*Expected Result*:
* Transmits the standard MSG91 payload using variable parameters format.
* Registers the dispatch event in the dashboard activities ledger table.
