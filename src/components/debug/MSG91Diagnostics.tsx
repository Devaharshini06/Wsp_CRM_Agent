import React, { useState, useEffect } from 'react';
import { Play, RotateCw, AlertTriangle, CheckCircle, Database, ShieldAlert, FileText, Send, BarChart3, Clock, Terminal, Activity, Check } from 'lucide-react';

interface AuditLog {
  id: string;
  recipient_id: string;
  message_type: string;
  payload: any;
  crm_update_result: string;
  timestamp: string;
}

interface DbStatus {
  provider: string;
  connectionStatus: string;
  databaseName: string;
  connectedHost: string;
  currentMode: string;
  rowCounts: Record<string, number>;
}

interface Msg91Status {
  endpoint: string;
  senderId: string;
  authKeyLoaded: string;
  webhookUrl: string;
  environment: string;
  isConfigured: boolean;
}

interface ApiLogEntry {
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

export default function MSG91Diagnostics() {
  const [activeSubView, setActiveSubView] = useState<'overview' | 'api_inspector' | 'webhooks'>('overview');
  
  // States
  const [phone, setPhone] = useState('');
  const [content, setContent] = useState('Hello from Apex Landholdings CRM Operator Desk Diagnostics!');
  const [type, setType] = useState<'text' | 'template'>('text');
  const [templateId, setTemplateId] = useState('site_visit_reminder');
  const [variablesText, setVariablesText] = useState('Richard, Corner Plot Block A, 11:30 AM');
  
  // Async states
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null);
  const [msg91Status, setMsg91Status] = useState<Msg91Status | null>(null);
  const [apiLogs, setApiLogs] = useState<ApiLogEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  const [isDbLoading, setIsDbLoading] = useState(false);
  const [isMsg91Loading, setIsMsg91Loading] = useState(false);
  const [isLogsLoading, setIsLogsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  
  const [testResult, setTestResult] = useState<any>(null);
  const [activeLogJsonId, setActiveLogJsonId] = useState<string | null>(null);
  const [activeApiLogId, setActiveApiLogId] = useState<string | null>(null);

  // Fetch Database Status
  const fetchDbStatus = async () => {
    setIsDbLoading(true);
    try {
      const res = await fetch('/api/database/verify');
      if (res.ok) {
        const data = await res.json();
        setDbStatus(data);
      }
    } catch (err) {
      console.error('Failed to verify database status', err);
    } finally {
      setIsDbLoading(false);
    }
  };

  // Fetch MSG91 Status
  const fetchMsg91Status = async () => {
    setIsMsg91Loading(true);
    try {
      const res = await fetch('/api/msg91/health');
      if (res.ok) {
        const data = await res.json();
        setMsg91Status(data);
      }
    } catch (err) {
      console.error('Failed to verify MSG91 status', err);
    } finally {
      setIsMsg91Loading(false);
    }
  };

  // Fetch API inspector logs
  const fetchApiLogs = async () => {
    setIsLogsLoading(true);
    try {
      const res = await fetch('/api/debug/logs');
      if (res.ok) {
        const data = await res.json();
        setApiLogs(data);
      }
    } catch (err) {
      console.error('Failed to fetch api inspector logs', err);
    } finally {
      setIsLogsLoading(false);
    }
  };

  // Fetch Webhook Audit Logs
  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/webhooks/audit-logs');
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data);
      }
    } catch (err) {
      console.error('Failed to fetch webhook audit logs', err);
    }
  };

  // Hydrate all data at once
  const hydrateAll = () => {
    fetchDbStatus();
    fetchMsg91Status();
    fetchApiLogs();
    fetchAuditLogs();
  };

  useEffect(() => {
    hydrateAll();
    // Poll every 5 seconds for webhooks and api logs during active debugging session
    const interval = setInterval(() => {
      fetchApiLogs();
      fetchAuditLogs();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const triggerTestDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone) {
      alert('Recipient phone number is required.');
      return;
    }

    // Double explicit confirmation before sending real WhatsApp outbound
    const confirmSend = window.confirm(`CONFIRM TRANSMISSION:\nYou are about to send a real WhatsApp text/template message to ${phone}. This will incur normal charges and deliver real content through the MSG91 production gateway.\n\nAre you sure you want to proceed?`);
    if (!confirmSend) {
      return;
    }

    setIsSending(true);
    setTestResult(null);

    const variables = variablesText.split(',').map(v => v.trim()).filter(Boolean);

    try {
      const response = await fetch('/api/msg91/test-dispatch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone,
          content,
          type,
          template_id: templateId,
          variables
        })
      });

      if (response.ok) {
        const data = await response.json();
        setTestResult(data);
        alert('Transmission Request Executed! Check dispatch details pane below.');
      } else {
        const errText = await response.text();
        setTestResult({
          error: `HTTP Error ${response.status}: ${errText}`,
          reachedMsg91: false,
          msg91Accepted: false
        });
      }
    } catch (err: any) {
      setTestResult({
        error: err.message || String(err),
        reachedMsg91: false,
        msg91Accepted: false
      });
    } finally {
      setIsSending(false);
      fetchApiLogs();
      fetchAuditLogs();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 space-y-8 select-text" id="production-diagnostics-desk">
      
      {/* Top Banner Control Header */}
      <div className="p-6 bg-zinc-950 rounded-2xl border border-zinc-900 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-transparent pointer-events-none"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 font-mono">Central Developer Portal</span>
          </div>
          <h2 className="text-xl font-black font-sans text-white tracking-tight mt-1">
            Production Gateway & Database Diagnostics
          </h2>
          <p className="text-zinc-400 text-xs mt-1 max-w-2xl leading-relaxed">
            Real-time server monitors, gated transactional ledger checks, database row verifiers, and live outbound WhatsApp dispatch operators. Securely isolated from end-customers.
          </p>
        </div>
        <div className="flex items-center gap-3 relative z-10 self-start md:self-auto">
          <button
            onClick={hydrateAll}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-zinc-100 hover:bg-zinc-800 rounded-xl text-xs font-bold transition select-none border border-zinc-800"
          >
            <RotateCw size={13} className={isDbLoading || isMsg91Loading || isLogsLoading ? 'animate-spin' : ''} />
            <span>Verify Environment</span>
          </button>
        </div>
      </div>

      {/* Internal Diagnostics Navigation Tabs */}
      <div className="flex border-b border-zinc-200">
        <button
          onClick={() => setActiveSubView('overview')}
          className={`px-4 py-3 text-xs font-black border-b-2 transition-all flex items-center gap-2 cursor-pointer uppercase tracking-wider ${
            activeSubView === 'overview'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10'
              : 'border-transparent text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Database size={14} />
          <span>Gateway & Database Overview</span>
        </button>
        <button
          onClick={() => setActiveSubView('api_inspector')}
          className={`px-4 py-3 text-xs font-black border-b-2 transition-all flex items-center gap-2 cursor-pointer uppercase tracking-wider ${
            activeSubView === 'api_inspector'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10'
              : 'border-transparent text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Terminal size={14} />
          <span>API Inspector ({apiLogs.length})</span>
        </button>
        <button
          onClick={() => setActiveSubView('webhooks')}
          className={`px-4 py-3 text-xs font-black border-b-2 transition-all flex items-center gap-2 cursor-pointer uppercase tracking-wider ${
            activeSubView === 'webhooks'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10'
              : 'border-transparent text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Activity size={14} />
          <span>Webhook Audit Monitor ({auditLogs.length})</span>
        </button>
      </div>

      {/* View Content Switcher */}
      {activeSubView === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Database Status & Verification (7 cols) */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* Database Inspector Card */}
            <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-zinc-150 pb-4">
                <div>
                  <h3 className="text-sm font-black font-sans text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                    <Database size={15} className="text-emerald-600" />
                    <span>Database Diagnostics</span>
                  </h3>
                  <p className="text-zinc-500 text-[11px] mt-0.5">
                    Live telemetry from MySQL connection pools. Ensure real-time schema consistency.
                  </p>
                </div>
                <button
                  onClick={fetchDbStatus}
                  disabled={isDbLoading}
                  className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-lg border border-zinc-200 transition"
                >
                  {isDbLoading ? 'Verifying...' : 'Verify Database'}
                </button>
              </div>

              {dbStatus ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left Parameter Panel */}
                  <div className="space-y-4 text-xs font-sans">
                    <div className="bg-zinc-50 p-4 border border-zinc-200 rounded-xl space-y-2">
                      <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">System Metadata</span>
                      <div className="flex justify-between py-1 border-b border-zinc-100 font-medium">
                        <span className="text-zinc-500">Provider Mode:</span>
                        <span className="text-zinc-900 font-bold">{dbStatus.provider}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-zinc-100 font-medium">
                        <span className="text-zinc-500">Telemetry Status:</span>
                        <span className={`font-black ${dbStatus.connectionStatus === 'Connected' ? 'text-emerald-600' : 'text-red-600'}`}>
                          {dbStatus.connectionStatus}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-zinc-100 font-medium">
                        <span className="text-zinc-500">Connected Host:</span>
                        <span className="text-zinc-900 font-mono text-[10px] font-bold">{dbStatus.connectedHost}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-zinc-100 font-medium">
                        <span className="text-zinc-500">Database Name:</span>
                        <span className="text-zinc-900 font-mono text-[10px] font-bold">{dbStatus.databaseName}</span>
                      </div>
                      <div className="flex justify-between py-1 font-medium">
                        <span className="text-zinc-500">Environment:</span>
                        <span className="text-zinc-900 font-bold capitalize">{dbStatus.currentMode}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Row Counts Panel */}
                  <div className="bg-zinc-50 p-4 border border-zinc-200 rounded-xl space-y-2">
                    <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Live SQL Row Counts</span>
                    <div className="space-y-1 max-h-[170px] overflow-y-auto pr-1">
                      {Object.entries(dbStatus.rowCounts).map(([table, count]) => (
                        <div key={table} className="flex justify-between py-1 border-b border-zinc-150 font-mono text-[11px] font-medium last:border-0 text-zinc-700">
                          <span className="text-zinc-500 font-sans">{table}:</span>
                          <span className="text-zinc-900 font-bold">{count.toLocaleString()} rows</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-400 italic text-xs">
                  Telemetry parameters unverified. Hit Verify Database to inspect live table state.
                </div>
              )}
            </div>

            {/* MSG91 Configuration Panel */}
            <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-zinc-150 pb-4">
                <div>
                  <h3 className="text-sm font-black font-sans text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                    <Send size={15} className="text-emerald-600" />
                    <span>MSG91 Outbound Credentials</span>
                  </h3>
                  <p className="text-zinc-500 text-[11px] mt-0.5">
                    Credentials and endpoints loaded inside server process variables. Never exposed to browsers.
                  </p>
                </div>
                <button
                  onClick={fetchMsg91Status}
                  disabled={isMsg91Loading}
                  className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-lg border border-zinc-200 transition"
                >
                  {isMsg91Loading ? 'Verifying...' : 'Verify MSG91'}
                </button>
              </div>

              {msg91Status ? (
                <div className="bg-zinc-50 p-4 border border-zinc-200 rounded-xl text-xs font-sans space-y-2.5 select-text">
                  <div className="flex justify-between py-1.5 border-b border-zinc-150 font-medium">
                    <span className="text-zinc-500">Gateway Target URL:</span>
                    <span className="text-zinc-900 font-mono text-[10.5px] font-bold text-right truncate max-w-sm">{msg91Status.endpoint}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-150 font-medium">
                    <span className="text-zinc-500">Sender ID / Mask:</span>
                    <span className="text-zinc-900 font-mono text-right font-bold">{msg91Status.senderId}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-150 font-medium">
                    <span className="text-zinc-500">Auth Key Loaded Check:</span>
                    <span className="text-zinc-900 font-mono text-right font-bold text-zinc-800">{msg91Status.authKeyLoaded}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-150 font-medium">
                    <span className="text-zinc-500">Ingress Webhook Listener:</span>
                    <span className="text-emerald-700 font-mono font-bold text-right truncate max-w-sm">{msg91Status.webhookUrl}</span>
                  </div>
                  <div className="flex justify-between py-1.5 font-medium">
                    <span className="text-zinc-500">Active Environment:</span>
                    <span className="text-zinc-900 font-bold capitalize">{msg91Status.environment}</span>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-400 italic text-xs">
                  Gateway credential trace unverified. Click Verify MSG91.
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Outbound Dispatch & Connection Test form (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl shadow-xs p-6 space-y-6 self-start">
            <div className="border-b border-zinc-150 pb-4">
              <h3 className="text-sm font-black font-sans text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                <Send size={15} className="text-emerald-600" />
                <span>Transmit Connection Test</span>
              </h3>
              <p className="text-zinc-500 text-[11px] mt-0.5">
                Dispatch an actual live SMS or Meta WhatsApp template through MSG91 servers.
              </p>
            </div>

            <form onSubmit={triggerTestDispatch} className="space-y-4 text-xs font-medium">
              <div>
                <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5">
                  Recipient Phone Number (Must confirm next) *
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="e.g. +917396307111"
                  className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono text-zinc-950 bg-zinc-50 font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5">
                  Outbound Format
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('text')}
                    className={`py-1.5 text-xs font-bold rounded-lg transition-all border ${
                      type === 'text'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                    }`}
                  >
                    Plain Content Body
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('template')}
                    className={`py-1.5 text-xs font-bold rounded-lg transition-all border ${
                      type === 'template'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-600 hover:bg-zinc-100'
                    }`}
                  >
                    Meta Template Code
                  </button>
                </div>
              </div>

              {type === 'text' ? (
                <div>
                  <label className="block text-[11px] font-bold text-zinc-600 uppercase tracking-wider mb-1.5">
                    Plain Text Message
                  </label>
                  <textarea
                    value={content}
                    onChange={e => setContent(e.target.value)}
                    placeholder="Enter WhatsApp text message..."
                    rows={3}
                    className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-zinc-950 bg-zinc-50 leading-relaxed font-sans"
                  />
                </div>
              ) : (
                <div className="space-y-4 bg-zinc-50 p-3.5 border border-zinc-200 rounded-xl">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-600 uppercase mb-1">
                      Template ID
                    </label>
                    <input
                      type="text"
                      value={templateId}
                      onChange={e => setTemplateId(e.target.value)}
                      placeholder="e.g. site_visit_reminder"
                      className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-zinc-950 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-600 uppercase mb-1">
                      Body Variables (Comma-Separated)
                    </label>
                    <input
                      type="text"
                      value={variablesText}
                      onChange={e => setVariablesText(e.target.value)}
                      placeholder="e.g. Value 1, Value 2"
                      className="w-full px-2.5 py-1.5 text-xs border border-zinc-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 text-zinc-950"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isSending}
                className="w-full py-2.5 text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-zinc-300 rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all"
              >
                <Play size={14} className={isSending ? 'animate-spin' : ''} />
                <span>{isSending ? 'Transmitting Gateway Feed...' : 'Send Test WhatsApp'}</span>
              </button>
            </form>

            {/* Test Results Inspection Box */}
            {testResult && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3 font-mono text-[10px] leading-relaxed text-zinc-300 select-text overflow-x-auto max-h-[300px]">
                <div className="flex items-center gap-1.5 font-sans border-b border-zinc-800 pb-2">
                  {testResult.msg91Accepted ? (
                    <CheckCircle size={15} className="text-emerald-500 shrink-0" />
                  ) : (
                    <AlertTriangle size={15} className="text-amber-500 shrink-0" />
                  )}
                  <span className="font-black uppercase tracking-wider text-white text-xs">
                    {testResult.msg91Accepted ? 'MSG91 Dispatch Success' : 'MSG91 Dispatch Rejected'}
                  </span>
                </div>

                <div className="space-y-1 text-zinc-400">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">HTTP Status:</span>
                    <span className={testResult.httpResponseCode === 200 ? 'text-emerald-400' : 'text-amber-400'}>
                      {testResult.httpResponseCode || 'Connection error'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Reached MSG91:</span>
                    <span>{testResult.reachedMsg91 ? 'Yes' : 'No'}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-zinc-500 block">Response JSON:</span>
                  <pre className="bg-black/40 text-zinc-300 p-2 rounded text-[9.5px] overflow-x-auto">
                    {JSON.stringify(testResult.responseBody || testResult.errorDetail || 'Empty response', null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* View Content: API Inspector (Last 100 Logs) */}
      {activeSubView === 'api_inspector' && (
        <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-150 pb-4">
            <div>
              <h3 className="text-sm font-black font-sans text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                <Terminal size={15} className="text-emerald-600" />
                <span>API Traffic Inspector (Chronological Log)</span>
              </h3>
              <p className="text-zinc-500 text-[11px] mt-0.5">
                Displays the last 100 Express HTTP requests passing through our gateway. Includes duration, headers, payloads, and response bodies.
              </p>
            </div>
            <button
              onClick={fetchApiLogs}
              disabled={isLogsLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-lg border border-zinc-200 transition"
            >
              <RotateCw size={11} className={isLogsLoading ? 'animate-spin' : ''} />
              <span>Refresh Logs</span>
            </button>
          </div>

          {apiLogs.length === 0 ? (
            <div className="p-12 text-center text-zinc-400 italic text-xs border border-zinc-200 rounded-xl bg-zinc-50">
              No API request events logged yet. Interact with the application to generate traffic.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Traffic List Panel (5 cols) */}
              <div className="lg:col-span-5 border border-zinc-200 rounded-xl overflow-hidden max-h-[500px] overflow-y-auto divide-y divide-zinc-200">
                {apiLogs.map(log => {
                  const isGet = log.method === 'GET';
                  const isPost = log.method === 'POST';
                  const isDelete = log.method === 'DELETE';
                  
                  return (
                    <div
                      key={log.id}
                      onClick={() => setActiveApiLogId(activeApiLogId === log.id ? null : log.id)}
                      className={`p-3.5 space-y-1.5 cursor-pointer text-xs transition leading-normal select-none ${
                        activeApiLogId === log.id ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-mono">
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase ${
                            isGet ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            isPost ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            isDelete ? 'bg-red-50 text-red-700 border border-red-200' :
                            'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {log.method}
                          </span>
                          <span className="font-bold text-zinc-900 truncate max-w-[150px]">{log.endpoint.split('?')[0]}</span>
                        </div>
                        <span className={`text-[9.5px] font-bold font-mono px-1.5 py-0.2 rounded ${
                          log.success ? 'bg-emerald-100/60 text-emerald-800' : 'bg-red-100/60 text-red-800'
                        }`}>
                          {log.statusCode}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center text-[10px] text-zinc-455 text-zinc-500 font-mono">
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          <span>{log.duration}ms</span>
                        </span>
                        <span>{new Date(log.time).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Traffic Inspector Detail Panel (7 cols) */}
              <div className="lg:col-span-7 bg-zinc-50 border border-zinc-200 rounded-xl p-5 space-y-4 max-h-[500px] overflow-y-auto">
                {activeApiLogId && apiLogs.find(l => l.id === activeApiLogId) ? (() => {
                  const activeLog = apiLogs.find(l => l.id === activeApiLogId)!;
                  return (
                    <div className="space-y-4 font-mono text-[10.5px]">
                      <div className="border-b border-zinc-200 pb-3 font-sans">
                        <h4 className="text-xs font-black uppercase tracking-wider text-zinc-900">HTTP Frame Payload Details</h4>
                        <p className="text-[10px] text-zinc-500 font-mono mt-0.5">{activeLog.id} • {new Date(activeLog.time).toLocaleString()}</p>
                      </div>

                      <div className="space-y-1 font-mono">
                        <div className="flex justify-between border-b border-zinc-200/60 py-1">
                          <span className="text-zinc-450 text-zinc-400">Endpoint URL:</span>
                          <span className="text-zinc-900 font-bold">{activeLog.endpoint}</span>
                        </div>
                        <div className="flex justify-between border-b border-zinc-200/60 py-1">
                          <span className="text-zinc-450 text-zinc-400">Latency:</span>
                          <span className="text-emerald-700 font-bold">{activeLog.duration} ms</span>
                        </div>
                        <div className="flex justify-between border-b border-zinc-200/60 py-1">
                          <span className="text-zinc-450 text-zinc-400">Method:</span>
                          <span className="text-zinc-900 font-black">{activeLog.method}</span>
                        </div>
                        <div className="flex justify-between border-b border-zinc-200/60 py-1">
                          <span className="text-zinc-455 text-zinc-400">Response Code:</span>
                          <span className={activeLog.success ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>{activeLog.statusCode}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-zinc-500 font-sans font-bold text-[10px] uppercase block">Request Headers:</span>
                        <pre className="bg-zinc-900 text-zinc-300 p-3 rounded-lg text-[10px] overflow-x-auto leading-normal">
                          {JSON.stringify(activeLog.requestHeaders, null, 2)}
                        </pre>
                      </div>

                      {activeLog.requestPayload && Object.keys(activeLog.requestPayload).length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-zinc-500 font-sans font-bold text-[10px] uppercase block">Request Body Payload:</span>
                          <pre className="bg-zinc-900 text-zinc-300 p-3 rounded-lg text-[10px] overflow-x-auto leading-normal">
                            {JSON.stringify(activeLog.requestPayload, null, 2)}
                          </pre>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <span className="text-zinc-500 font-sans font-bold text-[10px] uppercase block">Response JSON Body:</span>
                        <pre className="bg-zinc-900 text-zinc-300 p-3 rounded-lg text-[10px] overflow-x-auto leading-normal">
                          {JSON.stringify(activeLog.responseBody || 'No body content returned.', null, 2)}
                        </pre>
                      </div>
                    </div>
                  );
                })() : (
                  <div className="h-full flex items-center justify-center text-center text-zinc-400 italic text-xs py-16">
                    Select a traffic log from the left index list to inspect its packet headers, timing, and payloads.
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      )}

      {/* View Content: Webhook Audit logs list */}
      {activeSubView === 'webhooks' && (
        <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-150 pb-4">
            <div>
              <h3 className="text-sm font-black font-sans text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                <Activity size={15} className="text-emerald-600" />
                <span>Webhook Audit Logs & Bot Action Trace</span>
              </h3>
              <p className="text-zinc-500 text-[11px] mt-0.5">
                Real-time monitor tracking incoming MSG91 webhook payloads, parsed user interactions, chatbot replies, and automatic CRM pipeline modifications.
              </p>
            </div>
            <button
              onClick={fetchAuditLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-[10px] font-bold rounded-lg border border-zinc-200 transition"
            >
              <RotateCw size={11} />
              <span>Refresh Audits</span>
            </button>
          </div>

          <div className="overflow-hidden border border-zinc-200 rounded-xl max-h-[600px] overflow-y-auto">
            {auditLogs.length === 0 ? (
              <div className="p-12 text-center text-zinc-400 italic text-xs leading-normal bg-zinc-50">
                No webhooks received by the CRM webhook endpoint yet.<br />
                <span className="text-[10px] font-normal not-italic text-zinc-500 mt-1 block">
                  Incoming WhatsApp text messages, interactive replies, or status checks will be audited here in real-time.
                </span>
              </div>
            ) : (
              <div className="divide-y divide-zinc-200">
                {auditLogs.map(log => {
                  const isStatus = log.message_type.startsWith('status_');
                  return (
                    <div key={log.id} className="p-4 space-y-2 hover:bg-zinc-50/50 transition leading-normal select-text">
                      <div className="flex items-center justify-between text-xs gap-3">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                            isStatus
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}>
                            {log.message_type}
                          </span>
                          <span className="font-mono text-zinc-900 font-bold text-xs">
                            {log.recipient_id}
                          </span>
                        </div>
                        <span className="text-zinc-400 font-mono text-[10px]">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>

                      <div className="text-[11px] text-zinc-700 bg-zinc-50 border border-zinc-100 rounded-lg p-2.5 leading-relaxed font-sans">
                        <strong className="text-zinc-900">CRM & Bot Reaction: </strong>
                        {log.crm_update_result}
                      </div>

                      <div className="flex justify-between items-center pt-1 font-mono text-[10px]">
                        <button
                          onClick={() => setActiveLogJsonId(activeLogJsonId === log.id ? null : log.id)}
                          className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-755 hover:text-emerald-700 uppercase tracking-wider font-sans cursor-pointer"
                        >
                          <FileText size={12} />
                          <span>{activeLogJsonId === log.id ? 'Hide Raw Webhook Payload' : 'Inspect Raw Hook JSON'}</span>
                        </button>
                        <span className="text-[9px] text-zinc-400">ID: {log.id}</span>
                      </div>

                      {activeLogJsonId === log.id && (
                        <div className="mt-2 text-[10px] font-mono leading-normal bg-zinc-950 text-zinc-300 p-3 rounded-lg overflow-x-auto max-h-52 select-text">
                          <pre>{JSON.stringify(log.payload, null, 2)}</pre>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
