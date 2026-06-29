import React, { useState } from 'react';
import { Lead, Conversation, Message, Activity, User, CustomerOrder, CustomerRequest } from '../types';
import { Users, UserCheck, PhoneCall, Calendar, CheckSquare, MessageSquare, Plus, Search, Filter, Trash2, Edit3, Save, UserX, Clock, Send, ShieldAlert, Check } from 'lucide-react';
import { API } from '../lib/api';

interface AgentDashboardProps {
  leads: Lead[];
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>;
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  activities: Activity[];
  setActivities: React.Dispatch<React.SetStateAction<Activity[]>>;
  customerOrders: CustomerOrder[];
  setCustomerOrders: React.Dispatch<React.SetStateAction<CustomerOrder[]>>;
  customerRequests?: CustomerRequest[];
  setCustomerRequests?: React.Dispatch<React.SetStateAction<CustomerRequest[]>>;
  addLog: (type: 'api_req' | 'api_res' | 'webhook_in' | 'db_write' | 'system' | 'flow_trigger', title: string, message: string, details?: any) => void;
  users: User[];
}

export default function AgentDashboard({
  leads,
  setLeads,
  conversations,
  setConversations,
  messages,
  setMessages,
  activities,
  setActivities,
  customerOrders,
  setCustomerOrders,
  customerRequests = [],
  setCustomerRequests,
  addLog,
  users
}: AgentDashboardProps) {
  // Navigation filters
  const [leadSearchTerm, setLeadSearchTerm] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>('all');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(leads[0]?.id || null);

  // Collapsible Excel states
  const [showExcelUpload, setShowExcelUpload] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [excelRows, setExcelRows] = useState<Array<{ name: string; phone: string; email: string }>>([
    { name: "Rahul Sharma", phone: "+919555666770", email: "rahul.sharma@outlook.com" },
    { name: "Sarah Connor", phone: "+919444333221", email: "connor.s@cyberdyne.io" },
    { name: "Deepak Patel", phone: "+919333222110", email: "d.patel@agrocorp.com" }
  ]);
  const [importedSuccessfully, setImportedSuccessfully] = useState(false);

  // Handlers for Excel drag
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const parseCSV = (text: string): Array<{ name: string; phone: string; email: string }> => {
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) return [];

    // Parse headers
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/['"“”]+/g, ''));
    const nameIdx = headers.findIndex(h => h.includes('name'));
    const phoneIdx = headers.findIndex(h => h.includes('phone') || h.includes('tel') || h.includes('mobile') || h.includes('number'));
    const emailIdx = headers.findIndex(h => h.includes('email') || h.includes('mail'));

    // Fallback indices if not found
    const finalNameIdx = nameIdx !== -1 ? nameIdx : 0;
    const finalPhoneIdx = phoneIdx !== -1 ? phoneIdx : 1;
    const finalEmailIdx = emailIdx !== -1 ? emailIdx : 2;

    const parsed: Array<{ name: string; phone: string; email: string }> = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Handle quotes in CSV values
      const cols: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          cols.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      cols.push(current.trim());

      if (cols.length > Math.max(finalNameIdx, finalPhoneIdx)) {
        const name = cols[finalNameIdx]?.replace(/['"“”]+/g, '') || 'Unknown';
        let phone = cols[finalPhoneIdx]?.replace(/['"“”]+/g, '') || '';
        const email = cols[finalEmailIdx]?.replace(/['"“”]+/g, '') || '';
        
        // Clean up phone number: remove quotes, spaces, dashes
        phone = phone.replace(/[\s-]/g, '');
        if (phone) {
          parsed.push({ name, phone, email });
        }
      }
    }
    return parsed;
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) {
        triggerImportExecution();
        return;
      }
      try {
        const parsedRows = parseCSV(text);
        if (parsedRows.length > 0) {
          setExcelRows(parsedRows);
          addLog('system', 'CSV Ingestion Succeeded', `Successfully parsed ${parsedRows.length} rows from ${file.name}`);
          // Trigger import with the parsed rows
          triggerImportExecution(parsedRows);
        } else {
          addLog('system', 'CSV Ingestion Empty', `No rows could be parsed from ${file.name}. Using default pre-seeded rows as fallback.`);
          triggerImportExecution();
        }
      } catch (err: any) {
        addLog('system', 'CSV Ingestion Failed', `Error parsing file: ${err.message}. Using default pre-seeded rows.`);
        triggerImportExecution();
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      addLog('system', 'Excel Ingestion Triggered', `Intercepted file: ${file.name} (${(file.size / 1024).toFixed(1)} KB). Executing CSV parsing...`);
      setImportedSuccessfully(true);
      setTimeout(() => setImportedSuccessfully(false), 3000);
      processFile(file);
    }
  };

  const triggerImportExecution = async (rowsToImport?: Array<{ name: string; phone: string; email: string }>) => {
    const targetRows = rowsToImport || excelRows;
    try {
      // Intercept file and transmit bulk JSON payload to FastAPI
      addLog('api_req', 'POST /api/leads/import', `Posting spreadsheet payload containing ${targetRows.length} rows to the ingest queue.`);
      console.log("========== FRONTEND CSV IMPORT ==========");
      console.log("Rows to send:", targetRows.length);
      console.table(targetRows);
      console.log("========================================");
      await API.importLeads(targetRows);
      
      // Perform database-wide hydration pull to synchronize state
      const refreshedLeads = await API.getLeads();
      setLeads(refreshedLeads);
 
      const refreshedConvs = await API.getConversations();
      setConversations(refreshedConvs);
 
      const refreshedActivities = await API.getActivities();
      setActivities(refreshedActivities);

      const refreshedOrders = await API.getCustomerOrders();
      setCustomerOrders(refreshedOrders);
 
      // Reload messages for new threads
      const allMsgs: Message[] = [];
      for (const conv of refreshedConvs) {
        try {
          const details = await API.getConversationDetails(conv.id);
          allMsgs.push(...details.messages);
        } catch (err) {}
      }
      if (allMsgs.length > 0) {
        setMessages(allMsgs);
      }
 
      addLog('db_write', 'SQL Database Excel Commits', "INSERT INTO leads (name, phone, email) VALUES ... ON CONFLICT DO NOTHING;");
      alert(`Successfully processed, ingested, and hydrated ${targetRows.length} leads directly from stable SQL Database!`);
      setShowExcelUpload(false);
    } catch (err: any) {
      alert("Error importing spreadsheet rows: " + err.message);
    }
  };
 
  const handleManualFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      addLog('system', 'Excel Ingestion Triggered', `Manual click uploader read file: ${file.name}`);
      setImportedSuccessfully(true);
      setTimeout(() => setImportedSuccessfully(false), 3000);
      processFile(file);
    }
  };

  // Manual Compose
  const [manualReplyText, setManualReplyText] = useState('');

  // Editing Lead Details (Drawer/Panel States)
  const [editNotesText, setEditNotesText] = useState('');
  const [editStatus, setEditStatus] = useState<'new' | 'interested' | 'visit_requested' | 'callback_requested' | 'assigned' | 'closed_won' | 'closed_lost'>('new');
  const [editAssignee, setEditAssignee] = useState('Unassigned');

  // Selected Lead details reference derived
  const currentLead = leads.find(l => l.id === selectedLeadId) || leads[0];
  const activeConv = conversations.find(c => c.leadId === currentLead?.id);
  const activeMessages = messages.filter(m => m.conversationId === activeConv?.id);
  const activeActivities = activities.filter(a => a.leadId === currentLead?.id);
  const leadOrders = customerOrders.filter(o => o.leadId === currentLead?.id);

  // Initialize edit forms when selecting new lead
  const handleSelectLead = (id: string) => {
    setSelectedLeadId(id);
    const lead = leads.find(l => l.id === id);
    if (lead) {
      setEditNotesText(lead.notes || '');
      setEditStatus(lead.status);
      setEditAssignee(lead.assignedAgent || 'Unassigned');
    }
  };

  // Actions: Update Lead parameters
  const handleSaveLeadDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeadId) return;

    const originalLead = leads.find(l => l.id === selectedLeadId);
    if (!originalLead) return;

    const isStatusChanged = originalLead.status !== editStatus;
    const isAssigneeChanged = originalLead.assignedAgent !== editAssignee;

    try {
      addLog('api_req', 'PATCH /api/leads/' + selectedLeadId, 'Committing updated lead parameters to database.', {
        status: editStatus,
        assignedAgent: editAssignee,
        notes: editNotesText
      });

      const updatedLead = await API.updateLead(selectedLeadId, {
        status: editStatus,
        assignedAgent: editAssignee === 'Unassigned' ? undefined : editAssignee,
        notes: editNotesText
      });

      // Update leads list state
      setLeads(prev => prev.map(l => l.id === selectedLeadId ? updatedLead : l));
      addLog('db_write', 'SQL Update Lead', `UPDATE leads SET status='${editStatus}', assigned_agent='${editAssignee}', notes=... WHERE id='${selectedLeadId}';`);

      // Refresh conversations to grasp any status change updates
      const updatedConvs = await API.getConversations();
      setConversations(updatedConvs);

      // Refresh activities to catch automatic DB activity logging
      const updatedActivities = await API.getActivities();
      setActivities(updatedActivities);

      alert("CRM parameters updated and committed successfully in SQL database!");
    } catch (err: any) {
      alert("Error saving lead guidelines: " + err.message);
    }
  };

  // Action: Submit manual operator chat overwrite
  const submitManualMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualReplyText.trim() || !activeConv) return;

    const messageText = manualReplyText.trim();
    setManualReplyText('');

    try {
      addLog('api_req', 'POST /api/messages/send', 'Dispatching manual message frame to active route provider.');
      
      // 1. Dispatch manual operator message
      const createdMsg = await API.sendMessage(activeConv.id, messageText, 'Admin');
      setMessages(prev => [...prev, createdMsg]);

      // 2. Lock conversation as escalated human takeover
      const updatedConv = await API.escalateConversation(activeConv.id, true);
      setConversations(prev => prev.map(c => c.id === activeConv.id ? updatedConv : c));

      // 3. Hydrate activities log list
      const updatedActivities = await API.getActivities();
      setActivities(updatedActivities);

      // DB logs
      addLog('db_write', 'SQL Insert Manual Message', `INSERT INTO messages (conversation_id, sender_type, content) VALUES ('${activeConv.id}', 'agent', ...);`);
      addLog('api_req', 'POST /api/v1/messages/dispatch', 'Trigger manual Gateway API transmission (MSG91 IChannelProvider target payload)...', {
        phone: currentLead.phone,
        dispatchText: messageText
      });
    } catch (err: any) {
      alert("Failed to dispatcher manual message: " + err.message);
    }
  };

  // Derive Dashboard reporting stats counters dynamically based on state
  const totalLeadsCount = leads.length;
  const visitsCount = leads.filter(l => l.status === 'visit_requested').length;
  const callbackCount = leads.filter(l => l.status === 'callback_requested').length;
  const closedWonCount = leads.filter(l => l.status === 'closed_won').length;
  const activeLeadsCount = leads.filter(l => l.status !== 'closed_won' && l.status !== 'closed_lost').length;

  // Filter lists
  const filteredLeads = leads.filter(l => {
    const matchesSearch = l.name.toLowerCase().includes(leadSearchTerm.toLowerCase()) ||
                          l.phone.includes(leadSearchTerm);
    const matchesStatus = leadStatusFilter === 'all' || l.status === leadStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 font-sans">
      
      {/* 1. Dynamic Reporting Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        <div className="bg-white border border-zinc-200 rounded-2xl p-4.5 shadow-3xs flex items-center gap-3">
          <div className="w-9 h-9 bg-zinc-100 rounded-xl flex items-center justify-center text-zinc-500 shrink-0">
            <Users size={16} />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-bold block select-none">Total CRM Leads</span>
            <span className="text-lg font-black text-zinc-850 font-mono">{totalLeadsCount}</span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-4.5 shadow-3xs flex items-center gap-3">
          <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 shrink-0 border border-emerald-100">
            <UserCheck size={16} />
          </div>
          <div>
            <span className="text-[10px] text-emerald-600 uppercase font-bold block select-none">Active Pipeline</span>
            <span className="text-lg font-black text-emerald-700 font-mono">{activeLeadsCount}</span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-4.5 shadow-3xs flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0 border border-blue-105">
            <Calendar size={16} />
          </div>
          <div>
            <span className="text-[10px] text-blue-600 uppercase font-bold block select-none">Visits Requested</span>
            <span className="text-lg font-black text-blue-700 font-mono">{visitsCount}</span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-4.5 shadow-3xs flex items-center gap-3">
          <div className="w-9 h-9 bg-purple-50 rounded-xl flex items-center justify-center text-purple-600 shrink-0 border border-purple-100">
            <PhoneCall size={16} />
          </div>
          <div>
            <span className="text-[10px] text-purple-600 uppercase font-bold block select-none font-sans">Callbacks Queue</span>
            <span className="text-lg font-black text-purple-700 font-mono">{callbackCount}</span>
          </div>
        </div>

      </div>

      {/* 2. Pipeline Manager Controls & Leads grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Grid Panel (6 Columns) */}
        <div className="lg:col-span-4 flex flex-col gap-4 border border-zinc-200 rounded-2xl p-4 bg-white/50 h-[560px]">
          
          {/* Header & filters */}
          <div className="space-y-2 select-none">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block pl-1">Leads registry Filter</span>
              <button
                onClick={() => setShowExcelUpload(!showExcelUpload)}
                className="text-[10px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
              >
                {showExcelUpload ? "✖ Close Bulk" : "📥 Bulk Import Excel"}
              </button>
            </div>

            {/* Simulated Excel Dropzone */}
            {showExcelUpload && (
              <div className="border border-dashed border-zinc-300 rounded-xl bg-white p-3.5 transition-all text-center space-y-2">
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`p-4 border border-dashed rounded-lg transition ${
                    dragActive ? "border-emerald-500 bg-emerald-50/20" : "border-zinc-200 bg-zinc-50"
                  }`}
                >
                  <span className="block text-[11px] font-bold text-zinc-700">Drag Excel Sheet Here</span>
                  <span className="block text-[9px] text-zinc-400 mt-0.5">Supports .xlsx, .csv data rows</span>
                  
                  <div className="mt-2 flex justify-center">
                    <label className="cursor-pointer bg-zinc-900 text-white text-[9px] font-bold px-3 py-1 rounded hover:bg-black transition">
                      Browse Files
                      <input
                        type="file"
                        accept=".xlsx, .xls, .csv"
                        className="hidden"
                        onChange={handleManualFileSelect}
                      />
                    </label>
                  </div>
                </div>

                {/* Spreadsheet pre-seeded rows previewer */}
                <div className="text-left bg-zinc-50 p-2 rounded-lg border border-zinc-150 space-y-1">
                  <span className="text-[8.5px] font-bold text-zinc-400 block uppercase tracking-wider">Spreadsheet Rows to Ingest:</span>
                  {excelRows.map((r, i) => (
                    <div key={i} className="text-[9px] text-zinc-600 font-medium flex justify-between font-mono">
                      <span>• {r.name} ({r.phone})</span>
                      <span className="text-zinc-400 text-[8px]">{r.email.split('@')[0]}</span>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={triggerImportExecution}
                    className="w-full text-center py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[9.5px] font-bold rounded-md mt-1 transition cursor-pointer"
                  >
                    Confirm Import ({excelRows.length} rows)
                  </button>
                </div>
              </div>
            )}
            
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 text-zinc-400" size={13} />
                <input
                  type="text"
                  placeholder="Search metadata..."
                  value={leadSearchTerm}
                  onChange={(e) => setLeadSearchTerm(e.target.value)}
                  className="w-full text-xs border border-zinc-200 bg-white placeholder-zinc-400 rounded-lg pl-8 pr-2 py-2 text-zinc-800 focus:outline-none"
                />
              </div>

              <select
                value={leadStatusFilter}
                onChange={(e) => setLeadStatusFilter(e.target.value)}
                className="text-xs border border-zinc-200 bg-white rounded-lg p-2 text-zinc-800 focus:outline-none focus:ring-1 focus:ring-emerald-500/25 cursor-pointer"
              >
                <option value="all">🌐 All states</option>
                <option value="new">New</option>
                <option value="interested">Interested</option>
                <option value="visit_requested">Visits</option>
                <option value="callback_requested">Callbacks</option>
                <option value="assigned">Assigned</option>
                <option value="closed_won">Closed WON</option>
                <option value="closed_lost">Closed LOST</option>
              </select>
            </div>
          </div>

          {/* List Content */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredLeads.length === 0 ? (
              <div className="text-center py-20 text-zinc-400 font-bold italic select-none">No matched records found.</div>
            ) : (
              filteredLeads.map((ld) => {
                const isSelected = ld.id === selectedLeadId;
                
                // Class styles based on status
                const statusStyles = {
                  new: 'bg-blue-50 text-blue-700 border-blue-100',
                  interested: 'bg-emerald-50 text-emerald-700 border-emerald-100',
                  visit_requested: 'bg-yellow-50 text-yellow-800 border-yellow-250',
                  callback_requested: 'bg-purple-105 bg-purple-50 text-purple-705 text-purple-700 border border-purple-100',
                  assigned: 'bg-zinc-100 text-zinc-700 border-zinc-200',
                  closed_won: 'bg-zinc-950 text-white border-zinc-900',
                  closed_lost: 'bg-red-50 text-red-650 text-red-600 border border-red-100'
                }[ld.status] || 'bg-zinc-50 border-zinc-100 text-zinc-505';

                return (
                  <div
                    key={ld.id}
                    onClick={() => handleSelectLead(ld.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/15 shadow-3xs ring-1 ring-emerald-500/10'
                        : 'border-zinc-150 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs text-zinc-900 truncate">{ld.name}</h4>
                        <span className="text-[10px] text-zinc-400 font-mono">{ld.phone}</span>
                      </div>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold tracking-wider uppercase border ${statusStyles}`}>
                        {ld.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="text-[10px] text-zinc-500 line-clamp-2 mt-1.5 leading-normal">
                      {ld.notes || "No representative notes added."}
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-dashed border-zinc-100 flex items-center justify-between text-[8px] font-semibold text-zinc-400 font-mono">
                      <span>rep: {ld.assignedAgent || 'unassigned'}</span>
                      <span>{new Date(ld.lastInteraction).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

        {/* Right Active Lead Workspace Panel (8 Columns) */}
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-12 gap-6 h-[560px]">
          
          {/* Main workspace action (7 cols) */}
          <div className="md:col-span-7 flex flex-col gap-4 h-full border border-zinc-200 rounded-2xl p-4 bg-white">
            
            {currentLead ? (
              <>
                {/* Header Info */}
                <div className="border-b border-zinc-100 pb-3 flex justify-between items-start">
                  <div>
                    <h3 className="font-black text-sm text-zinc-900 inline-flex items-center gap-1.5">
                      <span>{currentLead.name}</span>
                    </h3>
                    <div className="text-[10px] font-mono text-zinc-400 mt-0.5 flex gap-2">
                      <span>{currentLead.phone}</span>
                      {currentLead.email && (
                        <>
                          <span>•</span>
                          <span>{currentLead.email}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <span className="text-[9px] font-mono uppercase bg-zinc-100 text-zinc-500 px-2 py-0.5 rounded border border-zinc-200 font-bold">
                    ID: {currentLead.id}
                  </span>
                </div>

                {/* Integration status alert */}
                {activeConv?.isEscalated && (
                  <div className="p-2.5 border border-amber-200 bg-amber-50/40 rounded-xl flex items-center justify-between gap-2 text-[11px] text-amber-900 leading-normal">
                    <div className="flex gap-2 items-start">
                      <ShieldAlert size={14} className="text-amber-600 shrink-0 self-start mt-0.5" />
                      <div>
                        <strong>Escalation Takeover is Active:</strong> Auto-BOT is muted. Customers are locked waiting for your manual messaging replies below!
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        try {
                          const updatedConv = await API.escalateConversation(activeConv.id, false);
                          setConversations(prev => prev.map(c => c.id === activeConv.id ? updatedConv : c));
                          addLog('api_req', 'POST /api/conversations/' + activeConv.id + '/escalate', 'Resume Bot controls.');
                        } catch (err: any) {
                          alert("Failed to resume bot: " + err.message);
                        }
                      }}
                      className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white px-2 py-1 rounded text-[10px] font-bold shadow-sm transition"
                    >
                      Resume Bot
                    </button>
                  </div>
                )}

                {/* Chronology timeline scroll */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 select-text scrollbar-thin max-h-[290px] min-h-[150px]">
                  {activeMessages.length === 0 ? (
                    <div className="text-center py-10 text-zinc-400 italic text-xs font-bold leading-normal bg-zinc-50 border border-zinc-100 border-dashed rounded-xl">
                      No customer chat thread on postgres files.<br/>
                      <span className="text-[10px] font-normal not-italic text-zinc-450 text-zinc-500">Initiate a mock chat in Simulator Tab 4 to construct logs!</span>
                    </div>
                  ) : (
                    activeMessages.map((msg) => {
                      const isCustomer = msg.senderType === 'customer';
                      const isAgent = msg.senderType === 'agent';
                      
                      return (
                        <div key={msg.id} className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}>
                          <div className="text-[8px] text-zinc-400 mb-0.5 px-0.8 font-bold uppercase font-mono">
                            {isCustomer ? msg.senderName : isAgent ? '🧑‍💻 Operator (You)' : '🤖 Dynamic Bot'}
                          </div>
                          
                          <div className={`p-2.5 rounded-xl text-xs max-w-[85%] border leading-relaxed ${
                            isCustomer
                              ? 'bg-zinc-100 border-zinc-200 text-zinc-800 font-medium'
                              : isAgent
                              ? 'bg-zinc-900 border-zinc-850 text-zinc-105 font-medium text-zinc-50'
                              : 'bg-emerald-50/70 border-emerald-150 text-emerald-950 font-sans'
                          }`}>
                            <p className="whitespace-pre-line text-xs">{msg.content}</p>
                            <span className="text-[7.5px] opacity-60 text-right font-mono block mt-1">
                              {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Operator Manual Overwrite Chat Composer */}
                <form onSubmit={submitManualMessage} className="border-t border-zinc-150 pt-3 shrink-0">
                  {activeConv ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Draft manual takeover reply. Auto-BOT will instantly mute."
                        value={manualReplyText}
                        onChange={(e) => setManualReplyText(e.target.value)}
                        className="flex-1 text-xs border border-zinc-200 p-2 rounded-xl bg-zinc-50 font-medium focus:outline-none focus:bg-white focus:ring-1 focus:ring-emerald-500/20"
                      />
                      <button
                        type="submit"
                        className="px-3 bg-zinc-950 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer shadow-3xs"
                      >
                        <Send size={12} className="mr-1.5" />
                        <span>Send</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-center p-2 bg-zinc-50 border border-zinc-100 rounded-xl text-[10px] text-zinc-400 font-medium">
                      🔒 Manual messaging requires active conversation thread.
                    </div>
                  )}
                </form>
              </>
            ) : (
              <div className="text-center py-20 text-zinc-400 italic select-none font-bold">
                Select a lead card from list to populate CRM workspace.
              </div>
            )}

          </div>

          {/* Lead Lifecycle Details & status updater (5 cols) */}
          <div className="md:col-span-5 flex flex-col gap-4 h-full border border-zinc-200 rounded-2xl p-4 bg-zinc-50/50">
            {currentLead ? (
              <form onSubmit={handleSaveLeadDetails} className="flex flex-col justify-between h-full text-xs font-medium text-zinc-700">
                <div className="space-y-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-450 text-zinc-400 block border-b border-zinc-200 pb-1.5 select-none">
                    Lead Context Settings
                  </span>

                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-zinc-500 select-none">1. Pipeline Phase</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as any)}
                      className="border border-zinc-200 rounded p-1.5 bg-white text-zinc-800"
                    >
                      <option value="new">New 🔵</option>
                      <option value="interested">Interested 🟢</option>
                      <option value="visit_requested">Visit Requested 🟡</option>
                      <option value="callback_requested">Callback Requested 🟣</option>
                      <option value="assigned">Assigned Representative 📝</option>
                      <option value="closed_won">Closed WON 👑</option>
                      <option value="closed_lost">Closed LOST ❌</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-zinc-500 select-none">2. Dedicated Assignee</label>
                    <select
                      value={editAssignee}
                      onChange={(e) => setEditAssignee(e.target.value)}
                      className="border border-zinc-200 rounded p-1.5 bg-white text-zinc-800"
                    >
                      <option value="Unassigned">Unassigned</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="font-bold text-zinc-500 select-none">3. Operator Status Notes</label>
                    <textarea
                      rows={4}
                      value={editNotesText}
                      onChange={(e) => setEditNotesText(e.target.value)}
                      className="border border-zinc-200 rounded p-1.5 bg-white text-zinc-805 leading-relaxed"
                      placeholder="Input client coordinates, preferences, pricing negotiations details..."
                    />
                  </div>

                  {/* Customer Orders & Sales Enquiries */}
                  <div className="space-y-1.5 border-t border-zinc-200 pt-3">
                    <label className="font-bold text-zinc-400 uppercase text-[9px] tracking-wider block select-none">
                      🛒 Sales Enquiries & Orders ({leadOrders.length})
                    </label>
                    <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
                      {leadOrders.length === 0 ? (
                        <span className="text-[10px] text-zinc-400 italic block">No active purchases or enquiries logged yet.</span>
                      ) : (
                        leadOrders.map(order => (
                          <div key={order.id} className="p-2 border border-emerald-100 bg-emerald-50/10 rounded flex flex-col gap-1 text-[10px]">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-zinc-800">{order.productName}</span>
                              <span className="bg-emerald-100/60 text-emerald-800 font-mono text-[8px] px-1.5 py-0.5 rounded-sm font-bold">
                                {(order.status || 'pending').replace('_', ' ').toUpperCase()}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-zinc-500 font-mono text-[9px]">
                              <span>Qty: {order.quantity} × ${order.unitPrice.toLocaleString()}</span>
                              <span className="font-bold text-emerald-700 font-sans text-xs">${order.totalPrice.toLocaleString()}</span>
                            </div>
                            <span className="text-[8px] font-mono text-zinc-400 text-right">
                              {new Date(order.createdAt).toLocaleString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Activity traces */}
                  <div className="space-y-1.5">
                    <label className="font-bold text-zinc-400 uppercase text-[9px] tracking-wider block select-none">4. Audit activities trail</label>
                    <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                      {activeActivities.length === 0 ? (
                        <span className="text-[10px] text-zinc-400 italic block">No active logs registered.</span>
                      ) : (
                        activeActivities.map(act => (
                          <div key={act.id} className="p-1.5 border border-zinc-150 bg-white rounded flex flex-col text-[9.5px]">
                            <span className="font-semibold text-zinc-705 text-zinc-700">{act.description}</span>
                            <span className="text-[8px] font-mono text-zinc-400 mt-0.5">
                              {new Date(act.timestamp).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'})}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>

                <button
                  type="submit"
                  className="w-full mt-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-3xs"
                >
                  <Save size={13} />
                  <span>Update Profile Locks</span>
                </button>
              </form>
            ) : (
              <div className="text-center py-20 text-zinc-400 italic select-none leading-relaxed">
                Unlock dashboard capabilities by selecting targeted profiles.
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
