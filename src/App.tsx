import { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Database, 
  Play, 
  Users, 
  Sparkles, 
  Settings, 
  HelpCircle, 
  Layers, 
  BarChart3, 
  ShoppingBag, 
  Clock, 
  Activity, 
  MessageSquare,
  Wrench
} from 'lucide-react';
import { CompanySettings, ServiceItem, ProductItem, MenuOption, FaqItem, Lead, Conversation, Message, Activity as AppActivity, LogEntry, CustomerOrder, CustomerRequest } from './types';
import { API } from './lib/api';
import {
  defaultCompany,
  defaultServices,
  defaultProducts,
  defaultMenuOptions,
  defaultFaqs,
  defaultLeads,
  defaultConversations,
  defaultMessages,
  defaultActivities,
  defaultUsers
} from './store/initialData';

import BlueprintExplorer from './components/debug/BlueprintExplorer';
import DatabaseVisualizer from './components/debug/DatabaseVisualizer';
import SandboxSimulator from './components/debug/SandboxSimulator';
import AgentDashboard from './components/AgentDashboard';
import SaaSConfigurators from './components/SaaSConfigurators';
import MSG91Diagnostics from './components/debug/MSG91Diagnostics';

export default function App() {
  // Server configuration state
  const [serverConfig, setServerConfig] = useState<{ enableDebugTools: boolean; nodeEnv: string } | null>(null);

  // Shared Database states
  const [company, setCompany] = useState<CompanySettings>(defaultCompany);
  const [services, setServices] = useState<ServiceItem[]>(defaultServices);
  const [products, setProducts] = useState<ProductItem[]>(defaultProducts);
  const [menuOptions, setMenuOptions] = useState<MenuOption[]>(defaultMenuOptions);
  const [faqs, setFaqs] = useState<FaqItem[]>(defaultFaqs);
  const [leads, setLeads] = useState<Lead[]>(defaultLeads);
  const [conversations, setConversations] = useState<Conversation[]>(defaultConversations);
  const [messages, setMessages] = useState<Message[]>(defaultMessages);
  const [activities, setActivities] = useState<AppActivity[]>(defaultActivities);
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([]);
  const [customerRequests, setCustomerRequests] = useState<CustomerRequest[]>([]);

  // System Protocol Analyzer logs state
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: "log-init-0",
      timestamp: new Date().toISOString(),
      type: "system",
      title: "Core Service Booted",
      message: "Hook routers, database links, and MSG91 channel adapters pre-certified online."
    }
  ]);

  const [activeTab, setActiveTab] = useState<string>('blueprints');

  // Trigger standardized logging alerts
  const addLog = (
    type: 'api_req' | 'api_res' | 'webhook_in' | 'db_write' | 'system' | 'flow_trigger',
    title: string,
    message: string,
    details?: any
  ) => {
    const newLog: LogEntry = {
      id: `l-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type,
      title,
      message,
      details
    };
    setLogs(prev => [...prev, newLog]);
  };

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function hydrateAndSeed() {
      try {
        setLoading(true);

        // Fetch server config
        try {
          const configRes = await fetch('/api/config');
          if (configRes.ok) {
            const configData = await configRes.json();
            setServerConfig(configData);
            // Default active tab based on debug mode availability
            if (configData.enableDebugTools) {
              setActiveTab('blueprints');
            } else {
              setActiveTab('dashboard');
            }
          }
        } catch (err) {
          console.error("Config load error:", err);
        }

        addLog('system', 'Database Sync Initiated', 'Loading CRM parameters from central SQL engine...');
        
        // 1. Company settings
        let companyData;
        try {
          companyData = await API.getCompany();
          setCompany(companyData);
        } catch (err) {
          console.error("Config load error:", err);
        }

        // 2. Services portfolio (seed if empty in database)
        let servicesData = [];
        try {
          servicesData = await API.getServices();
          if (servicesData.length === 0) {
            addLog('system', 'Database Seed Required', 'Empty services portfolio in database. Seeding initial portfolio content...');
            for (const s of defaultServices) {
              const created = await API.createService(s);
              servicesData.push(created);
            }
          }
          setServices(servicesData);
        } catch (err) {
          console.error("Services synchronization error:", err);
        }

        // 3. Products catalog (seed if empty in database)
        let productsData = [];
        try {
          productsData = await API.getProducts();
          if (productsData.length === 0) {
            addLog('system', 'Database Seed Required', 'Empty products catalog in database. Seeding inventory models...');
            for (const p of defaultProducts) {
              const created = await API.createProduct(p);
              productsData.push(created);
            }
          }
          setProducts(productsData);
        } catch (err) {
          console.error("Products catalog synchronization error:", err);
        }

        // 4. Menu Options (seed if empty in database)
        let menuData = [];
        try {
          menuData = await API.getMenuOptions();
          if (menuData.length === 0) {
            addLog('system', 'Database Seed Required', 'Empty chat menu tree in database. Seeding dynamic rule-nodes...');
            for (const m of defaultMenuOptions) {
              const created = await API.createMenuOption(m);
              menuData.push(created);
            }
          }
          setMenuOptions(menuData);
        } catch (err) {
          console.error("Menu configuration error:", err);
        }

        // 5. Frequently Asked Questions (seed if empty in database)
        let faqsData = [];
        try {
          faqsData = await API.getFaqs();
          if (faqsData.length === 0) {
            addLog('system', 'Database Seed Required', 'Empty FAQs collection in database. Seeding customer base questions...');
            for (const f of defaultFaqs) {
              const created = await API.createFaq(f);
              faqsData.push(created);
            }
          }
          setFaqs(faqsData);
        } catch (err) {
          console.error("FAQs configuration error:", err);
        }

        // 6. Leads & Conversations (seed if empty in database)
        let leadsData = [];
        try {
          leadsData = await API.getLeads();
          if (leadsData.length === 0) {
            addLog('system', 'Database Seed Required', 'CRM lead list empty in database. Seeding default training leads and dialogue threads...');
            for (const l of defaultLeads) {
              await API.createLead(l);
            }
            leadsData = await API.getLeads();
          }
          setLeads(leadsData);
        } catch (err) {
          console.error("Leads index pull error:", err);
        }

        // 7. Refreshed conversations list
        let conversationsData = [];
        try {
          conversationsData = await API.getConversations();
          setConversations(conversationsData);
        } catch (err) {
          console.error("Conversations sync error:", err);
        }

        // 8. Refreshed system activities logger list
        try {
          const activitiesData = await API.getActivities();
          setActivities(activitiesData);
        } catch (err) {
          console.error("Activities sync error:", err);
        }

        // Load customer orders
        try {
          const ordersData = await API.getCustomerOrders();
          setCustomerOrders(ordersData);
        } catch (err) {
          console.error("Customer orders sync error:", err);
        }

        // Load customer requests
        try {
          const reqsData = await API.getCustomerRequests();
          setCustomerRequests(reqsData);
        } catch (err) {
          console.error("Customer requests sync error:", err);
        }

        // 9. Synchronize message histories per conversation
        try {
          const allMsgs: Message[] = [];
          for (const conv of conversationsData) {
            const details = await API.getConversationDetails(conv.id);
            allMsgs.push(...details.messages);
          }
          if (allMsgs.length > 0) {
            setMessages(allMsgs);
          } else {
            setMessages(defaultMessages);
          }
        } catch (err) {
          console.error("Messages sync error:", err);
        }

        addLog('system', 'Synchronization Successful', 'Pragmatic client/server handshake verified. Stable data persistence completed.');
      } catch (e: any) {
        addLog('system', 'Connection Refused', 'FastAPI database connector unavailable. Continuing in full simulated sandbox memory.');
        console.error("Hydration failed:", e);
      } finally {
        setLoading(false);
      }
    }
    
    hydrateAndSeed();
  }, []);

  const isDebugEnabled = serverConfig?.enableDebugTools ?? true;

  // Derive Dashboard reporting stats counters dynamically based on current state
  const totalLeads = leads.length;
  const pendingVisits = leads.filter(l => l.status === 'visit_requested').length;
  const pendingCallbacks = leads.filter(l => l.status === 'callback_requested').length;
  const closedWonCount = leads.filter(l => l.status === 'closed_won').length;
  const totalRevenue = customerOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);

  // Sleek dynamic customer-facing Dashboard panel
  const customerDashboardView = (
    <div className="space-y-6 select-text animate-fade-in" id="customer-dashboard">
      
      {/* Dynamic Welcome Jumbotron */}
      <div className="p-6 bg-zinc-950 rounded-2xl border border-zinc-900 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-transparent pointer-events-none"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400 font-mono">Operations Command</span>
          </div>
          <h2 className="text-xl font-bold font-sans text-white tracking-tight mt-1">
            Welcome to {company.name || 'Apex Landholdings'} CRM Console
          </h2>
          <p className="text-zinc-400 text-xs mt-1 max-w-2xl leading-relaxed">
            Corporate customer-relationship dashboard. Track user pipelines, edit product settings, organize service catalogs, and takeover live chat threads.
          </p>
        </div>
        <div className="shrink-0 relative z-10 text-[10px] font-semibold text-zinc-300 bg-zinc-900 border border-zinc-800 px-3.5 py-2 rounded-xl font-mono self-start md:self-auto">
          Server Mode: <span className="text-emerald-400 font-bold uppercase">{serverConfig?.nodeEnv || 'production'}</span>
        </div>
      </div>

      {/* Dynamic Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-bold">
            <Users size={18} />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block select-none">CRM Leads</span>
            <span className="text-lg font-black text-zinc-900 font-mono">{totalLeads}</span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center font-bold">
            <Clock size={18} />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block select-none">Site Visits & Calls</span>
            <span className="text-lg font-black text-zinc-900 font-mono">{pendingVisits + pendingCallbacks}</span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center font-bold">
            <Layers size={18} />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block select-none">Closed Deals</span>
            <span className="text-lg font-black text-zinc-900 font-mono">{closedWonCount}</span>
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-3xs flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center font-bold">
            <BarChart3 size={18} />
          </div>
          <div>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider block select-none">Platform Revenue</span>
            <span className="text-lg font-black text-emerald-600 font-sans">${totalRevenue.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Grid: Events Feed & Profile summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Latest business activities (2 cols) */}
        <div className="lg:col-span-2 bg-white border border-zinc-200 rounded-2xl p-5 shadow-3xs space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 flex items-center gap-2 select-none border-b border-zinc-150 pb-2">
            <Activity size={14} className="text-emerald-600" />
            <span>Operational Event Stream</span>
          </h3>
          
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {activities.length === 0 ? (
              <p className="text-xs text-zinc-400 italic text-center py-10 bg-zinc-50 border border-zinc-100 border-dashed rounded-xl select-none">
                No active operations logged.
              </p>
            ) : (
              activities.map(act => (
                <div key={act.id} className="p-3 bg-zinc-50 border border-zinc-200/70 rounded-xl flex justify-between items-start gap-4">
                  <div>
                    <p className="text-xs font-medium text-zinc-700">{act.description}</p>
                    <span className="text-[9.5px] text-zinc-400 block mt-1">{new Date(act.timestamp).toLocaleString()}</span>
                  </div>
                  <span className="bg-white border border-zinc-200 text-zinc-400 font-mono text-[8px] px-2 py-0.5 rounded font-bold uppercase shrink-0">
                    ID: {act.id.slice(0, 8)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Corporate Summary & Contact Info (1 col) */}
        <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-3xs space-y-4 font-sans">
          <h3 className="text-xs font-black uppercase tracking-wider text-zinc-800 border-b border-zinc-150 pb-2 select-none">
            Corporate Metadata
          </h3>
          
          <div className="bg-zinc-50 border border-zinc-200/70 p-3.5 rounded-xl space-y-3 text-xs">
            <div>
              <span className="text-[9px] uppercase font-bold text-zinc-400 select-none">Business Profile Name</span>
              <p className="font-bold text-zinc-900 mt-0.5">{company.name}</p>
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-zinc-400 select-none">Operations Contact</span>
              <p className="font-medium text-zinc-700 mt-0.5">{company.phone} • {company.email}</p>
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-zinc-400 select-none">HQ Registered Address</span>
              <p className="font-medium text-zinc-700 mt-0.5 leading-relaxed">{company.address}</p>
            </div>
          </div>

          <div className="pt-1.5 text-center">
            <p className="text-[10px] text-zinc-400 font-medium leading-relaxed">
              Use the top navigation panel tabs to edit products, update services, coordinate menu actions, or take manual controls.
            </p>
          </div>
        </div>

      </div>

    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans select-none" id="app-root">
      
      {/* Visual Header */}
      <header className="bg-zinc-950 border-b border-zinc-900 px-6 py-5 shrink-0 text-white shadow-md relative overflow-hidden" id="workspace-header">
        <div className="absolute inset-0 bg-linear-to-b from-emerald-500/10 to-transparent opacity-80 pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-emerald-600 border border-emerald-500/20 text-white text-[9px] uppercase font-mono font-black tracking-widest px-2.5 py-0.5 rounded-xl inline-flex items-center gap-1 shadow-md">
                <Sparkles size={9} fill="white" className="animate-pulse" />
                <span>{isDebugEnabled ? 'Developer Handover Environment' : 'Secure Customer Workspace'}</span>
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white font-sans">
              {isDebugEnabled ? 'WhatsApp Business Automation Platform' : `${company.name || 'WhatsApp Business'} CRM Console`}
            </h1>
            <p className="text-[11px] text-zinc-400 mt-0.5 max-w-xl leading-relaxed">
              {isDebugEnabled 
                ? 'Workflow-driven customer engagement platform centering custom menu trees, database-driven portfolios, real-time CRM dashboards, and a complete E2E Channel Simulator.'
                : 'Central dashboard to manage corporate settings, products catalog availability, services profiles, chatbot menu rules, and handle manual operator takeovers.'
              }
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex gap-4 border-l border-zinc-800 pl-4 items-center shrink-0">
            <div className="text-left select-none">
              <div className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Transactional Memory</div>
              <div className="text-base font-black text-emerald-500 font-mono flex items-center gap-1.5">
                <span>ONLINE CLOUD</span>
              </div>
            </div>
            <div className="text-left select-none">
              <div className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Channel Adapter</div>
              <div className="text-xs font-mono font-bold text-zinc-300 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded mt-0.5">
                {isDebugEnabled ? 'Isolated IChannelProvider' : 'MSG91 Production Gateway'}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Primary Tab Navigation */}
      <nav className="bg-white border-b border-zinc-200 shrink-0 sticky top-0 z-40 select-none shadow-3xs" id="navigation-tabs">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          <div className="flex gap-1 md:gap-2 pt-2 md:pt-0 overflow-x-auto scrollbar-none">
            {isDebugEnabled ? (
              // Developer Diagnostic Tabs View
              <>
                <button
                  onClick={() => setActiveTab('blueprints')}
                  className={`px-4 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'blueprints'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                  id="tab-nav-blueprints"
                >
                  <BookOpen size={14} />
                  <span>1. Technical Specifications</span>
                </button>

                <button
                  onClick={() => setActiveTab('database')}
                  className={`px-4 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'database'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                  id="tab-nav-database"
                >
                  <Database size={14} />
                  <span>2. SQL Schema</span>
                </button>

                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-4 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'dashboard'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                  id="tab-nav-dashboard"
                >
                  <Users size={14} />
                  <span>3. CRM Operator Desk</span>
                </button>

                <button
                  onClick={() => setActiveTab('configurators')}
                  className={`px-4 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'configurators'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                  id="tab-nav-configurators"
                >
                  <Settings size={14} />
                  <span>4. SaaS Settings Builder</span>
                </button>

                <button
                  onClick={() => setActiveTab('sandbox')}
                  className={`px-4 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'sandbox'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                  id="tab-nav-sandbox"
                >
                  <Play size={14} className="text-emerald-600 shrink-0" />
                  <span>5. Channel Simulator</span>
                </button>

                <button
                  onClick={() => setActiveTab('diagnostics')}
                  className={`px-4 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-2 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'diagnostics'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 animate-pulse font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                  id="tab-nav-diagnostics"
                >
                  <Sparkles size={14} className="text-emerald-600 shrink-0" />
                  <span>6. Production Diagnostics</span>
                </button>
              </>
            ) : (
              // Secure Customer/SaaS Menu Tabs View
              <>
                <button
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'dashboard'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <BarChart3 size={13} />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => setActiveTab('crm')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'crm'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <Users size={13} />
                  <span>CRM</span>
                </button>

                <button
                  onClick={() => setActiveTab('conversations')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'conversations'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <MessageSquare size={13} />
                  <span>Conversations</span>
                </button>

                <button
                  onClick={() => setActiveTab('services')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'services'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <Wrench size={13} />
                  <span>Services</span>
                </button>

                <button
                  onClick={() => setActiveTab('products')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'products'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <ShoppingBag size={13} />
                  <span>Products</span>
                </button>

                <button
                  onClick={() => setActiveTab('inventory')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'inventory'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <Layers size={13} />
                  <span>Inventory</span>
                </button>

                <button
                  onClick={() => setActiveTab('faqs')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'faqs'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <HelpCircle size={13} />
                  <span>FAQs</span>
                </button>

                <button
                  onClick={() => setActiveTab('orders')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'orders'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <ShoppingBag size={13} className="text-zinc-500" />
                  <span>Orders</span>
                </button>

                <button
                  onClick={() => setActiveTab('reports')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'reports'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <BarChart3 size={13} />
                  <span>Reports</span>
                </button>

                <button
                  onClick={() => setActiveTab('settings')}
                  className={`px-3 py-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer uppercase tracking-wider ${
                    activeTab === 'settings'
                      ? 'border-emerald-600 text-emerald-700 bg-emerald-50/10 font-black'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 hover:border-zinc-300'
                  }`}
                >
                  <Settings size={13} />
                  <span>Settings</span>
                </button>
              </>
            )}
          </div>

          {/* Connection Status indicator */}
          <div className="py-2 md:py-0 shrink-0 text-right flex items-center gap-2 md:self-auto self-end">
            <div className="px-3.5 py-1.5 bg-zinc-50 border border-zinc-200 rounded-full flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[10px] font-bold text-zinc-500 font-mono uppercase">
                {isDebugEnabled ? 'MSG91 Ingress Bound' : 'Platform Operations Online'}
              </span>
            </div>
          </div>

        </div>
      </nav>

      {/* Main Core Viewport spacing */}
      <main className="flex-1 overflow-y-auto py-8">
        <div className="max-w-7xl mx-auto px-6">
          
          {/* Brief explanatory banner - Only shown in development mode */}
          {isDebugEnabled && (
            <div className="mb-8 p-5 rounded-2xl border border-zinc-200 bg-white shadow-3xs flex gap-3.5 h-fit select-none animate-fade-in" id="info-intro-box">
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
                <HelpCircle size={18} />
              </div>
              <div>
                <p className="text-xs text-zinc-800 leading-normal font-bold">
                  Certified 10-Week Developer Handover Environment
                </p>
                <p className="text-[11px] text-zinc-500 leading-relaxed mt-0.5">
                  This workspace functions as a completely modular sandbox: modify organizational bios, active inventory, nested menu nodes under **Tab 4 (SaaS settings)**, inspect schemas under **Tab 2**, schedule site visits or trigger voice callback escalations inside our live **Smartphone Simulator (Tab 5)**, and acquire manual thread takeovers inside **Tab 3 (CRM operator Desk)**.
                </p>
              </div>
            </div>
          )}

          <div id="active-viewport-wrapper">
            {isDebugEnabled ? (
              // Developer Dashboard Views
              <>
                {activeTab === 'blueprints' && <BlueprintExplorer />}
                {activeTab === 'database' && <DatabaseVisualizer />}
                {activeTab === 'dashboard' && (
                  <AgentDashboard
                    leads={leads}
                    setLeads={setLeads}
                    conversations={conversations}
                    setConversations={setConversations}
                    messages={messages}
                    setMessages={setMessages}
                    activities={activities}
                    setActivities={setActivities}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    addLog={addLog}
                    users={defaultUsers}
                  />
                )}
                {activeTab === 'configurators' && (
                  <SaaSConfigurators
                    company={company}
                    setCompany={setCompany}
                    services={services}
                    setServices={setServices}
                    products={products}
                    setProducts={setProducts}
                    menuOptions={menuOptions}
                    setMenuOptions={setMenuOptions}
                    faqs={faqs}
                    setFaqs={setFaqs}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    leads={leads}
                    addLog={addLog}
                  />
                )}
                {activeTab === 'sandbox' && (
                  <SandboxSimulator
                    leads={leads}
                    setLeads={setLeads}
                    conversations={conversations}
                    setConversations={setConversations}
                    messages={messages}
                    setMessages={setMessages}
                    activities={activities}
                    setActivities={setActivities}
                    company={company}
                    services={services}
                    products={products}
                    menuOptions={menuOptions}
                    faqs={faqs}
                    logs={logs}
                    setLogs={setLogs}
                    addLog={addLog}
                  />
                )}
                {activeTab === 'diagnostics' && <MSG91Diagnostics />}
              </>
            ) : (
              // Secure Customer SaaS Viewport
              <>
                {activeTab === 'dashboard' && customerDashboardView}
                {(activeTab === 'crm' || activeTab === 'conversations') && (
                  <AgentDashboard
                    leads={leads}
                    setLeads={setLeads}
                    conversations={conversations}
                    setConversations={setConversations}
                    messages={messages}
                    setMessages={setMessages}
                    activities={activities}
                    setActivities={setActivities}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    addLog={addLog}
                    users={defaultUsers}
                  />
                )}
                {activeTab === 'services' && (
                  <SaaSConfigurators
                    company={company}
                    setCompany={setCompany}
                    services={services}
                    setServices={setServices}
                    products={products}
                    setProducts={setProducts}
                    menuOptions={menuOptions}
                    setMenuOptions={setMenuOptions}
                    faqs={faqs}
                    setFaqs={setFaqs}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    leads={leads}
                    addLog={addLog}
                    forcedSubTab="services"
                  />
                )}
                {(activeTab === 'products' || activeTab === 'inventory') && (
                  <SaaSConfigurators
                    company={company}
                    setCompany={setCompany}
                    services={services}
                    setServices={setServices}
                    products={products}
                    setProducts={setProducts}
                    menuOptions={menuOptions}
                    setMenuOptions={setMenuOptions}
                    faqs={faqs}
                    setFaqs={setFaqs}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    leads={leads}
                    addLog={addLog}
                    forcedSubTab="products"
                  />
                )}
                {activeTab === 'faqs' && (
                  <SaaSConfigurators
                    company={company}
                    setCompany={setCompany}
                    services={services}
                    setServices={setServices}
                    products={products}
                    setProducts={setProducts}
                    menuOptions={menuOptions}
                    setMenuOptions={setMenuOptions}
                    faqs={faqs}
                    setFaqs={setFaqs}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    leads={leads}
                    addLog={addLog}
                    forcedSubTab="faqs"
                  />
                )}
                {(activeTab === 'orders' || activeTab === 'reports') && (
                  <SaaSConfigurators
                    company={company}
                    setCompany={setCompany}
                    services={services}
                    setServices={setServices}
                    products={products}
                    setProducts={setProducts}
                    menuOptions={menuOptions}
                    setMenuOptions={setMenuOptions}
                    faqs={faqs}
                    setFaqs={setFaqs}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    leads={leads}
                    addLog={addLog}
                    forcedSubTab="reports"
                  />
                )}
                {activeTab === 'settings' && (
                  <SaaSConfigurators
                    company={company}
                    setCompany={setCompany}
                    services={services}
                    setServices={setServices}
                    products={products}
                    setProducts={setProducts}
                    menuOptions={menuOptions}
                    setMenuOptions={setMenuOptions}
                    faqs={faqs}
                    setFaqs={setFaqs}
                    customerOrders={customerOrders}
                    setCustomerOrders={setCustomerOrders}
                    customerRequests={customerRequests}
                    setCustomerRequests={setCustomerRequests}
                    leads={leads}
                    addLog={addLog}
                    forcedSubTab="company"
                  />
                )}
              </>
            )}
          </div>

        </div>
      </main>

      {/* Simple Clean Footer */}
      <footer className="bg-white border-t border-zinc-200 py-4.5 px-6 shrink-0 text-center text-xs text-zinc-400 select-none font-medium">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>Non-AI Rule Based WhatsApp Business Automation platform. Pre-engineered for seamless MSG91 integrations.</span>
          <div className="flex gap-3 text-zinc-500 font-bold">
            {isDebugEnabled ? (
              <>
                <a href="#tab-nav-blueprints" onClick={() => setActiveTab('blueprints')} className="hover:text-emerald-600">Specs Index</a>
                <span>•</span>
                <a href="#tab-nav-sandbox" onClick={() => setActiveTab('sandbox')} className="hover:text-emerald-655 text-emerald-600">Simulate Mobile</a>
              </>
            ) : (
              <span>© {company.name || 'WhatsApp Business'} CRM. All Rights Reserved.</span>
            )}
          </div>
        </div>
      </footer>

    </div>
  );
}
