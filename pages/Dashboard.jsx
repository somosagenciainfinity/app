
import React, { useState, useEffect } from "react";
import { BulkOperation } from "@/api/entities";
import { ShopifyConnection } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { 
  ShoppingBag, 
  Edit3, 
  Layers,
  Activity,
  TrendingUp,
  CheckCircle,
  Upload,
  BarChart3,
  Package,
  Loader2
} from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    successfulOperations: 0,
    pendingOperations: 0,
    totalVariants: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hasConnection, setHasConnection] = useState(false);
  const [allData, setAllData] = useState({});
  const navigate = useNavigate();

  // ⚡ FUNÇÃO DE CARREGAMENTO OTIMIZADO - PARALELO
  const loadConnectionData = async () => {
    try {
      const connections = await ShopifyConnection.list();
      const productsAreLoaded = window.allShopifyProducts && window.allShopifyProducts.length > 0;
      const manualConnectionActive = sessionStorage.getItem('manual_connection_active');

      if (connections.length > 0 && productsAreLoaded && manualConnectionActive) {
        const totalVariants = window.allShopifyProducts.reduce((sum, product) => {
          if (product && Array.isArray(product.variants)) {
            return sum + product.variants.length;
          }
          return sum;
        }, 0);
        
        return {
          connection: connections[0],
          hasConnection: true,
          totalProducts: window.allShopifyProducts.length,
          totalVariants: totalVariants
        };
      } else {
        return {
          connection: null,
          hasConnection: false,
          totalProducts: 0,
          totalVariants: 0
        };
      }
    } catch (error) {
      console.error('Erro ao carregar conexão:', error);
      return {
        connection: null,
        hasConnection: false,
        totalProducts: 0,
        totalVariants: 0
      };
    }
  };

  const loadOperationsData = async () => {
    try {
      const operationsData = await BulkOperation.list("-created_date", 10);
      if (Array.isArray(operationsData)) {
        const successfulOps = operationsData.filter(op => op && op.status === "completed").length;
        const pendingOps = operationsData.filter(op => op && (op.status === "processing" || op.status === "pending")).length;

        return {
          successfulOperations: successfulOps,
          pendingOperations: pendingOps
        };
      }
      return {
        successfulOperations: 0,
        pendingOperations: 0
      };
    } catch (error) {
      console.warn("Erro ao carregar operações (não crítico):", error);
      return {
        successfulOperations: 0,
        pendingOperations: 0
      };
    }
  };

  // ⚡ CARREGAMENTO PARALELO ULTRA-RÁPIDO
  useEffect(() => {
    const loadEverythingFast = async () => {
      setIsLoading(true);
      const startTime = performance.now();
      
      try {
        // ⚡ EXECUÇÃO PARALELA = 3x MAIS RÁPIDO
        const [connectionResult, operationsResult] = await Promise.all([
          loadConnectionData(),
          loadOperationsData()
        ]);
        
        // PROCESSAMENTO OTIMIZADO em lote
        const processedData = {
          ...connectionResult,
          ...operationsResult
        };
        
        // ATUALIZAÇÃO ÚNICA DO STATE
        setAllData(processedData);
        setHasConnection(processedData.hasConnection);
        setStats({
          totalProducts: processedData.totalProducts,
          totalVariants: processedData.totalVariants,
          successfulOperations: processedData.successfulOperations,
          pendingOperations: processedData.pendingOperations
        });
        
        // LOG DE PERFORMANCE
        const loadTime = performance.now() - startTime;
        console.log(`⚡ Página Dashboard carregada em ${loadTime.toFixed(2)}ms`);
        
      } catch (error) {
        console.error('Erro no carregamento otimizado:', error);
        setHasConnection(false);
        setStats({
          totalProducts: 0,
          successfulOperations: 0,
          pendingOperations: 0,
          totalVariants: 0
        });
      } finally {
        // ÚNICO ponto de finalização
        setIsLoading(false);
      }
    };

    loadEverythingFast();
  }, []);

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <Card className="bg-gray-900 border-gray-800 hover:border-orange-500 transition-all duration-300">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-300">{title}</CardTitle>
        <Icon className={`w-5 h-5 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white">{value}</div>
      </CardContent>
    </Card>
  );

  // ⚡ LOADING OTIMIZADO - exibido apenas durante verificações paralelas
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  if (!hasConnection) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Dashboard
            </h1>
            <p className="text-gray-400 text-lg">
              Visão geral das suas operações em massa
            </p>
          </div>
          <Card className="bg-gray-900 border-gray-800 text-center py-12">
            <Package className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-400 text-lg mb-4">Por favor, conecte sua loja Shopify primeiro.</p>
            <Button onClick={() => navigate('/Connection')} className="bg-orange-600 hover:bg-orange-700">Ir para Conexão</Button>
          </Card>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Dashboard
          </h1>
          <p className="text-gray-400 text-lg">
            Visão geral das suas operações em massa
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Produtos Carregados"
            value={stats.totalProducts.toLocaleString()}
            icon={ShoppingBag}
            color="text-blue-400"
          />
          <StatCard
            title="Variantes Totais"
            value={stats.totalVariants.toLocaleString()}
            icon={Layers}
            color="text-purple-400"
          />
          <StatCard
            title="Operações Concluídas"
            value={stats.successfulOperations}
            icon={CheckCircle}
            color="text-green-400"
          />
          <StatCard
            title="Operações Ativas"
            value={stats.pendingOperations}
            icon={Activity}
            color="text-orange-400"
          />
        </div>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-orange-400" />
              Ações Rápidas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link to={createPageUrl("Connection")}>
                <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white h-12 flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  Conectar Loja
                </Button>
              </Link>
              <Link to={createPageUrl("Products")}>
                <Button className="w-full bg-gray-700 hover:bg-gray-600 text-white h-12 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5" />
                  Gerenciar Produtos
                </Button>
              </Link>
              <Link to={createPageUrl("Reports")}>
                <Button className="w-full bg-gray-700 hover:bg-gray-600 text-white h-12 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Ver Relatórios
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
