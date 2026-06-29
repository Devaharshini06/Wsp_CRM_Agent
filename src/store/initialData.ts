import { CompanySettings, ServiceItem, ProductItem, MenuOption, FaqItem, Lead, Conversation, Message, Activity, User } from '../types';

export const defaultCompany: CompanySettings = {
  name: "Apex Horizons Landholdings",
  description: "Pre-certified premium township and commercial land developers. Committed to structural integrity, ecological greenbelts, and zero-liability clear land titles.",
  email: "connect@apexhorizons.com",
  phone: "+91 91100 88800",
  address: "Tower C-502, Tech City Core, Gurgaon, Haryana, 122018",
  website: "https://apexhorizons.com"
};

export const defaultServices: ServiceItem[] = [
  {
    id: "srv-1",
    name: "Suburban Plots Appraisals",
    description: "Personalized premium plot valuations and sizing alignments within Metro high-growth sectors. Includes virtual visual mapping and drainage readiness checks.",
    imageKeyword: "residential_land",
    attachmentName: "residential_plannings_v3.pdf"
  },
  {
    id: "srv-2",
    name: "High-Traffic Retail Placement",
    description: "Siting parameters and commercial demographic modeling for retail kiosks and anchor franchises. Designed to capture critical footfall indices.",
    imageKeyword: "commercial_retail",
    attachmentName: "retail_franchise_packet.zip"
  },
  {
    id: "srv-3",
    name: "Luxury Farmhouse Plots",
    description: "Vast exclusive acreage with modular water harvesters, backup solar grids, and fully demarcated physical border concrete fencing.",
    imageKeyword: "luxury_villas",
    attachmentName: "luxury_villa_brochure.pdf"
  }
];

export const defaultProducts: ProductItem[] = [
  {
    id: "prod-1",
    name: "Corner Plot, Block A (600 sq.yd.)",
    price: 85000,
    currency: "INR",
    isAvailable: true,
    stockQuantity: 12,
    description: "East-facing double-sided access with a 12m wide sector feeder road. Immediate construction clearance."
  },
  {
    id: "prod-2",
    name: "Premium Avenue Plot, Block C (455 sq.yd.)",
    price: 64000,
    currency: "INR",
    isAvailable: true,
    stockQuantity: 8,
    description: "Direct frontage facing Central Park Eco-Reserve. High appreciation potential."
  },
  {
    id: "prod-3",
    name: "Commercial Space No. 12 (1,200 sq.ft.)",
    price: 155000,
    currency: "INR",
    isAvailable: false,
    stockQuantity: 0,
    description: "High-yield commercial bay perfect for automated bank kiosks, pharmacies, or organic cafés."
  },
  {
    id: "prod-4",
    name: "Suburban Plot, Block E (300 sq.yd.)",
    price: 39000,
    currency: "INR",
    isAvailable: true,
    stockQuantity: 15,
    description: "Ideal introductory plot for customized multi-generational building templates."
  }
];

export const defaultMenuOptions: MenuOption[] = [
  {
    id: "menu-1",
    key: "1",
    label: "About Apex Landholdings",
    actionType: "text_response",
    responseContent: "Apex Horizons Landholdings is Gurgaon's leading developer of green townships. We hold 200+ acres of fully-zoned residential land and hold key credit ratings from state banks. Contact: connect@apexhorizons.com",
    parentOptionId: null,
    order: 1
  },
  {
    id: "menu-2",
    key: "2",
    label: "Explore Premium Services portfolio",
    actionType: "list_services",
    responseContent: "Retrieving dynamic Services registry from our database...",
    parentOptionId: null,
    order: 2
  },
  {
    id: "menu-3",
    key: "3",
    label: "View Current Inventory & Pricing",
    actionType: "list_products",
    responseContent: "Fetching real-time product inventory database availability logs...",
    parentOptionId: null,
    order: 3
  },
  {
    id: "menu-4",
    key: "4",
    label: "Browse Common FAQs",
    actionType: "list_faqs",
    responseContent: "Opening company FAQ catalog. Please enter dynamic sub-menu options:",
    parentOptionId: null,
    order: 4
  },
  {
    id: "menu-5",
    key: "5",
    label: "Schedule Immediate Site Visit (Escalation)",
    actionType: "escalate_visit",
    responseContent: "Connecting with our Site Coordinator scheduling terminal...",
    parentOptionId: null,
    order: 5
  },
  {
    id: "menu-6",
    key: "6",
    label: "Request Voice Callback (Escalation)",
    actionType: "escalate_callback",
    responseContent: "Your details will immediately queue to our automated callback dialer...",
    parentOptionId: null,
    order: 6
  },
  {
    id: "menu-7",
    key: "7",
    label: "Talk to Live Representative (Escalation)",
    actionType: "escalate_agent",
    responseContent: "Halting automation sequence and locking thread to live agent desk...",
    parentOptionId: null,
    order: 7
  }
];

export const defaultFaqs: FaqItem[] = [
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
];

export const defaultLeads: Lead[] = [
  {
    id: "ld-1",
    name: "Jane Miller",
    phone: "+919876543210",
    email: "jane.miller@gmail.com",
    status: "visit_requested",
    assignedAgent: "Admin",
    lastInteraction: "2026-06-22T02:10:00Z",
    notes: "Completed digital menu survey and submitted a request for a physical Site Visit on Friday. Highly interested in premium corner plots in Sector-3.",
    createdAt: "2026-06-21T10:00:00Z"
  },
  {
    id: "ld-2",
    name: "Vikram Singh",
    phone: "+919812345670",
    email: "v.singh@gmail.com",
    status: "callback_requested",
    assignedAgent: "Admin",
    lastInteraction: "2026-06-22T02:05:00Z",
    notes: "Exceeded dynamic BOT limits after asking detailed questions about legal search reports. Automated webhook created Callback status.",
    createdAt: "2026-06-21T11:15:00Z"
  },
  {
    id: "ld-3",
    name: "Richard Green",
    phone: "+919123456789",
    email: "r.green@yahoo.com",
    status: "new",
    assignedAgent: "Admin",
    lastInteraction: "2026-06-22T00:30:00Z",
    notes: "Excel imported lead. System initiated dynamic welcome prompt, customer replied once asking about general location coordinates.",
    createdAt: "2026-06-22T00:00:00Z"
  }
];

export const defaultConversations: Conversation[] = [
  {
    id: "con-1",
    leadId: "ld-1",
    leadName: "Jane Miller",
    leadPhone: "+919876543210",
    currentMenuNodeId: null,
    isEscalated: true,
    provider: "msg91",
    unreadCount: 0,
    lastMessageAt: "2026-06-22T02:10:00Z"
  },
  {
    id: "con-2",
    leadId: "ld-2",
    leadName: "Vikram Singh",
    leadPhone: "+919812345670",
    currentMenuNodeId: null,
    isEscalated: true,
    provider: "telegram",
    unreadCount: 1,
    lastMessageAt: "2026-06-22T02:05:00Z"
  },
  {
    id: "con-3",
    leadId: "ld-3",
    leadName: "Richard Green",
    leadPhone: "+919123456789",
    currentMenuNodeId: null,
    isEscalated: false,
    provider: "sms",
    unreadCount: 0,
    lastMessageAt: "2026-06-22T00:30:00Z"
  }
];

export const defaultMessages: Message[] = [
  {
    id: "msg-1",
    conversationId: "con-1",
    senderType: "system_bot",
    senderName: "Apex Auto-Service",
    content: "Welcome to Apex Horizons Landholdings!\n\n1. About Apex Landholdings\n2. Explore Premium Services portfolio\n3. View Current Inventory & Pricing\n4. Browse Common FAQs\n5. Schedule Immediate Site Visit (Escalation)\n6. Request Voice Callback (Escalation)\n7. Talk to Live Representative (Escalation)\n\nPlease respond with the option number you wish to explore.",
    timestamp: "2026-06-21T10:00:00Z"
  },
  {
    id: "msg-2",
    conversationId: "con-1",
    senderType: "customer",
    senderName: "Jane Miller",
    content: "5",
    timestamp: "2026-06-21T10:02:00Z"
  },
  {
    id: "msg-3",
    conversationId: "con-1",
    senderType: "system_bot",
    senderName: "Apex Auto-Service",
    content: "Connecting with our Site Coordinator scheduling terminal...\n\nPlease enter your desired Site Visit Date & Time (e.g., Friday 3:00 PM) to confirm.",
    timestamp: "2026-06-21T10:02:30Z"
  },
  {
    id: "msg-4",
    conversationId: "con-1",
    senderType: "customer",
    senderName: "Jane Miller",
    content: "Friday 3:00 PM",
    timestamp: "2026-06-21T10:03:00Z"
  },
  {
    id: "msg-5",
    conversationId: "con-1",
    senderType: "system_bot",
    senderName: "Apex Auto-Service",
    content: "Your Site Visit schedule has been successfully filed in our PostgreSQL CRM.\n\nStatus transition active: Visit Requested 🟢\nAssigning lead manager. A representative is joining the thread to wrap documentation.",
    timestamp: "2026-06-21T10:03:15Z"
  },
  {
    id: "msg-6",
    conversationId: "con-1",
    senderType: "agent",
    senderName: "Admin",
    content: "Hello Jane, I'm an Admin. I've received your request for Sector-3 site visit this Friday at 3:00 PM. I am setting it up with our on-site team, and I will SMS you the digital pass. Do you need a cab pickup?",
    timestamp: "2026-06-22T02:10:00Z"
  }
];

export const defaultActivities: Activity[] = [
  {
    id: "act-1",
    leadId: "ld-1",
    type: "import",
    description: "Imported from excel_upload parsing stream.",
    timestamp: "2026-06-21T10:00:00Z"
  },
  {
    id: "act-2",
    leadId: "ld-1",
    type: "menu_click",
    description: "Triggered dynamic menu: option '5' - Schedule Immediate Site Visit.",
    timestamp: "2026-06-21T10:02:00Z"
  },
  {
    id: "act-3",
    leadId: "ld-1",
    type: "escalation",
    description: "Escalated thread to manual agent queue after requesting Friday 3:00 PM slot.",
    timestamp: "2026-06-21T10:03:15Z"
  },
  {
    id: "act-4",
    leadId: "ld-1",
    type: "manual_message",
    description: "Admin replied manually to finalize site tour arrangements.",
    timestamp: "2026-06-22T02:10:00Z"
  }
];

export const defaultUsers: User[] = [
  { id: "usr-1", name: "Admin", role: "admin", status: "online" }
];
