import React, { useState, useEffect, useRef } from 'react';
import { Lead, Conversation, Message, Activity, CompanySettings, ServiceItem, ProductItem, MenuOption, FaqItem, LogEntry } from '../../types';
import { Smartphone, Send, ArrowRight, CornerDownRight, Bot, Trash2, ShieldAlert, Sparkles, AlertCircle, RefreshCw, Layers } from 'lucide-react';
import { API } from '../../lib/api';

interface SandboxSimulatorProps {
  leads: Lead[];
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>;
  conversations: Conversation[];
  setConversations: React.Dispatch<React.SetStateAction<Conversation[]>>;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  activities: Activity[];
  setActivities: React.Dispatch<React.SetStateAction<Activity[]>>;
  company: CompanySettings;
  services: ServiceItem[];
  products: ProductItem[];
  menuOptions: MenuOption[];
  faqs: FaqItem[];
  logs: LogEntry[];
  setLogs: React.Dispatch<React.SetStateAction<LogEntry[]>>;
  addLog: (type: 'api_req' | 'api_res' | 'webhook_in' | 'db_write' | 'system' | 'flow_trigger', title: string, message: string, details?: any) => void;
}

export default function SandboxSimulator({
  leads,
  setLeads,
  conversations,
  setConversations,
  messages,
  setMessages,
  activities,
  setActivities,
  company,
  services,
  products,
  menuOptions,
  faqs,
  logs,
  setLogs,
  addLog
}: SandboxSimulatorProps) {
  // Configured local variables
  const [activeProvider, setActiveProvider] = useState<'msg91' | 'meta' | 'telegram' | 'sms'>('msg91');
  const [selectedSimConvId, setSelectedSimConvId] = useState<string>(conversations[0]?.id || 'con-1');

  // Input text from smartphone composer
  const [simMessageInput, setSimMessageInput] = useState('');

  // Refs for scrolling the simulator
  const activeChatEndRef = useRef<HTMLDivElement>(null);
  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll chat bubbles
  useEffect(() => {
    activeChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedSimConvId]);

  // Auto scroll console logs
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const activeSimConv = conversations.find(c => c.id === selectedSimConvId) || conversations[0];
  const simMessages = messages.filter(m => m.conversationId === activeSimConv?.id);
  const correspondingLead = leads.find(l => l.id === activeSimConv?.leadId);

  // Switch conversation thread
  const handleSelectSimConv = (id: string) => {
    setSelectedSimConvId(id);
    const conv = conversations.find(c => c.id === id);
    if (conv) {
      setActiveProvider(conv.provider);
      addLog('system', 'Simulator Context Changed', `Switched active smartphone emulator targeting lead ${conv.leadName} (${conv.provider.toUpperCase()})`);
    }
  };

  // Switch gateway provider
  const handleProviderChange = (prov: 'msg91' | 'meta' | 'telegram' | 'sms') => {
    setActiveProvider(prov);
    if (activeSimConv) {
      setConversations(prev => prev.map(c => c.id === activeSimConv.id ? { ...c, provider: prov } : c));
    }

    const payloadSample = {
      provider: prov,
      schema_headers: {
        'x-provider-signature': `sha256=${Math.random().toString(16).slice(2)}`,
        'content-type': 'application/json'
      },
      msg91_route_hook: prov === 'msg91' ? 'https://yourdomain.com/api/v1/webhooks/msg95' : undefined
    };

    addLog('system', 'Gateway Provider Changed', `Simulator channel adapter bound dynamically: ${prov.toUpperCase()} pipeline active.`, payloadSample);
  };

  // Polling helper to pull updated messages and states from SQL database
  const triggerPollForUpdates = async () => {
    try {
      const refreshedConvs = await API.getConversations();
      setConversations(refreshedConvs);
      
      if (activeSimConv) {
        const details = await API.getConversationDetails(activeSimConv.id);
        setMessages(details.messages);
      }
      
      const refreshedLeads = await API.getLeads();
      setLeads(refreshedLeads);

      const refreshedActivities = await API.getActivities();
      setActivities(refreshedActivities);
    } catch (e) {
      console.error("Polling error:", e);
    }
  };

  // Extract interactive choices from bot message content
  const extractInteractiveButtons = (content: string) => {
    const lines = content.split('\n');
    const buttons: { label: string; trigger: string }[] = [];
    
    // Check if there are product bullet points
    const hasProductBullets = lines.some(l => l.trim().startsWith('🔹'));
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // WhatsApp interactive menu: 🔘 *[Label]* (Reply *[Key]*)
      if (trimmed.startsWith('🔘')) {
        const labelMatch = trimmed.match(/🔘\s*\*([^*]+)\*/);
        const triggerMatch = trimmed.match(/\(Reply\s*\*([^*]+)\*\)/);
        if (labelMatch) {
          const label = labelMatch[1].trim();
          const trigger = triggerMatch ? triggerMatch[1].trim() : label;
          if (!buttons.some(b => b.label === label)) {
            buttons.push({ label: `🔘 ${label}`, trigger });
          }
        }
      }
      else if (trimmed.startsWith('🛒') || trimmed.startsWith('📞') || trimmed.startsWith('🏢') || trimmed.startsWith('⬅') || trimmed.startsWith('✅') || trimmed.startsWith('❌')) {
        const cleanBtnText = trimmed.replace(/[\*\-\_]/g, '').split(' - ')[0].trim();
        const trigger = cleanBtnText;
        
        if (cleanBtnText && !buttons.some(b => b.label === cleanBtnText)) {
          buttons.push({ label: cleanBtnText, trigger });
        }
      } else if (trimmed.startsWith('🔹') && hasProductBullets) {
        // Extract product name from product list line e.g. "🔹 *Corner Plot Block A*"
        const cleanProd = trimmed.replace('🔹', '').replace(/[\*\-\_]/g, '').split('\n')[0].split('|')[0].trim();
        if (cleanProd && !buttons.some(b => b.label === cleanProd)) {
          buttons.push({ label: `🔹 ${cleanProd}`, trigger: cleanProd });
        }
      }
    }
    return buttons;
  };

  // Programmatic dispatcher for interactive button clicks
  const sendSimulatedMessageText = async (text: string) => {
    if (!activeSimConv) return;
    
    const userInputText = text.trim();
    
    const webhookMockPayload = {
      provider: activeProvider.toUpperCase(),
      timestamp: new Date().toISOString(),
      sender: {
        phone: correspondingLead?.phone,
        name: correspondingLead?.name
      },
      message: {
        type: 'button_reply',
        text: userInputText,
        id: `msg_wa_${Math.random().toString(36).slice(2, 10)}`
      },
      auth_signature: `v0=sha256_${Math.random().toString(16).slice(3, 10)}`
    };

    addLog('webhook_in', 'Interactive Button Clicked', `Parsed button selection: "${userInputText}". Forwarding to MSG91 channel webhook...`, webhookMockPayload);

    try {
      const createdCustMsg = await API.receiveSimulatedMessage(activeSimConv.id, userInputText);
      setMessages(prev => [...prev, createdCustMsg]);

      addLog('api_req', 'POST /api/messages/receive', `Dispatched user response: "${userInputText}"`);

      // Poll twice to ensure smooth micro-interactions display
      setTimeout(async () => {
        await triggerPollForUpdates();
      }, 700);

      setTimeout(async () => {
        await triggerPollForUpdates();
      }, 1500);

    } catch (err: any) {
      alert("Error dispatching simulated message: " + err.message);
    }
  };

  // Core handler: Submission of simulated customer typing on Mobile
  const submitSimulatedCustomerMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simMessageInput.trim() || !activeSimConv) return;

    const userInputText = simMessageInput.trim();
    setSimMessageInput('');
    await sendSimulatedMessageText(userInputText);
  };

  const handleResetSimulator = () => {
    setLogs([
      { id: 'l-0', timestamp: new Date().toISOString(), type: 'system', title: 'System Initialized', message: 'Channel adapters and workflow engines pre-certified online.' }
    ]);
    addLog('system', 'Database Caches Purged', 'Simulator context state cleared. Ready for standard inputs.');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6" id="simulator-workspace-core">
      
      {/* 1. Left controls & thread switch rail (3 Columns) */}
      <div className="xl:col-span-3 flex flex-col gap-4">
        
        {/* Thread Selectors */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-3xs select-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block pb-2.5 border-b border-zinc-100 mb-3 flex items-center justify-between">
            <span>Select Mobile Terminal</span>
            <span className="bg-emerald-50 text-emerald-605 text-emerald-600 font-mono px-1.5 rounded text-[8px] border border-emerald-100 font-bold">Simulator list</span>
          </span>
          
          <div className="space-y-2">
            {conversations.map(c => {
              const isActive = c.id === selectedSimConvId;
              return (
                <div
                  key={c.id}
                  onClick={() => handleSelectSimConv(c.id)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                    isActive
                      ? 'border-emerald-500 bg-emerald-50/10 font-bold'
                      : 'border-zinc-200 bg-white hover:bg-zinc-50'
                  }`}
                >
                  <div className="flex justify-between items-center text-zinc-800">
                    <span className="truncate max-w-[120px] font-semibold">{c.leadName}</span>
                    <span className="text-[9px] font-mono shrink-0 uppercase opacity-65 font-bold">({c.provider})</span>
                  </div>
                  <div className="text-[8px] text-zinc-400 font-mono mt-1">E.164: {c.leadPhone}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Adapter Switch Box */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-4 shadow-3xs select-none">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-405 text-zinc-400 block pb-2 border-b border-zinc-100 mb-2 flex items-center gap-1">
            <Smartphone size={11} className="text-zinc-500" />
            <span>Active Channel adapter</span>
          </span>

          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
            <button
              onClick={() => handleProviderChange('msg91')}
              className={`p-2 rounded-lg border cursor-pointer text-left ${activeProvider === 'msg91' ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm' : 'border-zinc-200 bg-white hover:bg-zinc-50'}`}
            >
              🟢 MSG91 API
            </button>
            <button
              onClick={() => handleProviderChange('meta')}
              className={`p-2 rounded-lg border cursor-pointer text-left ${activeProvider === 'meta' ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm' : 'border-zinc-200 bg-white hover:bg-zinc-50'}`}
            >
              🔵 Meta Cloud
            </button>
            <button
              onClick={() => handleProviderChange('telegram')}
              className={`p-2 rounded-lg border cursor-pointer text-left ${activeProvider === 'telegram' ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm' : 'border-zinc-200 bg-white hover:bg-zinc-50'}`}
            >
              🤖 Telegram API
            </button>
            <button
              onClick={() => handleProviderChange('sms')}
              className={`p-2 rounded-lg border cursor-pointer text-left ${activeProvider === 'sms' ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm' : 'border-zinc-200 bg-white hover:bg-zinc-50'}`}
            >
              📝 SMS Native
            </button>
          </div>
        </div>

        {/* Console control */}
        <button
          onClick={handleResetSimulator}
          className="w-full py-2.5 border border-zinc-200 hover:border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 shadow-3xs text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer select-none"
        >
          <RefreshCw size={13} className="text-zinc-400" />
          <span>Clear Logs Caches</span>
        </button>

      </div>

      {/* 2. Double-pane Workspace: Smartphone (4 Columns) & Channel Adapter API Logger (5 Columns) */}
      <div className="xl:col-span-9 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Smartphone visual container (5 Columns) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-start h-[490px]">
          <div className="w-full max-w-[270px] bg-slate-900 rounded-[35px] p-2.5 shadow-2xl border-4 border-slate-750 flex flex-col h-full relative overflow-hidden">
            
            {/* Phone notch */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-24 h-4 bg-slate-900 rounded-full z-30 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-slate-800"></div>
            </div>

            {/* Simulated app screen banner */}
            <div className="bg-slate-850 text-white pt-5 pb-2 px-3 rounded-t-[25px] flex items-center justify-between border-b border-slate-800 shrink-0 select-none relative z-10 bg-slate-900/90 backdrop-blur-xs">
              <div className="flex items-center gap-1.5">
                <Bot size={14} className="text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-[10px] font-black tracking-tight truncate leading-normal">
                    {activeProvider === 'msg91' ? '💬 WhatsApp Business' : activeProvider === 'telegram' ? '🤖 Tele-Bot Portal' : '📱 Client Terminal'}
                  </h4>
                  <div className="text-[7.5px] opacity-75 font-mono">
                    {activeProvider.toUpperCase()} Gateway Active
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                <span className="text-[7px] font-bold font-mono">SECURE</span>
              </div>
            </div>

            {/* Chat viewport background */}
            <div className="flex-1 bg-zinc-950 p-2.5 overflow-y-auto space-y-2 font-sans text-[10px] select-text scrollbar-none flex flex-col">
              
              <div className="text-center text-[7.5px] text-zinc-500 italic pb-1.5 border-b border-zinc-800 mb-2 select-none uppercase tracking-widest leading-none font-bold">
                🔒 E2E Encryption adapter protocol
              </div>

              {simMessages.length === 0 ? (
                <div className="text-center py-10 text-zinc-500 italic flex-1 flex flex-col justify-center items-center gap-1 select-none">
                  <Smartphone size={24} className="text-zinc-700 animate-pulse" />
                  <span>Send "Hello" to boot automation engine!</span>
                </div>
              ) : (
                simMessages.map((m) => {
                  const isCust = m.senderType === 'customer';
                  const buttons = !isCust ? extractInteractiveButtons(m.content) : [];
                  return (
                    <div key={m.id} className={`flex flex-col ${isCust ? 'items-end' : 'items-start'} max-w-[90%] ${isCust ? 'self-end' : 'self-start'} gap-1`}>
                      <div className="text-[7.5px] text-zinc-500 font-semibold mb-0.5 px-0.5 select-none font-sans">
                        {isCust ? 'You (Customer)' : m.senderName}
                      </div>
                      
                      <div className={`p-2.5 rounded-2xl border text-[10.5px] leading-relaxed shadow-sm ${
                        isCust
                          ? 'bg-zinc-850 hover:bg-zinc-800 text-zinc-200 border-zinc-750 rounded-tr-none'
                          : 'bg-emerald-950 text-emerald-100 border-emerald-900 rounded-tl-none font-sans'
                      }`}>
                        <p className="whitespace-pre-line break-words leading-relaxed">{m.content}</p>
                      </div>

                      {buttons.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1 pl-1 select-none">
                          {buttons.map((btn, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => sendSimulatedMessageText(btn.trigger)}
                              className="px-2 py-1 bg-emerald-900 hover:bg-emerald-800 text-emerald-100 border border-emerald-800 text-[8px] font-bold rounded-lg transition shadow-xs cursor-pointer"
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              
              <div ref={activeChatEndRef} />
            </div>

            {/* Smartphone input Composer */}
            <form onSubmit={submitSimulatedCustomerMessage} className="bg-slate-900 pt-2 pb-1.5 px-2 rounded-b-[25px] border-t border-slate-800 shrink-0">
              <div className="flex gap-1 items-center bg-slate-950 p-1.5 rounded-xl border border-slate-800">
                <input
                  type="text"
                  placeholder="Type menu number..."
                  value={simMessageInput}
                  onChange={(e) => setSimMessageInput(e.target.value)}
                  className="flex-1 bg-transparent text-[10.5px] text-white p-1 focus:outline-none placeholder-zinc-500"
                />
                <button
                  type="submit"
                  className="w-6 h-6 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition shadow-sm"
                >
                  <Send size={10} />
                </button>
              </div>

              {/* Fast click helper buttons */}
              <div className="flex gap-1 overflow-x-auto mt-2 pt-1 pb-1.5 border-t border-slate-800 select-none scrollbar-none">
                {menuOptions.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSimMessageInput(m.key);
                    }}
                    className="px-2 py-0.5 bg-slate-850 hover:bg-zinc-800 border border-slate-800 text-zinc-300 font-bold rounded-md shrink-0 text-[8.5px] transition"
                  >
                    [{m.key}] {m.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </form>

          </div>
        </div>

        {/* Real-time Protocol log stream console (7 Columns) */}
        <div className="lg:col-span-7 flex flex-col h-[490px] bg-zinc-950 border border-zinc-900 rounded-2xl overflow-hidden font-mono text-[10px] text-zinc-300 shadow-xl" id="api-logger-pane">
          
          {/* Console Header */}
          <div className="bg-zinc-900 border-b border-zinc-850 py-3 px-4.5 shrink-0 flex items-center justify-between select-none">
            <div className="flex items-center gap-2">
              <Layers size={13} className="text-emerald-500" />
              <span className="font-bold text-[11px] tracking-tight uppercase">Channel Adapter Webhook Console Log</span>
            </div>
            
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
              <span className="text-[8px] tracking-wider text-zinc-500 font-black">STREAMS ONLINE</span>
            </div>
          </div>

          {/* Log lists stream scrolling */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 select-text selection:bg-emerald-500 selection:text-white scrollbar-thin">
            {logs.map((log) => {
              
              // CSS badges by types
              const badgeColors = {
                webhook_in: 'bg-emerald-500/15 text-emerald-450 border-emerald-500/30 border',
                api_req: 'bg-blue-500/15 text-blue-400 border-blue-500/30 border',
                api_res: 'bg-purple-500/15 text-purple-400 border-purple-500/30 border',
                db_write: 'bg-amber-500/15 text-amber-500 border-amber-500/30 border',
                system: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
                flow_trigger: 'bg-teal-500/15 text-teal-400 border border-teal-500/20'
              }[log.type] || 'bg-zinc-800 text-zinc-400';

              return (
                <div key={log.id} className="space-y-1.5 border-l-2 border-zinc-850 pl-3 leading-relaxed">
                  <div className="flex items-start md:items-center justify-between flex-wrap gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded-[5px] text-[8px] font-black uppercase tracking-wider ${badgeColors}`}>
                        {log.type.replace('_', ' ')}
                      </span>
                      <span className="font-extrabold text-zinc-100 text-[10.5px]">{log.title}</span>
                    </div>
                    <span className="text-[8px] text-zinc-550 text-zinc-500 font-mono font-bold">
                      {new Date(log.timestamp).toISOString().slice(-13, -1)}
                    </span>
                  </div>
                  
                  <p className="text-zinc-400 text-xs text-zinc-300 leading-normal pl-0.5">{log.message}</p>
                  
                  {log.details && (
                    <div className="rounded-lg bg-zinc-900 border border-zinc-850 p-2.5 overflow-x-auto max-w-full">
                      <pre className="text-[9.5px] text-emerald-400 leading-relaxed font-mono whitespace-pre">
                        <code>{JSON.stringify(log.details, null, 2)}</code>
                      </pre>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={consoleEndRef} />
          </div>

        </div>

      </div>

    </div>
  );
}
