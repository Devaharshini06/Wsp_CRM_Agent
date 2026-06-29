import React, { useState } from 'react';
import { BookOpen, Network, Code, Layers, GitBranch, ArrowRight, Server, MessageSquare, Sparkles } from 'lucide-react';

interface BlueprintSection {
  id: string;
  title: string;
  icon: any;
  category: string;
  content: React.ReactNode;
}

export default function BlueprintExplorer() {
  const [activeSectionId, setActiveSectionId] = useState<string>('architecture');

  const SECTIONS: BlueprintSection[] = [
    {
      id: 'architecture',
      title: 'Channel Adapter Architecture',
      icon: Network,
      category: 'Core Design',
      content: (
        <div className="space-y-4 font-sans text-sm text-zinc-700 leading-relaxed">
          <div className="p-4 border border-emerald-100 bg-emerald-50/50 rounded-xl">
            <h4 className="font-bold text-sm text-emerald-950 mb-1">Decoupled Provider Pattern</h4>
            <p className="text-xs text-emerald-800">
              The platform isolates messaging gateways from workflows. Neither MSG91 nor Meta API is referenced inside lead scoring, menu matching, or dynamic query routing logic.
            </p>
          </div>

          <div className="border border-zinc-200 bg-zinc-50 p-5 rounded-2xl">
            <h4 className="font-bold text-xs text-zinc-500 uppercase tracking-wider mb-4">Sequence Flow Diagram</h4>
            <div className="flex flex-col gap-3 font-mono text-[11px]">
              <div className="flex items-center gap-2">
                <span className="w-24 px-2 py-1 bg-zinc-900 text-white rounded text-center shrink-0">Customer</span>
                <span className="text-zinc-400">──► (Replies '3') ──►</span>
                <span className="w-40 px-2 py-1 bg-emerald-100 text-emerald-950 rounded text-center border border-emerald-200 shrink-0 font-bold">MSG91 WhatsApp Port</span>
              </div>
              <div className="pl-28 border-l-2 border-dashed border-zinc-300 py-1">
                <span className="text-xs text-zinc-400 font-sans italic">Adapter standardizes payload...</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-24 shrink-0"></span>
                <span className="text-zinc-400"> ──► (UnifiedMessage) ──►</span>
                <span className="w-40 px-2 py-1 bg-blue-100 text-blue-950 rounded text-center border border-blue-200 shrink-0 font-bold">Conversation Engine</span>
              </div>
              <div className="pl-28 border-l-2 border-dashed border-zinc-300 py-1">
                <span className="text-xs text-zinc-400 font-sans italic">Evaluates Menu Rules against DB...</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-24 shrink-0"></span>
                <span className="text-zinc-400"> ──► (Fetch dynamic query) ──►</span>
                <span className="w-40 px-2 py-1 bg-zinc-200 text-zinc-800 rounded text-center border border-zinc-300 shrink-0 font-bold">Relational SQL Database</span>
              </div>
              <div className="pl-28 border-l-2 border-dashed border-zinc-300 py-1">
                <span className="text-xs text-zinc-400 font-sans italic">Dispatches reply matching Menu Tree...</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-24 text-center text-zinc-400 italic">Outputs reply</span>
                <span className="text-zinc-400"> ◄── (Send Standardized) ◄──</span>
                <span className="w-40 px-2 py-1 bg-emerald-100 text-emerald-950 rounded text-center border border-emerald-200 shrink-0 font-bold">MSG91 WhatsApp Port</span>
              </div>
            </div>
          </div>

          <p className="text-xs text-zinc-500">
            By mapping inbound hooks directly to a standard <code>UnifiedMessage</code> interface, we can swap between MSG91, Telegram Bots, Meta Cloud API, and generic Twilio SMS by adding a single module directory.
          </p>
        </div>
      )
    },
    {
      id: 'contracts',
      title: 'Channel Adapter Interface Contracts',
      icon: Code,
      category: 'Core Design',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 leading-relaxed">
            The Python FastAPI backend isolates network integrations using abstract Base Class providers:
          </p>
          <div className="rounded-xl border border-zinc-200 bg-zinc-950 p-4">
            <pre className="font-mono text-[10.5px] text-zinc-200 overflow-auto whitespace-pre leading-relaxed">
{`# app/core/providers/base.py
from abc import ABC, abstractmethod
from pydantic import BaseModel
from typing import Optional, List

class IncomingMessage(BaseModel):
    provider_message_id: str
    sender_phone: str # Normalized E.164
    sender_name: str
    content: str
    provider_type: str # 'msg91' | 'telegram' | 'sms'
    raw_payload: dict

class OutgoingPayload(BaseModel):
    recipient_phone: str
    content: str
    media_url: Optional[str] = None
    attachment_name: Optional[str] = None

class IChannelProvider(ABC):
    @abstractmethod
    async def parse_webhook(self, request_body: dict) -> IncomingMessage:
        """Standardizes third-party webhook models into our standard internal message schema."""
        pass

    @abstractmethod
    async def send_message(self, pyld: OutgoingPayload) -> bool:
        """Executes custom HTTP requests target to provider gateways."""
        pass`}
            </pre>
          </div>
          <p className="text-xs text-zinc-500 italic">
            All dynamic menu logic consumes ONLY subclass implementations of the above interface via Dependency Injection.
          </p>
        </div>
      )
    },
    {
      id: 'apis',
      title: 'FastAPI Rest API Layout',
      icon: Layers,
      category: 'System Design',
      content: (
        <div className="space-y-4">
          <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white">
            <table className="w-full text-left text-xs font-sans text-zinc-700">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
                  <th className="p-3">Route</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                <tr>
                  <td className="p-3 font-mono font-bold text-zinc-900">/api/v1/webhooks/msg91</td>
                  <td className="p-3"><span className="bg-blue-50 text-blue-800 border border-blue-105 font-bold px-1.5 py-0.5 rounded text-[10px]">POST</span></td>
                  <td className="p-3">Ingests active WhatsApp user replies. Roots incoming phone to dynamic menu rules.</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono font-bold text-zinc-900">/api/v1/companies/profile</td>
                  <td className="p-3"><span className="bg-purple-50 text-purple-800 border border-purple-105 font-bold px-1.5 py-0.5 rounded text-[10px]">PATCH</span></td>
                  <td className="p-3">Updates master organizational profile returned under 'About Us' menus.</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono font-bold text-zinc-900">/api/v1/menus/builder</td>
                  <td className="p-3"><span className="bg-emerald-50 text-emerald-800 border border-emerald-105 font-bold px-1.5 py-0.5 rounded text-[10px]">PUT</span></td>
                  <td className="p-3">Commits custom tree layouts with nested menu nodes and static/dynamic action pathways.</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono font-bold text-zinc-900">/api/v1/leads/pipeline</td>
                  <td className="p-3"><span className="bg-zinc-100 text-zinc-800 border border-zinc-250 font-bold px-1.5 py-0.5 rounded text-[10px]">GET</span></td>
                  <td className="p-3">Drives visual CRM dashboard grid. Loads customer status, assignees, and timestamps.</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono font-bold text-zinc-900">/api/v1/conversations/{`{id}`}</td>
                  <td className="p-3"><span className="bg-purple-50 text-purple-800 border border-purple-105 font-bold px-1.5 py-0.5 rounded text-[10px]">PATCH</span></td>
                  <td className="p-3">Locks chat to human operator, mute automatic reply parsing. Handles manual override messages.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )
    },
    {
      id: 'hierarchy',
      title: 'Server Folder Structure',
      icon: Server,
      category: 'System Design',
      content: (
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 leading-relaxed">
            FastAPI + SQLAlchemy project architecture structure:
          </p>
          <div className="rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-[11px] text-zinc-200 leading-relaxed">
{`whatsapp-automation-engine/
├── app/
│   ├── main.py                 # FastAPI application bootstrapper
│   ├── api/
│   │   ├── v1/
│   │   │   ├── endpoints/
│   │   │   │   ├── webhooks.py # Standard Webhook receivers for Meta & MSG91
│   │   │   │   ├── leads.py    # Leads pipeline & stage managers
│   │   │   │   └── admin.py    # Admin menu builders & FAQs APIs
│   ├── core/
│   │   ├── config.py           # Environment secrets validator
│   │   └── providers/
│   │       ├── base.py         # Abstract interface contracts (IChannelProvider)
│   │       ├── msg91.py        # MSG91 WhatsApp Provider payload formatter
│   │       ├── telegram.py     # Telegram HTTP gateway adapter
│   │       └── mock_sms.py     # Clean fallback SMS logger
│   ├── db/
│   │   ├── session.py          # SQL Database pool connections engine
│   │   ├── base_class.py       # Declarative base mappings (SQLAlchemy)
│   │   └── models/             # Contains Python representations of 11 tables
│   ├── services/
│   │   ├── engine.py           # Dynamic Workflow State machine parsing inputs
│   │   └── notification.py     # Escalation alerts triggering (Slack, Mail, SMS)
├── tests/                      # Pytest automation test hooks
├── alembic/                    # Database structural migrations folder
├── requirements.txt            # Python dependencies lists (FastAPI, psycopg2-binary)
└── Dockerfile                  # Multi-stage production virtualization script`}
          </div>
        </div>
      )
    },
    {
      id: 'lifecycle',
      title: 'Lead Lifecycle Management',
      icon: GitBranch,
      category: 'Workflows',
      content: (
        <div className="space-y-4 text-sm text-zinc-700 leading-relaxed">
          <p>
            Customer status updates in real-time according to rule-based actions selected on their mobile devices:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-3 border border-zinc-200 bg-white rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 block uppercase mb-1">1. Capture / New</span>
              <p className="text-xs">
                Excel imports or inbound hello initiates lead entity default status to <strong>New 🔵</strong>.
              </p>
            </div>
            <div className="p-3 border border-emerald-200 bg-emerald-50/20 rounded-xl">
              <span className="text-[10px] font-bold text-emerald-605 text-emerald-600 block uppercase mb-1">2. Engagement</span>
              <p className="text-xs">
                Browsing services or fetching pricing items automatically shifts status value to <strong>Interested 🟡</strong>.
              </p>
            </div>
            <div className="p-3 border border-blue-200 bg-blue-50/20 rounded-xl">
              <span className="text-[10px] font-bold text-blue-600 block uppercase mb-1">3. Escalation Lock</span>
              <p className="text-xs">
                Selecting Callback or Site Visit changes status to <strong>Requested 🟣</strong>, disabling auto-BOT.
              </p>
            </div>
            <div className="p-3 border border-zinc-200 bg-zinc-950 text-white rounded-xl">
              <span className="text-[10px] font-bold text-zinc-400 block uppercase mb-1">4. Resolution</span>
              <p className="text-xs">
                Representative takes manual takeover in CRM dashboard to push status to <strong>Won 🟢 / Lost 🔴</strong>.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'ai-strategy',
      title: 'Future AI Integration Blueprint',
      icon: Sparkles,
      category: 'Roadmap',
      content: (
        <div className="space-y-4 text-xs md:text-sm text-zinc-700 leading-relaxed">
          <div className="p-4 border border-indigo-150 bg-indigo-50/30 rounded-xl flex gap-3 h-fit">
            <Sparkles className="text-indigo-600 self-start shrink-0 animate-pulse" size={18} />
            <div>
              <h4 className="font-bold text-sm text-indigo-950 mb-1">Hybrid Deterministic AI Pipeline</h4>
              <p className="text-xs text-indigo-900 leading-relaxed">
                By maintaining a rule-based core, AI should never generate hallucinated prices or custom promises. Instead, Gemini acts as an **Intent routing classifier** and **semantic NLP wrapper** over the menu.
              </p>
            </div>
          </div>

          <p>
            When the business decides to toggle AI on, the workspace routes queries via a **Tiered Intent Router**:
          </p>

          <ol className="space-y-3 pl-4 list-decimal text-xs">
            <li>
              <strong>NLP Intent Classification:</strong> Instead of strict keyword checking, user's query ("Could you show me what services you offer?") is sent to models/gemini-3.5-flash to map intents directly to standard Menu Option Keys (e.g. returns <code>"intent": "option_2_services"</code>).
            </li>
            <li>
              <strong>FAQ Extraction:</strong> Free-text queries are categorized and queried against vectorized FAQ blocks. The model formats answers strictly quoting the database <code>faqs</code> rows (ensuring compliance and preventing legal liability).
            </li>
            <li>
              <strong>System Safety Fallback:</strong> If customer intent is highly complex (e.g. complaints or customized parameters), the routing pipeline instantly invokes <code>escalate_agent</code> to transition status and lock the conversation to operator screen.
            </li>
          </ol>
        </div>
      )
    }
  ];

  const activeSection = SECTIONS.find(s => s.id === activeSectionId) || SECTIONS[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="blueprint-explorer-root">
      {/* Sidebar - 3 Columns */}
      <div className="lg:col-span-3 flex flex-col gap-2 select-none">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-404 pl-2 mb-1 flex items-center gap-1.5 text-zinc-400">
          <BookOpen size={13} className="text-emerald-500" />
          <span>SaaS System Specifications</span>
        </span>
        <div className="flex flex-col gap-1.5">
          {SECTIONS.map((sec) => {
            const IconComp = sec.icon;
            const isSelected = sec.id === activeSectionId;
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSectionId(sec.id)}
                className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition-all duration-150 flex items-center gap-2.5 cursor-pointer ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-650 text-zinc-600 hover:bg-zinc-50'
                }`}
                id={`blueprint-nav-${sec.id}`}
              >
                <IconComp size={15} className={isSelected ? 'text-emerald-600 animate-pulse' : 'text-zinc-400'} />
                <span>{sec.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Panel Content - 9 Columns */}
      <div className="lg:col-span-9 bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs" id="blueprint-viewer-panel">
        <div className="border-b border-zinc-100 pb-3 mb-4 select-none">
          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
            {activeSection.category}
          </span>
          <h2 className="text-lg font-bold text-zinc-900 tracking-tight mt-1.5 flex items-center gap-1.5">
            <span>{activeSection.title}</span>
          </h2>
        </div>

        <div className="min-h-[280px]">
          {activeSection.content}
        </div>
      </div>
    </div>
  );
}
