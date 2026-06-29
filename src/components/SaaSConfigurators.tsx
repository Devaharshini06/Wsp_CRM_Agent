import React, { useState, useEffect } from 'react';
import { CompanySettings, ServiceItem, ProductItem, MenuOption, FaqItem, Lead, CustomerOrder, CustomerRequest } from '../types';
import { Settings, Wrench, ShoppingBag, FolderTree, HelpCircle, Save, Plus, Trash2, Edit3, CheckCircle, ExternalLink, RefreshCw, BarChart3, TrendingUp, FileSpreadsheet, Download, CalendarRange, Filter, AlertCircle, ShoppingCart, X } from 'lucide-react';
import { API } from '../lib/api';

interface SaaSConfiguratorsProps {
  company: CompanySettings;
  setCompany: React.Dispatch<React.SetStateAction<CompanySettings>>;
  services: ServiceItem[];
  setServices: React.Dispatch<React.SetStateAction<ServiceItem[]>>;
  products: ProductItem[];
  setProducts: React.Dispatch<React.SetStateAction<ProductItem[]>>;
  menuOptions: MenuOption[];
  setMenuOptions: React.Dispatch<React.SetStateAction<MenuOption[]>>;
  faqs: FaqItem[];
  setFaqs: React.Dispatch<React.SetStateAction<FaqItem[]>>;
  customerOrders: CustomerOrder[];
  setCustomerOrders: React.Dispatch<React.SetStateAction<CustomerOrder[]>>;
  customerRequests?: CustomerRequest[];
  setCustomerRequests?: React.Dispatch<React.SetStateAction<CustomerRequest[]>>;
  leads: Lead[];
  addLog: (type: 'api_req' | 'api_res' | 'webhook_in' | 'db_write' | 'system' | 'flow_trigger', title: string, message: string, details?: any) => void;
  forcedSubTab?: 'company' | 'services' | 'products' | 'menu' | 'faqs' | 'reports';
}

export default function SaaSConfigurators({
  company,
  setCompany,
  services,
  setServices,
  products,
  setProducts,
  menuOptions,
  setMenuOptions,
  faqs,
  setFaqs,
  customerOrders,
  setCustomerOrders,
  customerRequests = [],
  setCustomerRequests,
  leads,
  addLog,
  forcedSubTab
}: SaaSConfiguratorsProps) {
  const [activeSubTab, setActiveSubTab] = useState<'company' | 'services' | 'products' | 'menu' | 'faqs' | 'reports'>('company');

  useEffect(() => {
    if (forcedSubTab) {
      setActiveSubTab(forcedSubTab);
    }
  }, [forcedSubTab]);

  // Form states - Company
  const [compForm, setCompForm] = useState<CompanySettings>({ ...company });
  const [saveNotify, setSaveNotify] = useState(false);

  // Form states - Services
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvDesc, setNewSrvDesc] = useState('');
  const [newSrvAttachment, setNewSrvAttachment] = useState('brochure.pdf');

  // Form states - Products
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState<number>(50);
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdStock, setNewProdStock] = useState<number>(10);

  // Edit Product states
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdPrice, setEditProdPrice] = useState<number>(0);
  const [editProdStock, setEditProdStock] = useState<number>(10);
  const [editProdDesc, setEditProdDesc] = useState('');
  const [editProdIsAvailable, setEditProdIsAvailable] = useState<boolean>(true);

  // Reports & Analytics filter states
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterProduct, setFilterProduct] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  // Reports & Analytics loading & error states
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);

  // 1. Fetching and Polling data for real-time automatic updates
  useEffect(() => {
    let isMounted = true;
    const pollData = async () => {
      try {
        const [freshOrders, freshReqs, freshProducts] = await Promise.all([
          API.getCustomerOrders(),
          API.getCustomerRequests(),
          API.getProducts()
        ]);
        if (isMounted) {
          setCustomerOrders(freshOrders);
          if (setCustomerRequests) {
            setCustomerRequests(freshReqs);
          }
          if (!editingProductId) {
            setProducts(freshProducts);
          }
          setReportsLoading(false);
          setReportsError(null);
        }
      } catch (e: any) {
        console.error("Failed to poll customer real-time data:", e);
        if (isMounted && activeSubTab === 'reports') {
          setReportsError(e.message || "Failed to retrieve real-time data from database.");
          setReportsLoading(false);
        }
      }
    };

    if (activeSubTab === 'reports') {
      setReportsLoading(true);
    }
    pollData();
    const interval = setInterval(pollData, 4000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [activeSubTab, setCustomerOrders, setProducts, setCustomerRequests, editingProductId]);

  // Form states - Menu Option editing
  const [selectedMenuNodeId, setSelectedMenuNodeId] = useState<string | null>(menuOptions[0]?.id || null);
  const [editMenuLabel, setEditMenuLabel] = useState('');
  const [editMenuActionType, setEditMenuActionType] = useState<'text_response' | 'list_services' | 'list_products' | 'list_faqs' | 'escalate_visit' | 'escalate_callback' | 'escalate_agent'>('text_response');
  const [editMenuResponse, setEditMenuResponse] = useState('');
  const [newMenuKey, setNewMenuKey] = useState('');
  const [newMenuLabel, setNewMenuLabel] = useState('');

  // Form states - FAQs
  const [newFaqCat, setNewFaqCat] = useState('General');
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

  // Handlers - Company Profile Save
  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await API.updateCompany(compForm);
      setCompany(updated);
      addLog('db_write', 'SQL Company Update', 'UPDATE companies SET name, description, address, website, email WHERE id = master_uuid;', updated);
      setSaveNotify(true);
      setTimeout(() => setSaveNotify(false), 3000);
    } catch (err: any) {
      alert("Error saving company profile: " + err.message);
    }
  };

  const handleResolveRequest = async (id: string) => {
    try {
      addLog('api_req', 'PUT /api/customer-requests/' + id, 'Resolving customer request to completed status.');
      const updated = await API.updateCustomerRequest(id, { status: 'completed' });
      if (setCustomerRequests) {
        setCustomerRequests(prev => prev.map(r => r.id === id ? updated : r));
      }
      addLog('api_res', 'PUT /api/customer-requests/' + id, 'Customer request resolved successfully.');
    } catch (err: any) {
      console.error("Failed to resolve customer request:", err);
      addLog('system', 'Error resolving customer request', err.message);
    }
  };

  // Handlers - Services Add / Delete
  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrvName.trim() || !newSrvDesc.trim()) return;
    const newSrv: Partial<ServiceItem> = {
      name: newSrvName,
      description: newSrvDesc,
      imageKeyword: "custom_service",
      attachmentName: newSrvAttachment
    };
    try {
      const created = await API.createService(newSrv);
      setServices(prev => [...prev, created]);
      addLog('db_write', 'SQL Insert Service', `INSERT INTO services (name, description, attachment) VALUES ('${newSrvName}', ..., '${newSrvAttachment}');`);
      setNewSrvName('');
      setNewSrvDesc('');
      setNewSrvAttachment('brochure.pdf');
    } catch (err: any) {
      alert("Error saving service: " + err.message);
    }
  };

  const handleDeleteService = async (id: string, srvName: string) => {
    try {
      await API.deleteService(id);
      setServices(prev => prev.filter(s => s.id !== id));
      addLog('db_write', 'SQL Delete Service', `DELETE FROM services WHERE id = '${id}';`, { srvName });
    } catch (err: any) {
      alert("Error deleting service: " + err.message);
    }
  };

  // Handlers - Products Add / Delete / Toggle / Edit
  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    const isAvailable = newProdStock > 0;
    const newProd: Partial<ProductItem> = {
      name: newProdName,
      price: newProdPrice,
      currency: "INR",
      isAvailable: isAvailable,
      stockQuantity: newProdStock,
      description: newProdDesc
    };
    try {
      const created = await API.createProduct(newProd);
      setProducts(prev => [...prev, created]);
      addLog('db_write', 'SQL Insert Product', `INSERT INTO products (name, price, stock_quantity, is_available) VALUES ('${newProdName}', ${newProdPrice}, ${newProdStock}, ${isAvailable});`);
      setNewProdName('');
      setNewProdPrice(50);
      setNewProdStock(10);
      setNewProdDesc('');
    } catch (err: any) {
      alert("Error saving product item: " + err.message);
    }
  };

  const handleDeleteProduct = async (id: string, prodName: string) => {
    try {
      await API.deleteProduct(id);
      setProducts(prev => prev.filter(p => p.id !== id));
      addLog('db_write', 'SQL Delete Product', `DELETE FROM products WHERE id = '${id}';`, { prodName });
    } catch (err: any) {
      alert("Error deleting product item: " + err.message);
    }
  };

  const toggleProductAvailability = async (id: string) => {
    const product = products.find(p => p.id === id);
    if (!product) return;
    const nextState = !product.isAvailable;
    const nextStock = nextState ? (product.stockQuantity > 0 ? product.stockQuantity : 10) : 0;
    try {
      const updated = await API.updateProduct(id, { 
        isAvailable: nextState,
        stockQuantity: nextStock 
      });
      setProducts(prev => prev.map(p => p.id === id ? updated : p));
      addLog('db_write', 'SQL Update Product Stock', `UPDATE products SET is_available = ${nextState}, stock_quantity = ${nextStock} WHERE id = '${id}';`);
    } catch (err: any) {
      alert("Error updating product stock status: " + err.message);
    }
  };

  const startEditingProduct = (p: ProductItem) => {
    setEditingProductId(p.id);
    setEditProdName(p.name);
    setEditProdPrice(p.price);
    setEditProdStock(p.stockQuantity);
    setEditProdDesc(p.description);
    setEditProdIsAvailable(p.isAvailable);
  };

  const handleUpdateProduct = async (id: string) => {
    if (!editProdName.trim()) return;
    const isAvailable = editProdStock > 0 ? editProdIsAvailable : false;
    try {
      const updated = await API.updateProduct(id, {
        name: editProdName,
        description: editProdDesc,
        price: editProdPrice,
        stockQuantity: editProdStock,
        isAvailable: isAvailable,
        currency: "INR"
      });
      setProducts(prev => prev.map(p => p.id === id ? updated : p));
      setEditingProductId(null);
      addLog('db_write', 'SQL Update Product', `UPDATE products SET name = '${editProdName}', description = '${editProdDesc}', price = ${editProdPrice}, stock_quantity = ${editProdStock}, is_available = ${isAvailable} WHERE id = '${id}';`);
    } catch (err: any) {
      alert("Error updating product: " + err.message);
    }
  };

  // Handlers - FAQ Add / Delete
  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaqQ.trim() || !newFaqA.trim()) return;
    const newFaq: Partial<FaqItem> = {
      category: newFaqCat,
      question: newFaqQ,
      answer: newFaqA
    };
    try {
      const created = await API.createFaq(newFaq);
      setFaqs(prev => [...prev, created]);
      addLog('db_write', 'SQL Insert FAQ', `INSERT INTO faqs (category, question, answer) VALUES ('${newFaqCat}', ..., ...);`);
      setNewFaqQ('');
      setNewFaqA('');
    } catch (err: any) {
      alert("Error saving FAQ item: " + err.message);
    }
  };

  const handleDeleteFaq = async (id: string) => {
    try {
      await API.deleteFaq(id);
      setFaqs(prev => prev.filter(f => f.id !== id));
      addLog('db_write', 'SQL Delete FAQ', `DELETE FROM faqs WHERE id = '${id}';`);
    } catch (err: any) {
      alert("Error deleting FAQ item: " + err.message);
    }
  };

  // Handlers - Menu Node select & save
  const handleSelectMenuNode = (nodeId: string) => {
    setSelectedMenuNodeId(nodeId);
    const node = menuOptions.find(mo => mo.id === nodeId);
    if (node) {
      setEditMenuLabel(node.label);
      setEditMenuActionType(node.actionType);
      setEditMenuResponse(node.responseContent);
    }
  };

  const handleUpdateMenuNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMenuNodeId) return;
    try {
      const updated = await API.updateMenuOption(selectedMenuNodeId, {
        label: editMenuLabel,
        actionType: editMenuActionType,
        responseContent: editMenuResponse
      });
      setMenuOptions(prev => prev.map(mo => mo.id === selectedMenuNodeId ? updated : mo));
      addLog('db_write', 'SQL Update MenuItem', `UPDATE menu_items SET label = '${editMenuLabel}', action_type = '${editMenuActionType}' WHERE id = '${selectedMenuNodeId}';`);
      alert(`Menu node "${editMenuLabel}" successfully updated and persisted in SQL database!`);
    } catch (err: any) {
      alert("Error updating menu node: " + err.message);
    }
  };

  const handleAddMenuNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenuKey.trim() || !newMenuLabel.trim()) return;

    // Check key collision
    if (menuOptions.find(mo => mo.key === newMenuKey.trim())) {
      alert(`Menu digit "${newMenuKey}" already mapped in table columns! Please use a unique string.`);
      return;
    }

    const nextOrder = menuOptions.length + 1;
    const newNode: Partial<MenuOption> = {
      key: newMenuKey.trim(),
      label: newMenuLabel.trim(),
      actionType: 'text_response',
      responseContent: `You selected option for ${newMenuLabel.trim()}. Customize this static copy.`,
      parentOptionId: null,
      order: nextOrder
    };

    try {
      const created = await API.createMenuOption(newNode);
      setMenuOptions(prev => [...prev, created].sort((a, b) => a.order - b.order));
      addLog('db_write', 'SQL Insert MenuItem', `INSERT INTO menu_items (key, label, action_type, order) VALUES ('${newMenuKey.trim()}', '${newMenuLabel.trim()}', 'text_response', ${nextOrder});`);
      setNewMenuKey('');
      setNewMenuLabel('');
      setSelectedMenuNodeId(created.id);
      handleSelectMenuNode(created.id);
    } catch (err: any) {
      alert("Error creating menu node: " + err.message);
    }
  };

  const handleDeleteMenuNode = async (id: string) => {
    if (menuOptions.length <= 1) {
      alert("At least one menu item must exist in database to avoid rendering empty welcome payloads!");
      return;
    }
    const target = menuOptions.find(mo => mo.id === id);
    try {
      await API.deleteMenuOption(id);
      setMenuOptions(prev => prev.filter(mo => mo.id !== id));
      addLog('db_write', 'SQL Delete MenuItem', `DELETE FROM menu_items WHERE id = '${id}';`);
      setSelectedMenuNodeId(menuOptions.find(mo => mo.id !== id)?.id || null);
    } catch (err: any) {
      alert("Error deleting menu node: " + err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="saas-configuration-hub">
      
      {/* Configuration Nav Rail */}
      <div className="lg:col-span-3 flex flex-col gap-2 select-none">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 pl-2 mb-1 flex items-center gap-1.5">
          <Settings size={13} className="text-emerald-500" />
          <span>Tenant Workspaces</span>
        </span>
        
        <div className="flex flex-col gap-1.5">
          <button
            onClick={() => setActiveSubTab('company')}
            className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
              activeSubTab === 'company'
                ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Settings size={14} className={activeSubTab === 'company' ? 'text-emerald-600' : 'text-zinc-400'} />
              <span>1. Company Registry</span>
            </div>
          </button>
          
          <button
            onClick={() => setActiveSubTab('services')}
            className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
              activeSubTab === 'services'
                ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Wrench size={14} className={activeSubTab === 'services' ? 'text-emerald-600' : 'text-zinc-400'} />
              <span>2. Services Portfolio</span>
            </div>
            <span className="bg-zinc-100 text-zinc-500 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">{services.length}</span>
          </button>
          
          <button
            onClick={() => setActiveSubTab('products')}
            className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
              activeSubTab === 'products'
                ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <ShoppingBag size={14} className={activeSubTab === 'products' ? 'text-emerald-600' : 'text-zinc-400'} />
              <span>3. Product & Prices</span>
            </div>
            <span className="bg-zinc-100 text-zinc-500 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">{products.length}</span>
          </button>
          
          <button
            onClick={() => setActiveSubTab('menu')}
            className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
              activeSubTab === 'menu'
                ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <FolderTree size={14} className={activeSubTab === 'menu' ? 'text-emerald-600 animate-bounce' : 'text-zinc-400'} />
              <span>4. Dynamic Menu Flow</span>
            </div>
            <span className="bg-emerald-100 text-emerald-700 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">Flow Builder</span>
          </button>
          
          <button
            onClick={() => setActiveSubTab('faqs')}
            className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
              activeSubTab === 'faqs'
                ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <HelpCircle size={14} className={activeSubTab === 'faqs' ? 'text-emerald-600' : 'text-zinc-400'} />
              <span>5. FAQ Knowledge Base</span>
            </div>
            <span className="bg-zinc-100 text-zinc-500 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">{faqs.length}</span>
          </button>

          <button
            onClick={() => setActiveSubTab('reports')}
            className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
              activeSubTab === 'reports'
                ? 'border-emerald-500 bg-emerald-50/40 text-emerald-950 shadow-xs ring-1 ring-emerald-500/10'
                : 'border-zinc-200 bg-white hover:border-zinc-300 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <BarChart3 size={14} className={activeSubTab === 'reports' ? 'text-emerald-600' : 'text-zinc-400'} />
              <span>6. Sales Orders & Reports</span>
            </div>
            <span className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">{customerOrders.length}</span>
          </button>
        </div>

        {/* Informative Tip */}
        <div className="p-4 border border-zinc-200 bg-zinc-50/40 rounded-xl mt-4 text-[11px] text-zinc-500 leading-relaxed select-none">
          <span className="font-bold text-zinc-700 block mb-1">💡 Real-time Memory Linking</span>
          Any configurations edited here immediately re-maps the automated response menus on the active **Phone Webhook Simulator**!
        </div>
      </div>

      {/* Main SaaS panel view - 9 columns */}
      <div className="lg:col-span-9 bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs" id="saas-active-config-panel">
        
        {/* companySettings Tab */}
        {activeSubTab === 'company' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                <Settings size={18} className="text-emerald-600" />
                <span>Base Tenant Metadata Profile</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Configure primary company metadata used by the automation core. No hardcoded code strings!
              </p>
            </div>

            <form onSubmit={handleSaveCompany} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-700">Company Name</label>
                  <input
                    type="text"
                    value={compForm.name}
                    onChange={(e) => setCompForm({ ...compForm, name: e.target.value })}
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 font-medium text-zinc-850"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-700">Website Domain URL</label>
                  <input
                    type="text"
                    value={compForm.website}
                    onChange={(e) => setCompForm({ ...compForm, website: e.target.value })}
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 font-medium text-zinc-850"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-700">Inbound Trunk Phone (Normalized)</label>
                  <input
                    type="text"
                    value={compForm.phone}
                    onChange={(e) => setCompForm({ ...compForm, phone: e.target.value })}
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 font-medium text-zinc-850"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-700">Contact Email</label>
                  <input
                    type="text"
                    value={compForm.email}
                    onChange={(e) => setCompForm({ ...compForm, email: e.target.value })}
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 font-medium text-zinc-850"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-bold text-zinc-700">Branding Bio & Slogan (Returns inside About Us prompts)</label>
                <textarea
                  rows={3}
                  value={compForm.description}
                  onChange={(e) => setCompForm({ ...compForm, description: e.target.value })}
                  className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 font-medium text-zinc-850 leading-relaxed"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-bold text-zinc-700">Global Head Office Address</label>
                <input
                  type="text"
                  value={compForm.address}
                  onChange={(e) => setCompForm({ ...compForm, address: e.target.value })}
                  className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 font-medium text-zinc-850"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
                {saveNotify ? (
                  <span className="text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle size={14} />
                    <span>SQL database successfully updated in memory!</span>
                  </span>
                ) : (
                  <span className="text-zinc-400">Save commits updates to transactional layers immediately.</span>
                )}
                
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Save size={13} />
                  <span>Save Profile</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* services Tab */}
        {activeSubTab === 'services' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <div>
                <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                  <Wrench size={18} className="text-emerald-600" />
                  <span>Services Registry Portfolio</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Configure services and catalogs served under WhatsApp Option 2.
                </p>
              </div>
            </div>

            {/* Existing Services Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map(srv => (
                <div key={srv.id} className="p-4 border border-zinc-150 rounded-xl bg-zinc-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-bold text-sm text-zinc-850">{srv.name}</span>
                      <button
                        onClick={() => handleDeleteService(srv.id, srv.name)}
                        className="text-zinc-400 hover:text-red-500 p-1 rounded-md transition"
                        title="Delete service"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 leading-relaxed mt-1">{srv.description}</p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-zinc-100 flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                    <span>Attachment: <span className="text-blue-600 underline font-bold uppercase">{srv.attachmentName}</span></span>
                    <span className="bg-zinc-200/60 px-1.5 rounded py-0.2">{srv.id}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Service form */}
            <form onSubmit={handleAddService} className="border-t border-zinc-100 pt-5 space-y-4 text-xs">
              <span className="font-bold text-xs text-zinc-700 block uppercase tracking-wider">Deploy New Service to Catalog</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-500">Service Name</label>
                  <input
                    type="text"
                    value={newSrvName}
                    onChange={(e) => setNewSrvName(e.target.value)}
                    placeholder="e.g. Eco Farmhouses Zoning"
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-500">Attachment PDF Filename</label>
                  <input
                    type="text"
                    value={newSrvAttachment}
                    onChange={(e) => setNewSrvAttachment(e.target.value)}
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 font-mono"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-bold text-zinc-500">Detailed Description</label>
                <textarea
                  rows={2}
                  value={newSrvDesc}
                  onChange={(e) => setNewSrvDesc(e.target.value)}
                  placeholder="Summarize coordinates, soil metrics, legal clear title checks served to clients..."
                  className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50"
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-sm"
                >
                  <Plus size={13} />
                  <span>Register Service</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* products Tab */}
        {activeSubTab === 'products' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                <ShoppingBag size={18} className="text-emerald-600" />
                <span>Product Stock catalog</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Configure current inventory, pricing levels, and available tags queried during WhatsApp Option 3.
              </p>
            </div>

            {/* List Table */}
            <div className="overflow-x-auto border border-zinc-250 rounded-xl">
              <table className="w-full text-left text-xs font-sans text-zinc-700">
                <thead>
                  <tr className="bg-zinc-50 border-b border-zinc-200 text-[10px] uppercase font-bold tracking-wider text-zinc-400 font-mono">
                    <th className="p-3">Product Name</th>
                    <th className="p-3">Description</th>
                    <th className="p-3 text-right">Price (₹ INR)</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {products.map(p => {
                    const isEditing = editingProductId === p.id;
                    if (isEditing) {
                      return (
                        <tr key={p.id} className="bg-zinc-50/80">
                          <td className="p-3">
                            <input
                              type="text"
                              value={editProdName}
                              onChange={(e) => setEditProdName(e.target.value)}
                              className="w-full border border-zinc-200 rounded px-2.5 py-1.5 bg-white text-zinc-800 font-bold"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="text"
                              value={editProdDesc}
                              onChange={(e) => setEditProdDesc(e.target.value)}
                              className="w-full border border-zinc-200 rounded px-2.5 py-1.5 bg-white text-zinc-600"
                            />
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <span className="text-zinc-500 font-bold">₹</span>
                              <input
                                type="number"
                                value={editProdPrice}
                                onChange={(e) => setEditProdPrice(Number(e.target.value))}
                                className="w-24 text-right border border-zinc-200 rounded px-2.5 py-1.5 bg-white font-mono font-bold text-zinc-700"
                              />
                            </div>
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleUpdateProduct(p.id)}
                                className="text-emerald-600 hover:text-emerald-700 transition p-1.5 cursor-pointer"
                                title="Save Changes"
                              >
                                <Save size={13} />
                              </button>
                              <button
                                onClick={() => setEditingProductId(null)}
                                className="text-zinc-400 hover:text-zinc-600 transition p-1.5 cursor-pointer"
                                title="Cancel"
                              >
                                <X size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr key={p.id} className="hover:bg-zinc-50/40">
                        <td className="p-3 font-bold text-zinc-800">{p.name}</td>
                        <td className="p-3 text-zinc-500 max-w-[200px] truncate" title={p.description}>{p.description}</td>
                        <td className="p-3 text-right font-mono font-bold text-zinc-700">₹{p.price.toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => startEditingProduct(p)}
                              className="text-zinc-400 hover:text-zinc-700 transition-all cursor-pointer p-1"
                              title="Edit Product"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="text-zinc-400 hover:text-red-500 transition-all cursor-pointer p-1"
                              title="Delete Product"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Add Product form */}
            <form onSubmit={handleAddProduct} className="border-t border-zinc-100 pt-5 space-y-4 text-xs font-sans">
              <span className="font-bold text-xs text-zinc-700 block uppercase tracking-wider">List New Inventory (Asset)</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-500">Asset Title</label>
                  <input
                    type="text"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="e.g. Lakeview Sector-5 (400 sqyd)"
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 text-zinc-800"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-500">Unit Rate Price (₹ INR)</label>
                  <input
                    type="number"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(Number(e.target.value))}
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 text-zinc-800 font-mono"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-bold text-zinc-500">Location Coordinates / Sizing Notes</label>
                <input
                  type="text"
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  placeholder="Corner facing 30ft road with rapid registry ready parameters..."
                  className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50 text-zinc-805"
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-sm"
                >
                  <Plus size={13} />
                  <span>List New Product</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* FAQ Tab */}
        {activeSubTab === 'faqs' && (
          <div className="space-y-6 font-sans">
            <div>
              <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                <HelpCircle size={18} className="text-emerald-600" />
                <span>FAQ Knowledge Base Records</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Manage common questions and replies triggered dynamically under WhatsApp Option 4.
              </p>
            </div>

            {/* List FAQs */}
            <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
              {faqs.map(f => (
                <div key={f.id} className="p-3.5 border border-zinc-200 rounded-xl bg-zinc-50/50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-mono font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                        {f.category}
                      </span>
                      <h4 className="font-bold text-xs text-zinc-900 pt-1">Q: {f.question}</h4>
                      <p className="text-xs text-zinc-500 leading-relaxed">A: {f.answer}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteFaq(f.id)}
                      className="text-zinc-400 hover:text-red-500 transition-all p-1"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add FAQ form */}
            <form onSubmit={handleAddFaq} className="border-t border-zinc-100 pt-5 space-y-4 text-xs">
              <span className="font-bold text-xs text-zinc-700 block uppercase tracking-wider">Publish New Knowledge Node</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-500">FAQ Category</label>
                  <input
                    type="text"
                    value={newFaqCat}
                    onChange={(e) => setNewFaqCat(e.target.value)}
                    placeholder="e.g. Payments, Deeds"
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-bold text-zinc-500">Target User Influx Question</label>
                  <input
                    type="text"
                    value={newFaqQ}
                    onChange={(e) => setNewFaqQ(e.target.value)}
                    placeholder="e.g. What is the stamp duty charge?"
                    className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-bold text-zinc-500">Database-Driven Definitive Safe Answer</label>
                <textarea
                  rows={2}
                  value={newFaqA}
                  onChange={(e) => setNewFaqA(e.target.value)}
                  placeholder="Cite compliance acts, legal percentages, or registry costs clearly (prevents AI hallucination legal exposure)..."
                  className="border border-zinc-200 rounded-lg p-2.5 bg-zinc-50"
                />
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-sm"
                >
                  <Plus size={13} />
                  <span>Register FAQ Node</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Dynamic Menu Builder Flow Tab (Trees) */}
        {activeSubTab === 'menu' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                <FolderTree size={18} className="text-emerald-600 animate-spin-slow" />
                <span>Interactive No-Code WhatsApp Menu Flow Builder</span>
              </h3>
              <p className="text-xs text-zinc-400 mt-1 font-sans">
                Build nested, Telegram-style rule structures from database tables. No coding required to update menu configurations!
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Tree visual list */}
              <div className="lg:col-span-5 space-y-2 border border-zinc-150 p-4 rounded-xl bg-zinc-50/50">
                <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest pl-1 select-none">Active SQL Nodes</div>
                
                <div className="space-y-1.5 max-h-[290px] overflow-y-auto pr-1">
                  {menuOptions.map((opt) => {
                    const isSelected = opt.id === selectedMenuNodeId;
                    return (
                      <div
                        key={opt.id}
                        onClick={() => handleSelectMenuNode(opt.id)}
                        className={`p-2.5 rounded-lg border text-xs flex flex-col justify-between cursor-pointer transition ${
                          isSelected
                            ? 'border-emerald-500 bg-white shadow-3xs text-emerald-950 font-bold ring-2 ring-emerald-500/10'
                            : 'border-zinc-100 bg-white text-zinc-700 hover:border-zinc-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5 font-mono text-[11px]">
                            <span className="w-5 h-5 rounded-full bg-zinc-100 text-zinc-650 flex items-center justify-center font-bold">{opt.key}</span>
                            <span className="text-xs font-semibold">{opt.label}</span>
                          </div>
                          
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteMenuNode(opt.id);
                            }}
                            className="text-zinc-300 hover:text-red-500 transition-all p-1 cursor-pointer rounded"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[8px] font-mono uppercase tracking-wider text-zinc-400 pl-6.5 font-bold">
                          <span>Action: {opt.actionType}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add new local node */}
                <form onSubmit={handleAddMenuNode} className="border-t border-zinc-100 pt-3.5 space-y-2 text-[11px] font-sans">
                  <div className="font-bold text-zinc-650 text-xs">Append New Tree Option</div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Digit (e.g. 8)"
                      value={newMenuKey}
                      onChange={(e) => setNewMenuKey(e.target.value)}
                      className="w-1/3 border border-zinc-200 bg-white rounded p-1.5 text-xs focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Menu Label text"
                      value={newMenuLabel}
                      onChange={(e) => setNewMenuLabel(e.target.value)}
                      className="flex-1 border border-zinc-200 bg-white rounded p-1.5 text-xs focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-xs transition flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus size={11} />
                    <span>Insert Option</span>
                  </button>
                </form>
              </div>

              {/* Right Edit configurations for selected node */}
              <div className="lg:col-span-7 border border-zinc-150 bg-white/40 p-4 rounded-xl font-sans" id="menu-node-edit-box">
                {selectedMenuNodeId ? (
                  <form onSubmit={handleUpdateMenuNode} className="space-y-4 text-xs font-medium text-zinc-700">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">Edit Selected menu parameter</span>
                    
                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-zinc-650">Menu Display Title</label>
                      <input
                        type="text"
                        value={editMenuLabel}
                        onChange={(e) => setEditMenuLabel(e.target.value)}
                        className="border border-zinc-200 rounded p-2 bg-white text-zinc-800"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-bold text-zinc-650">On-Click Workflow Action Type</label>
                      <select
                        value={editMenuActionType}
                        onChange={(e) => setEditMenuActionType(e.target.value as any)}
                        className="border border-zinc-200 rounded p-2 bg-white text-zinc-800"
                      >
                        <option value="text_response">🤖 Reply with Static Message</option>
                        <option value="list_services">🛠️ Fetch Dynamic Services Portfolio</option>
                        <option value="list_products">🏷️ Fetch Dynamic Inventory list</option>
                        <option value="list_faqs">❓ Fetch FAQs Menu Catalog</option>
                        <option value="escalate_visit">🟣 Escalation Trigger: Schedule Site Visit</option>
                        <option value="escalate_callback">🟣 Escalation Trigger: Voice Callback</option>
                        <option value="escalate_agent">🟣 Escalation Trigger: Talk to Operator Desk</option>
                      </select>
                    </div>

                    {editMenuActionType === 'text_response' ? (
                      <div className="flex flex-col gap-1">
                        <label className="font-bold text-zinc-650">Static Response Message Copy</label>
                        <textarea
                          rows={4}
                          value={editMenuResponse}
                          onChange={(e) => setEditMenuResponse(e.target.value)}
                          className="border border-zinc-200 rounded p-2 bg-white text-zinc-800 leading-normal"
                          placeholder="Type response dispatch text returned to WhatsApp..."
                        />
                      </div>
                    ) : (
                      <div className="p-3 border border-zinc-150 rounded bg-zinc-550/50 bg-zinc-50 border-dashed text-[11px] text-zinc-500 leading-normal">
                        <strong>🔌 Dynamic Pipeline:</strong> When selected on mobile, this node automatically intercepts messaging, queries tables, and returns formatted dynamic catalog grids seamlessly.
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-2">
                      <span className="text-[10px] text-zinc-400 font-mono">ID: {selectedMenuNodeId}</span>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-zinc-900 hover:bg-black text-white font-bold rounded text-xs transition flex items-center gap-1.5 cursor-pointer shadow-sm animate-pulse-slow"
                      >
                        <Save size={12} />
                        <span>Update Parameters</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="text-center py-10 text-zinc-400 font-bold italic">
                    Select a menu node from the Postgres index map on the left.
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* Sales Orders & Reports Tab */}
        {activeSubTab === 'reports' && (() => {
          if (reportsLoading) {
            return (
              <div className="flex flex-col items-center justify-center py-16 px-4 bg-white border border-zinc-200 rounded-xl shadow-3xs text-center space-y-4 font-sans">
                <RefreshCw size={36} className="text-emerald-600 animate-spin" />
                <div>
                  <h4 className="text-sm font-bold text-zinc-900">Synchronizing Customer Orders</h4>
                  <p className="text-xs text-zinc-400 mt-1 max-w-md">
                    Retrieving real-time purchase transactions, site visit schedules, and callback inquiries directly from the SQL database ledger...
                  </p>
                </div>
              </div>
            );
          }

          if (reportsError) {
            return (
              <div className="flex flex-col items-center justify-center py-16 px-4 bg-red-50/50 border border-red-200 rounded-xl shadow-3xs text-center space-y-4 font-sans">
                <AlertCircle size={36} className="text-red-500" />
                <div>
                  <h4 className="text-sm font-bold text-red-900">Failed to Retrieve Reporting Data</h4>
                  <p className="text-xs text-red-700 mt-1 max-w-md">
                    {reportsError}
                  </p>
                </div>
                <button
                  onClick={async () => {
                    setReportsLoading(true);
                    try {
                      const [freshOrders, freshReqs] = await Promise.all([
                        API.getCustomerOrders(),
                        API.getCustomerRequests()
                      ]);
                      setCustomerOrders(freshOrders);
                      if (setCustomerRequests) {
                        setCustomerRequests(freshReqs);
                      }
                      setReportsError(null);
                    } catch (err: any) {
                      setReportsError(err.message || "Retry failed.");
                    } finally {
                      setReportsLoading(false);
                    }
                  }}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition"
                >
                  Retry Connection
                </button>
              </div>
            );
          }

          const ordersList = customerOrders || [];

          if (ordersList.length === 0) {
            return (
              <div className="flex flex-col items-center justify-center py-16 px-4 bg-white border border-zinc-200 rounded-xl shadow-3xs text-center space-y-4 font-sans">
                <ShoppingBag size={36} className="text-zinc-300" />
                <div>
                  <h4 className="text-sm font-bold text-zinc-800">No Orders in Database</h4>
                  <p className="text-xs text-zinc-400 mt-1 max-w-md">
                    The database ledger does not contain any customer order transactions or escalation entries yet. Try executing a simulated purchase or requesting a callback in the chat screen.
                  </p>
                </div>
              </div>
            );
          }

          // Filter evaluation
          const filteredOrders = ordersList.filter(o => {
            if (filterStartDate) {
              const oDate = new Date(o.createdAt).toISOString().split('T')[0];
              if (oDate < filterStartDate) return false;
            }
            if (filterEndDate) {
              const oDate = new Date(o.createdAt).toISOString().split('T')[0];
              if (oDate > filterEndDate) return false;
            }
            if (filterProduct !== 'ALL' && o.productId !== filterProduct) return false;
            if (filterStatus !== 'ALL' && o.status !== filterStatus) return false;
            return true;
          });

          // Metrics calculation
          const totalOrders = filteredOrders.length;
          const confirmedOrders = filteredOrders.filter(o => o.status === 'confirmed').length;
          const callbackRequests = (customerRequests || []).filter(r => r.requestType === 'callback' && r.status === 'pending').length;
          const visitRequests = (customerRequests || []).filter(r => r.requestType === 'site_visit' && r.status === 'pending').length;
          const totalRevenue = filteredOrders
            .filter(o => o.status === 'confirmed')
            .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);

          // Unique products for filter selector
          const uniqueProds = Array.from(new Set(ordersList.map(o => o.productName).filter(Boolean)));
          const uniqueProdsIdMap = ordersList.reduce((acc, o) => {
            if (o.productId && o.productName) {
              acc[o.productName] = o.productId;
            }
            return acc;
          }, {} as Record<string, string>);

          // 1. Chart Data - Daily trend
          const ordersByDayMap: Record<string, { count: number; revenue: number }> = {};
          filteredOrders.forEach(o => {
            const day = new Date(o.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            if (!ordersByDayMap[day]) {
              ordersByDayMap[day] = { count: 0, revenue: 0 };
            }
            ordersByDayMap[day].count += 1;
            if (o.status === 'confirmed') {
              ordersByDayMap[day].revenue += Number(o.totalPrice || 0);
            }
          });

          const dailyData = Object.entries(ordersByDayMap).map(([day, stats]) => ({
            day,
            count: stats.count,
            revenue: stats.revenue,
          })).slice(-10); // last 10 days

          // 2. Chart Data - Most Requested Products
          const productCountMap: Record<string, number> = {};
          filteredOrders.forEach(o => {
            const prodName = o.productName || 'Unknown Product';
            productCountMap[prodName] = (productCountMap[prodName] || 0) + Number(o.quantity || 1);
          });

          const productData = Object.entries(productCountMap).map(([name, qty]) => ({
            name,
            quantity: qty,
          })).sort((a, b) => b.quantity - a.quantity).slice(0, 5);

          // 3. Chart Data - Top Customers
          const customerRevenueMap: Record<string, { revenue: number; orders: number }> = {};
          filteredOrders.forEach(o => {
            const custName = o.leadName || 'Guest Customer';
            if (!customerRevenueMap[custName]) {
              customerRevenueMap[custName] = { revenue: 0, orders: 0 };
            }
            customerRevenueMap[custName].orders += 1;
            if (o.status === 'confirmed') {
              customerRevenueMap[custName].revenue += Number(o.totalPrice || 0);
            }
          });

          const customerData = Object.entries(customerRevenueMap).map(([name, stats]) => ({
            name,
            revenue: stats.revenue,
            orders: stats.orders,
          })).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

          // Exports
          const handleExportCSV = () => {
            const headers = ['Order ID', 'Customer Name', 'Phone Number', 'Product Name', 'Quantity', 'Unit Price', 'Total Price', 'Order Status', 'Created Date'];
            const rows = filteredOrders.map(o => [
              o.id,
              o.leadName || '',
              o.leadPhone || '',
              o.productName || '',
              o.quantity,
              o.unitPrice,
              o.totalPrice,
              o.status,
              new Date(o.createdAt).toLocaleString()
            ]);

            const csvContent = "data:text/csv;charset=utf-8," 
              + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""').replace(/\n/g, ' ')}"`).join(','))].join('\n');
            
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `sales_orders_report_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          };

          const handleExportExcel = () => {
            const headers = ['Order ID', 'Customer Name', 'Phone Number', 'Product Name', 'Quantity', 'Unit Price', 'Total Price', 'Order Status', 'Created Date'];
            const rows = filteredOrders.map(o => [
              o.id,
              o.leadName || '',
              o.leadPhone || '',
              o.productName || '',
              o.quantity,
              o.unitPrice,
              o.totalPrice,
              o.status,
              new Date(o.createdAt).toLocaleString()
            ]);

            let excelContent = headers.join('\t') + '\n';
            rows.forEach(r => {
              excelContent += r.join('\t') + '\n';
            });

            const blob = new Blob([excelContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.setAttribute("href", url);
            link.setAttribute("download", `sales_orders_report_${new Date().toISOString().split('T')[0]}.xls`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          };

          const sortedOrders = [...filteredOrders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

          return (
            <div className="space-y-6 font-sans text-zinc-800">
              
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-zinc-900 flex items-center gap-2">
                    <BarChart3 size={18} className="text-emerald-600" />
                    <span>6. Sales Orders & Reporting Dashboard</span>
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 font-sans">
                    Analyze live metrics, real-time purchase transactions, site visits, and callbacks in a fully unified operational display.
                  </p>
                </div>
                
                {/* Instant Poll status */}
                <div className="flex items-center gap-1.5 self-start md:self-auto bg-emerald-50 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-100 shadow-3xs select-none">
                  <RefreshCw size={10} className="animate-spin text-emerald-500" />
                  <span>Real-Time Polling Active (4s)</span>
                </div>
              </div>

              {/* Filters Block */}
              <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-700">
                  <Filter size={13} className="text-zinc-400" />
                  <span>Interactive Filter Controls</span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Start Date</label>
                    <input
                      type="date"
                      value={filterStartDate}
                      onChange={(e) => setFilterStartDate(e.target.value)}
                      className="border border-zinc-250 bg-white rounded-lg p-2 text-xs text-zinc-850 focus:outline-none focus:border-emerald-500 cursor-pointer"
                    />
                  </div>
                  
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">End Date</label>
                    <input
                      type="date"
                      value={filterEndDate}
                      onChange={(e) => setFilterEndDate(e.target.value)}
                      className="border border-zinc-250 bg-white rounded-lg p-2 text-xs text-zinc-850 focus:outline-none focus:border-emerald-500 cursor-pointer"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Product Segment</label>
                    <select
                      value={filterProduct}
                      onChange={(e) => setFilterProduct(e.target.value)}
                      className="border border-zinc-250 bg-white rounded-lg p-2 text-xs text-zinc-850 focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="ALL">📦 All Products</option>
                      {uniqueProds.map(pName => (
                        <option key={pName} value={uniqueProdsIdMap[pName]}>
                          🔹 {pName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Order Status</label>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="border border-zinc-250 bg-white rounded-lg p-2 text-xs text-zinc-850 focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="ALL">🔘 All Statuses</option>
                      <option value="confirmed">✅ Confirmed purchases</option>
                      <option value="pending">⏳ Pending checkout</option>
                      <option value="callback_requested">📞 Callback requested</option>
                      <option value="visit_requested">🏢 Site visit requested</option>
                      <option value="closed">❌ Closed/Aborted</option>
                    </select>
                  </div>
                </div>

                {(filterStartDate || filterEndDate || filterProduct !== 'ALL' || filterStatus !== 'ALL') && (
                  <div className="flex justify-end">
                    <button
                      onClick={() => {
                        setFilterStartDate('');
                        setFilterEndDate('');
                        setFilterProduct('ALL');
                        setFilterStatus('ALL');
                      }}
                      className="text-[10.5px] font-black text-emerald-700 hover:text-emerald-950 transition cursor-pointer select-none"
                    >
                      ✕ Clear Filters and Reset
                    </button>
                  </div>
                )}
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 select-none">
                
                <div className="bg-white border border-zinc-150 p-3 rounded-xl shadow-3xs flex flex-col justify-between">
                  <div className="text-[9.5px] font-black uppercase tracking-wider text-zinc-400">Total Orders</div>
                  <div className="text-xl font-black text-zinc-850 mt-1">{totalOrders}</div>
                  <div className="text-[8.5px] text-zinc-400 mt-1 font-sans">Staged & final</div>
                </div>

                <div className="bg-white border border-zinc-150 p-3 rounded-xl shadow-3xs flex flex-col justify-between">
                  <div className="text-[9.5px] font-black uppercase tracking-wider text-emerald-500">Confirmed Orders</div>
                  <div className="text-xl font-black text-emerald-600 mt-1">{confirmedOrders}</div>
                  <div className="text-[8.5px] text-zinc-400 mt-1 font-sans">Legally binding</div>
                </div>

                <div className="bg-white border border-zinc-150 p-3 rounded-xl shadow-3xs flex flex-col justify-between">
                  <div className="text-[9.5px] font-black uppercase tracking-wider text-indigo-500 font-bold">Callback Requests</div>
                  <div className="text-xl font-black text-indigo-600 mt-1">{callbackRequests}</div>
                  <div className="text-[8.5px] text-zinc-400 mt-1 font-sans font-medium">Sales callback</div>
                </div>

                <div className="bg-white border border-zinc-150 p-3 rounded-xl shadow-3xs flex flex-col justify-between">
                  <div className="text-[9.5px] font-black uppercase tracking-wider text-purple-500 font-bold">Visit Requests</div>
                  <div className="text-xl font-black text-purple-600 mt-1">{visitRequests}</div>
                  <div className="text-[8.5px] text-zinc-400 mt-1 font-sans font-medium">Site appraisal</div>
                </div>

                <div className="bg-emerald-950 border border-emerald-900 p-3 rounded-xl shadow-3xs flex flex-col justify-between">
                  <div className="text-[9.5px] font-black uppercase tracking-wider text-emerald-400 font-bold">Total Revenue</div>
                  <div className="text-xl font-black text-emerald-100 mt-1 truncate">₹{totalRevenue.toLocaleString()}</div>
                  <div className="text-[8.5px] text-emerald-300 mt-1 font-sans font-medium">INR (Confirmed)</div>
                </div>

              </div>

              {/* Callback & Site Visit Queue Section */}
              {(() => {
                const pendingRequestsList = (customerRequests || []).filter(r => r.status === 'pending');
                return (
                  <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-zinc-700 uppercase tracking-wider font-sans">
                          Callback & Site Visit Queue
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          Active inbound customer inquiries awaiting representative contact.
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full font-mono">
                        {pendingRequestsList.length} Active
                      </span>
                    </div>

                    {pendingRequestsList.length === 0 ? (
                      <div className="bg-white border border-dashed border-zinc-250 rounded-lg p-6 text-center select-none">
                        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 mb-2">
                          <CheckCircle size={16} />
                        </div>
                        <div className="text-xs font-bold text-zinc-700">All Requests Resolved</div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">There are no pending callbacks or site visit requests.</div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {pendingRequestsList.map(req => {
                          const reqLead = leads.find(l => l.id === req.leadId);
                          const name = req.leadName || reqLead?.name || 'Unknown';
                          const phone = req.leadPhone || reqLead?.phone || 'N/A';
                          const formattedDate = new Date(req.createdAt).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          });

                          return (
                            <div key={req.id} className="bg-white border border-zinc-150 p-3.5 rounded-lg shadow-3xs flex items-start justify-between gap-3 hover:border-zinc-350 transition">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-bold text-zinc-800">{name}</span>
                                  <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                                    req.requestType === 'callback' 
                                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                                      : 'bg-purple-50 text-purple-700 border border-purple-100'
                                  }`}>
                                    {req.requestType === 'callback' ? '📞 Callback' : '🏢 Site Visit'}
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono text-zinc-500">{phone}</div>
                                <div className="text-[10px] text-zinc-400 flex items-center gap-1">
                                  <CalendarRange size={11} className="text-zinc-350" />
                                  Requested: {formattedDate}
                                </div>
                              </div>
                              
                              <button
                                onClick={() => handleResolveRequest(req.id)}
                                className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white rounded border border-emerald-200 hover:border-emerald-600 transition cursor-pointer"
                              >
                                <CheckCircle size={12} />
                                <span>Resolve</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Charts Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Chart 1: Revenue Trend */}
                <div className="border border-zinc-200 rounded-xl bg-white p-4 shadow-3xs">
                  <div className="flex items-center justify-between mb-3 select-none">
                    <div className="text-xs font-bold text-zinc-700 flex items-center gap-1.5 font-sans">
                      <TrendingUp size={13} className="text-emerald-500" />
                      <span>Revenue Daily Curve (INR)</span>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-sans">Confirmed Sales</span>
                  </div>
                  
                  {(() => {
                    if (dailyData.length === 0) {
                      return (
                        <div className="h-32 flex items-center justify-center text-zinc-400 text-xs italic bg-zinc-50 rounded-lg font-sans">
                          No daily revenue metrics.
                        </div>
                      );
                    }
                    const width = 340;
                    const height = 130;
                    const padding = { top: 15, right: 15, bottom: 20, left: 45 };
                    const maxVal = Math.max(...dailyData.map(d => d.revenue), 1000) * 1.15;

                    const points = dailyData.map((d, i) => {
                      const x = padding.left + (i / (dailyData.length - 1 || 1)) * (width - padding.left - padding.right);
                      const y = height - padding.bottom - (d.revenue / maxVal) * (height - padding.top - padding.bottom);
                      return { x, y, day: d.day, revenue: d.revenue };
                    });

                    const pathD = points.length > 0 
                      ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
                      : '';

                    const areaD = points.length > 0
                      ? `${pathD} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`
                      : '';

                    return (
                      <div className="w-full">
                        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
                          <defs>
                            <linearGradient id="revChartGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
                              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                            </linearGradient>
                          </defs>
                          {[0, 0.5, 1].map((ratio, idx) => {
                            const y = padding.top + ratio * (height - padding.top - padding.bottom);
                            const val = maxVal * (1 - ratio);
                            return (
                              <g key={idx}>
                                <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="#f4f4f5" strokeWidth="1" />
                                <text x={padding.left - 6} y={y + 3} fill="#a1a1aa" fontSize="7" fontFamily="monospace" textAnchor="end">
                                  ₹{Math.round(val).toLocaleString()}
                                </text>
                              </g>
                            );
                          })}
                          {points.map((p, idx) => (
                            <text key={idx} x={p.x} y={height - 4} fill="#71717a" fontSize="6.5" textAnchor="middle">
                              {p.day}
                            </text>
                          ))}
                          {areaD && <path d={areaD} fill="url(#revChartGrad)" />}
                          {pathD && <path d={pathD} fill="none" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" />}
                          {points.map((p, idx) => (
                            <g key={idx} className="group cursor-pointer">
                              <circle cx={p.x} cy={p.y} r="2.5" fill="#10b981" stroke="#ffffff" strokeWidth="1" />
                              <title>{`${p.day}: ₹${p.revenue.toLocaleString()} INR`}</title>
                            </g>
                          ))}
                        </svg>
                      </div>
                    );
                  })()}
                </div>

                {/* Chart 2: Orders Trend */}
                <div className="border border-zinc-200 rounded-xl bg-white p-4 shadow-3xs">
                  <div className="flex items-center justify-between mb-3 select-none">
                    <div className="text-xs font-bold text-zinc-700 flex items-center gap-1.5 font-sans">
                      <BarChart3 size={13} className="text-sky-500" />
                      <span>Volume Daily Trend (Orders count)</span>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-sans">Total Enquiries</span>
                  </div>
                  
                  {(() => {
                    if (dailyData.length === 0) {
                      return (
                        <div className="h-32 flex items-center justify-center text-zinc-400 text-xs italic bg-zinc-50 rounded-lg font-sans">
                          No daily volume metrics.
                        </div>
                      );
                    }
                    const width = 340;
                    const height = 130;
                    const padding = { top: 15, right: 15, bottom: 20, left: 30 };
                    const maxVal = Math.max(...dailyData.map(d => d.count), 4) * 1.15;
                    const barWidth = Math.max(8, (width - padding.left - padding.right) / (dailyData.length * 1.6 || 1));

                    return (
                      <div className="w-full">
                        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
                          {[0, 0.5, 1].map((ratio, idx) => {
                            const y = padding.top + ratio * (height - padding.top - padding.bottom);
                            const val = maxVal * (1 - ratio);
                            return (
                              <g key={idx}>
                                <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="#f4f4f5" strokeWidth="1" />
                                <text x={padding.left - 6} y={y + 3} fill="#a1a1aa" fontSize="7" fontFamily="monospace" textAnchor="end">
                                  {Math.round(val)}
                                </text>
                              </g>
                            );
                          })}
                          {dailyData.map((d, i) => {
                            const x = padding.left + (i / (dailyData.length || 1)) * (width - padding.left - padding.right) + barWidth/2;
                            const barHeight = (d.count / maxVal) * (height - padding.top - padding.bottom);
                            const y = height - padding.bottom - barHeight;

                            return (
                              <g key={i} className="group cursor-pointer">
                                <rect x={x - barWidth/2} y={y} width={barWidth} height={Math.max(barHeight, 1)} fill="#0284c7" rx="1" className="transition-colors hover:fill-sky-400" />
                                <text x={x} y={height - 4} fill="#71717a" fontSize="6.5" textAnchor="middle">
                                  {d.day}
                                </text>
                                <title>{`${d.day}: ${d.count} Orders`}</title>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    );
                  })()}
                </div>

                {/* Chart 3: Most Requested Products */}
                <div className="border border-zinc-200 rounded-xl bg-white p-4 shadow-3xs flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-zinc-700 flex items-center gap-1.5 mb-3 font-sans">
                      <ShoppingBag size={13} className="text-emerald-500" />
                      <span>Most Requested Products (Quantities)</span>
                    </div>
                    {productData.length === 0 ? (
                      <div className="py-8 text-center text-zinc-400 text-xs italic font-sans bg-zinc-50/50 rounded-lg">
                        No product ranking data available.
                      </div>
                    ) : (
                      <div className="space-y-3 font-sans mt-2">
                        {productData.map((p, idx) => {
                          const maxQty = Math.max(...productData.map(pd => pd.quantity), 1);
                          const pct = (p.quantity / maxQty) * 100;
                          return (
                            <div key={idx} className="space-y-1">
                              <div className="flex justify-between text-[11px] font-bold text-zinc-700">
                                <span className="truncate max-w-[200px]">{idx + 1}. {p.name}</span>
                                <span className="font-mono text-zinc-500">{p.quantity} units</span>
                              </div>
                              <div className="w-full bg-zinc-100 rounded-full h-1.5">
                                <div 
                                  className="bg-emerald-600 h-1.5 rounded-full transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Chart 4: Top Customers */}
                <div className="border border-zinc-200 rounded-xl bg-white p-4 shadow-3xs flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-zinc-700 flex items-center gap-1.5 mb-3 font-sans">
                      <TrendingUp size={13} className="text-sky-500" />
                      <span>Top Performing Customers (Revenue)</span>
                    </div>
                    {customerData.length === 0 ? (
                      <div className="py-8 text-center text-zinc-400 text-xs italic font-sans bg-zinc-50/50 rounded-lg">
                        No top customer data available.
                      </div>
                    ) : (
                      <div className="space-y-3 font-sans mt-2">
                        {customerData.map((c, idx) => {
                          const maxRev = Math.max(...customerData.map(cd => cd.revenue), 1);
                          const pct = (c.revenue / maxRev) * 100;
                          return (
                            <div key={idx} className="space-y-1">
                              <div className="flex justify-between text-[11px] font-bold text-zinc-700">
                                <span className="truncate max-w-[180px]">{idx + 1}. {c.name}</span>
                                <span className="font-mono text-zinc-600">₹{c.revenue.toLocaleString()} INR <span className="text-[9px] text-zinc-400 font-normal">({c.orders} ord)</span></span>
                              </div>
                              <div className="w-full bg-zinc-100 rounded-full h-1.5">
                                <div 
                                  className="bg-sky-600 h-1.5 rounded-full transition-all duration-500"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Orders Table Panel */}
              <div className="border border-zinc-200 rounded-xl bg-white overflow-hidden shadow-3xs">
                
                {/* Table Header */}
                <div className="p-4 bg-zinc-50 border-b border-zinc-150 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 select-none">
                  <div className="text-xs font-bold text-zinc-850 flex items-center gap-1.5 font-sans">
                    <ShoppingCart size={14} className="text-zinc-500" />
                    <span>Real-time Orders List Ledger ({filteredOrders.length} records matching)</span>
                  </div>

                  {/* Exports group */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleExportCSV}
                      className="px-2.5 py-1.5 bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg text-[10.5px] font-bold text-zinc-600 hover:text-zinc-800 transition flex items-center gap-1.5 cursor-pointer shadow-3xs font-sans"
                    >
                      <Download size={11} className="text-zinc-400" />
                      <span>Export CSV</span>
                    </button>
                    <button
                      onClick={handleExportExcel}
                      className="px-2.5 py-1.5 bg-white border border-zinc-200 hover:border-zinc-300 rounded-lg text-[10.5px] font-bold text-zinc-600 hover:text-zinc-800 transition flex items-center gap-1.5 cursor-pointer shadow-3xs font-sans"
                    >
                      <FileSpreadsheet size={11} className="text-emerald-500" />
                      <span>Export Excel</span>
                    </button>
                  </div>
                </div>

                {/* Table View */}
                <div className="overflow-x-auto">
                  {sortedOrders.length === 0 ? (
                    <div className="text-center py-12 text-zinc-400 font-bold italic text-xs bg-white font-sans">
                      No customer orders or escalations matched the active filters.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs font-medium font-sans">
                      <thead>
                        <tr className="bg-zinc-50/50 text-zinc-400 uppercase tracking-widest text-[9px] border-b border-zinc-150 select-none">
                          <th className="p-3 font-black">Order ID</th>
                          <th className="p-3 font-black">Customer</th>
                          <th className="p-3 font-black">Phone Number</th>
                          <th className="p-3 font-black">Product Name</th>
                          <th className="p-3 font-black text-center">Qty</th>
                          <th className="p-3 font-black text-right">Unit Price</th>
                          <th className="p-3 font-black text-right">Total Price</th>
                          <th className="p-3 font-black text-center">Status</th>
                          <th className="p-3 font-black">Created Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {sortedOrders.map((o) => {
                          const isConfirmed = o.status === 'confirmed';
                          const isPending = o.status === 'pending';
                          const isCallback = o.status === 'callback_requested';
                          const isVisit = o.status === 'visit_requested';

                          return (
                            <tr key={o.id} className="hover:bg-zinc-50/60 transition-colors">
                              <td className="p-3 font-mono font-bold text-zinc-400">{o.id}</td>
                              <td className="p-3 font-bold text-zinc-800">{o.leadName}</td>
                              <td className="p-3 font-mono text-zinc-500">{o.leadPhone}</td>
                              <td className="p-3 font-bold text-emerald-800">{o.productName}</td>
                              <td className="p-3 font-bold text-zinc-600 text-center">{o.quantity}</td>
                              <td className="p-3 font-mono text-zinc-500 text-right">${Number(o.unitPrice).toLocaleString()}</td>
                              <td className="p-3 font-mono font-bold text-zinc-800 text-right">${Number(o.totalPrice).toLocaleString()}</td>
                              <td className="p-3 text-center">
                                <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                  isConfirmed ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                                  isPending ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                                  isCallback ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' :
                                  isVisit ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                                  'bg-zinc-100 text-zinc-600 border border-zinc-200'
                                }`}>
                                  {(o.status || 'pending') === 'callback_requested' ? '📞 CALLBACK' :
                                   (o.status || 'pending') === 'visit_requested' ? '🏢 SITE VISIT' :
                                   (o.status || 'pending').toUpperCase()}
                                </span>
                              </td>
                              <td className="p-3 text-zinc-400 font-mono text-[10px]">
                                {new Date(o.createdAt).toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

              </div>

            </div>
          );
        })()}

      </div>
    </div>
  );
}
