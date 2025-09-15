
import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  Home,
  GitBranch, 
  ShoppingBag, 
  Edit3,
  Layers,
  BarChart3,
  Menu,
  X,
  Users,
  Settings,
  Mail,
  FileText,
  Search,
  Shield,
  Database,
  ImageIcon,
  CreditCard // ✅ ADICIONAR ESTA IMPORTAÇÃO
} from "lucide-react";
import { Button } from "@/components/ui/button";

// 🔗 IMPORTAR O CONTEXT PROVIDER
import { ConnectionProvider } from "@/components/ConnectionContext";

const navigationItems = [
  {
    title: "Dashboard",
    url: createPageUrl("Dashboard"),
    icon: Home,
  },
  {
    title: "Conexão",
    url: createPageUrl("Connection"),
    icon: GitBranch,
  },
  {
    title: "Produtos",
    url: createPageUrl("Products"),
    icon: ShoppingBag,
  },
  {
    title: "Edição em Massa",
    url: createPageUrl("BulkEdit"),
    icon: Edit3,
  },
  {
    title: "Variantes",
    url: createPageUrl("Variants"),
    icon: Layers,
  },
  {
    title: "Imagens",
    url: createPageUrl("Images"),
    icon: ImageIcon,
  },
  {
    title: "Assinaturas",
    url: createPageUrl("Assinaturas"),
    icon: CreditCard, // ✅ AGORA FUNCIONARÁ CORRETAMENTE
  },
  {
    title: "Relatórios",
    url: createPageUrl("Reports"),
    icon: BarChart3,
  }
];

const adminNavigationItems = [
  {
    title: "Admin Dashboard",
    url: createPageUrl("AdminDashboard"),
    icon: Database,
  },
  {
    title: "Assinaturas",
    url: createPageUrl("AdminSubscriptions"),
    icon: CreditCard, // ✅ AGORA FUNCIONARÁ CORRETAMENTE
  },
  {
    title: "Usuários",
    url: createPageUrl("AdminUsers"),
    icon: Users,
  },
  {
    title: "Relatórios Admin",
    url: createPageUrl("AdminReports"),
    icon: BarChart3,
  },
  {
    title: "Operações",
    url: createPageUrl("AdminOperations"),
    icon: Edit3,
  },
  {
    title: "Arquivos",
    url: createPageUrl("AdminFiles"),
    icon: FileText,
  },
  {
    title: "Comunicação",
    url: createPageUrl("AdminCommunication"),
    icon: Mail,
  },
  {
    title: "Configurações",
    url: createPageUrl("AdminSettings"),
    icon: Settings,
  },
  {
    title: "Busca",
    url: createPageUrl("AdminSearch"),
    icon: Search,
  },
  {
    title: "Permissões",
    url: createPageUrl("AdminPermissions"),
    icon: Shield,
  }
];

// ✅ COMPONENTE PRINCIPAL COM ESTRUTURA CORRETA
const Layout = ({ children, currentPageName }) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const isAdminPage = location.pathname.includes('Admin');
  const [showAdminPanel, setShowAdminPanel] = useState(isAdminPage);

  React.useEffect(() => {
    if (location.pathname.includes('Admin')) {
      setShowAdminPanel(true);
    }
  }, [location.pathname]);

  return (
    <ConnectionProvider>
      <div className="min-h-screen bg-black text-white flex">
        <style>
          {`
            :root {
              --primary-orange: #ff6b35;
              --bg-black: #000000;
              --bg-dark: #1a1a1a;
            }
            body { background: var(--bg-black); color: white; }
            .custom-scrollbar::-webkit-scrollbar { width: 6px; }
            .custom-scrollbar::-webkit-scrollbar-track { background: #2a2a2a; }
            .custom-scrollbar::-webkit-scrollbar-thumb { background: var(--primary-orange); border-radius: 3px; }
            .sidebar-link:hover { background: rgba(255, 107, 53, 0.1); border-left: 3px solid var(--primary-orange); transform: translateX(2px); }
            .sidebar-link.active { background: rgba(255, 107, 53, 0.2); border-left: 3px solid var(--primary-orange); }
          `}
        </style>

        {sidebarOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <div className={`fixed md:static inset-y-0 left-0 z-30 w-72 bg-gradient-to-b from-gray-900 to-black border-r border-gray-800 transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
          <div className="h-full flex flex-col">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-400 to-orange-600 bg-clip-text text-transparent">
                  Infinity
                </h1>
                <p className="text-sm text-gray-400 mt-1">
                  {showAdminPanel ? 'Admin Panel' : 'Bulk Manager'}
                </p>
              </div>
              <Button variant="ghost" size="icon" className="md:hidden text-gray-400 hover:text-white" onClick={() => setSidebarOpen(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="p-4">
              <div className="flex bg-gray-800 rounded-lg p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdminPanel(false)}
                  className={`flex-1 ${!showAdminPanel ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  App
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdminPanel(true)}
                  className={`flex-1 ${showAdminPanel ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  Admin
                </Button>
              </div>
            </div>

            <nav className="flex-1 px-4 py-2 space-y-2 overflow-y-auto custom-scrollbar">
              {(showAdminPanel ? adminNavigationItems : navigationItems).map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <Link
                    key={item.title}
                    to={item.url}
                    onClick={() => setSidebarOpen(false)}
                    className={`sidebar-link flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      isActive ? 'active text-orange-400' : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="text-white">{item.title}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-gray-800">
              <p className="text-xs text-gray-500 text-center">
                Infinity v2.0 • Sistema Completo
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col min-h-screen">
          <header className="md:hidden bg-gray-900 border-b border-gray-800 p-4 flex items-center justify-between">
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white" onClick={() => setSidebarOpen(true)}>
              <Menu className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold text-white">
              {(showAdminPanel ? adminNavigationItems : navigationItems)
                .find(item => item.url === location.pathname)?.title || "Infinity"}
            </h1>
            <div className="w-9" />
          </header>
          <main className="flex-1 bg-black">
            {children}
          </main>
        </div>
      </div>
      <div id="modal-root"></div>
    </ConnectionProvider>
  );
};

// ✅ EXPORTAÇÃO PADRÃO CORRETA
export default Layout;
