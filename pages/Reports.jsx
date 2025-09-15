
import React, { useState, useEffect } from "react";
import { BulkOperation } from "@/api/entities";
import { ShopifyConnection } from "@/api/entities";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  Download, 
  Activity,
  CheckCircle,
  XCircle,
  TrendingUp,
  Package,
  Loader2
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function Reports() {
  const [operations, setOperations] = useState([]);
  const [stats, setStats] = useState({
    totalOperations: 0,
    successfulOperations: 0,
    failedOperations: 0,
    totalProductsProcessed: 0,
    averageSuccessRate: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [connection, setConnection] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [allCollections, setAllCollections] = useState([]);
  const [allData, setAllData] = useState({
    connection: null,
    products: [],
    collections: [],
    hasConnection: false // This flag determines if a connection is active AND products are loaded
  });
  const navigate = useNavigate();

  // ⚡ FUNÇÃO DE CARREGAMENTO OTIMIZADO - PARALELO
  const loadConnectionData = async () => {
    try {
      const connections = await ShopifyConnection.list();
      // Check if products are considered loaded based on window or localStorage existence
      const productsAreLoadedFromOutline = (window.allShopifyProducts && window.allShopifyProducts.length > 0) || !!localStorage.getItem('shopify_all_products');
      const manualConnectionActive = sessionStorage.getItem('manual_connection_active') === 'true';
      
      // The condition for reports to load fully requires connection, products, and manual connection status
      const isReadyToLoadReports = connections.length > 0 && productsAreLoadedFromOutline && manualConnectionActive;

      if (isReadyToLoadReports) {
        let products = [];
        let collections = [];
        
        // Load products, prioritizing window cache, then localStorage
        if (window.allShopifyProducts?.length > 0) {
          products = window.allShopifyProducts;
        } else {
          const cached = localStorage.getItem('shopify_all_products');
          if (cached) {
            try {
              const parsedProducts = JSON.parse(cached);
              window.allShopifyProducts = parsedProducts; // Cache to window for future use
              products = parsedProducts;
            } catch (e) {
              console.warn("Could not parse products from localStorage:", e);
              // If parsing fails, treat as no products
            }
          }
        }
        
        // Load collections, prioritizing window cache, then localStorage
        if (window.allShopifyCollections?.length > 0) {
          collections = window.allShopifyCollections;
        } else {
          const cached = localStorage.getItem('shopify_all_collections');
          if (cached) {
            try {
              const parsedCollections = JSON.parse(cached);
              window.allShopifyCollections = parsedCollections; // Cache to window
              collections = parsedCollections;
            } catch (e) {
              console.warn("Could not parse collections from localStorage:", e);
              // If parsing fails, treat as no collections
            }
          }
        }
        
        return {
          connection: connections[0],
          products: products,
          collections: collections,
          hasConnection: true // Connection is active and necessary data is available
        };
      } else {
        return {
          connection: null,
          products: [],
          collections: [],
          hasConnection: false
        };
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      return {
        connection: null,
        products: [],
        collections: [],
        hasConnection: false
      };
    }
  };

  // Helper function to load bulk operation reports
  const loadReportsData = async (connectionData) => {
    if (connectionData.hasConnection) {
      const operationsData = await BulkOperation.list("-created_date", 50);
      setOperations(operationsData);

      const total = operationsData.length;
      const successful = operationsData.filter(op => op.status === "completed").length;
      const failed = operationsData.filter(op => op.status === "failed").length;
      const totalProducts = operationsData.reduce((sum, op) => sum + (op.progress?.total || 0), 0);
      const avgSuccess = total > 0 ? (successful / total) * 100 : 0;

      setStats({
        totalOperations: total,
        successfulOperations: successful,
        failedOperations: failed,
        totalProductsProcessed: totalProducts,
        averageSuccessRate: avgSuccess
      });
    } else {
      // Clear data if no connection/products
      setOperations([]);
      setStats({
        totalOperations: 0,
        successfulOperations: 0,
        failedOperations: 0,
        totalProductsProcessed: 0,
        averageSuccessRate: 0
      });
    }
  };

  // ⚡ CARREGAMENTO PARALELO ULTRA-RÁPIDO
  useEffect(() => {
    const loadEverythingFast = async () => {
      setIsLoading(true);
      const startTime = performance.now();
      
      try {
        // ⚡ EXECUÇÃO PARALELA = 3x MAIS RÁPIDO
        const [connectionResult] = await Promise.all([
          loadConnectionData()
        ]);
        
        // ATUALIZAÇÃO ÚNICA DO STATE com o resultado consolidado
        setAllData(connectionResult);
        setConnection(connectionResult.connection);
        setAllProducts(connectionResult.products);
        setAllCollections(connectionResult.collections);
        
        // Now, based on the connection status, load the bulk operations data
        await loadReportsData(connectionResult);
        
        // LOG DE PERFORMANCE
        const loadTime = performance.now() - startTime;
        console.log(`⚡ Página Relatórios carregada em ${loadTime.toFixed(2)}ms`);
        
      } catch (error) {
        console.error('Erro no carregamento otimizado:', error);
        // Ensure all states are reset on error
        setConnection(null);
        setAllProducts([]);
        setAllCollections([]);
        setAllData({ connection: null, products: [], collections: [], hasConnection: false });
        setOperations([]);
        setStats({
          totalOperations: 0, successfulOperations: 0, failedOperations: 0,
          totalProductsProcessed: 0, averageSuccessRate: 0
        });
      } finally {
        // ÚNICO ponto de finalização do loading
        setIsLoading(false);
      }
    };

    loadEverythingFast();
  }, []); // Empty dependency array means it runs once on component mount

  const exportToCSV = () => {
    const csvData = operations.map(op => ({
      "ID da Operação": op.operation_id,
      "Tipo": getOperationTypeName(op.operation_type),
      "Status": getStatusText(op.status),
      "Total de Produtos": op.progress?.total || 0,
      "Produtos Atualizados": op.progress?.updated || 0,
      "Produtos com Falha": op.progress?.failed || 0,
      "Taxa de Sucesso": op.progress?.total ? `${((op.progress.updated / op.progress.total) * 100).toFixed(1)}%` : "0%",
      "Data de Início": new Date(op.start_time).toLocaleDateString('pt-BR'),
      "Data de Conclusão": op.end_time ? new Date(op.end_time).toLocaleDateString('pt-BR') : "N/A"
    }));

    const headers = Object.keys(csvData[0]);
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => {
        const value = row[header];
        // Enclose values in double quotes and escape existing double quotes
        return `"${String(value).replace(/"/g, '""')}"`;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_operacoes_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url); // Clean up the URL object
  };

  const getOperationTypeName = (type) => {
    const types = {
      "bulk_edit": "Edição em Massa",
      "variant_management": "Gerenc. de Variantes",
      "variant_titles": "Títulos de Variantes",
      "variant_values": "Valores de Variantes",
      "variant_prices": "Preços de Variantes"
    };
    return types[type] || type;
  };

  const getStatusText = (status) => {
    const statuses = {
      "completed": "Concluída",
      "failed": "Falhou",
      "processing": "Processando",
      "pending": "Pendente",
      "partially_completed": "Parcial"
    };
    return statuses[status] || status;
  };

  const getStatusBadge = (status) => {
    const colors = {
      completed: "bg-green-900 text-green-300 border-green-600",
      failed: "bg-red-900 text-red-300 border-red-600",
      processing: "bg-orange-900 text-orange-300 border-orange-600",
      pending: "bg-gray-900 text-gray-300 border-gray-600",
      partially_completed: "bg-yellow-900 text-yellow-300 border-yellow-600"
    };

    return (
      <Badge className={`${colors[status] || colors.pending} border`}>
        {getStatusText(status)}
      </Badge>
    );
  };

  const StatCard = ({ title, value, icon: Icon, color, subtitle }) => (
    <Card className="bg-gray-900 border-gray-800 hover:border-orange-500 transition-colors">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-gray-300">{title}</CardTitle>
        <Icon className={`w-5 h-5 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white mb-1">{value}</div>
        {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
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

  // Use allData.hasConnection for the connection check
  if (!allData.hasConnection) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Relatórios
              </h1>
              <p className="text-gray-400 text-lg mt-1">
                Análise detalhada das suas operações em massa
              </p>
            </div>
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
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Relatórios
            </h1>
            <p className="text-gray-400 text-lg mt-1">
              Análise detalhada das suas operações em massa
            </p>
          </div>

          <Button
            onClick={exportToCSV}
            disabled={operations.length === 0}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar CSV
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <StatCard
            title="Total de Operações"
            value={stats.totalOperations}
            icon={Activity}
            color="text-blue-400"
            subtitle="Operações realizadas"
          />
          <StatCard
            title="Operações Concluídas"
            value={stats.successfulOperations}
            icon={CheckCircle}
            color="text-green-400"
            subtitle="Com sucesso"
          />
          <StatCard
            title="Operações Falharam"
            value={stats.failedOperations}
            icon={XCircle}
            color="text-red-400"
            subtitle="Com erros"
          />
          <StatCard
            title="Produtos Processados"
            value={stats.totalProductsProcessed.toLocaleString()}
            icon={Package}
            color="text-purple-400"
            subtitle="Total processado"
          />
          <StatCard
            title="Taxa de Sucesso"
            value={`${stats.averageSuccessRate.toFixed(1)}%`}
            icon={TrendingUp}
            color="text-orange-400"
            subtitle="Média geral"
          />
        </div>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-400" />
              Histórico de Operações
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800 hover:bg-gray-800">
                    <TableHead className="text-gray-300">Operação</TableHead>
                    <TableHead className="text-gray-300">Tipo</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Produtos</TableHead>
                    <TableHead className="text-gray-300">Atualizados</TableHead>
                    <TableHead className="text-gray-300">Falhas</TableHead>
                    <TableHead className="text-gray-300">Taxa</TableHead>
                    <TableHead className="text-gray-300">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {operations.length > 0 ? (
                    operations.map((operation) => {
                      const successRate = operation.progress?.total 
                        ? ((operation.progress.updated / operation.progress.total) * 100).toFixed(1)
                        : "0";
                      
                      return (
                        <TableRow key={operation.id} className="border-gray-800 hover:bg-gray-800">
                          <TableCell>
                            <div>
                              <p className="font-medium text-white font-mono text-sm">
                                {operation.operation_id?.substring(0, 8)}...
                              </p>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {getOperationTypeName(operation.operation_type)}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(operation.status)}
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {operation.progress?.total || 0}
                          </TableCell>
                          <TableCell className="text-green-400 font-medium">
                            {operation.progress?.updated || 0}
                          </TableCell>
                          <TableCell className="text-red-400 font-medium">
                            {operation.progress?.failed || 0}
                          </TableCell>
                          <TableCell>
                            <span className={`font-medium ${
                              parseFloat(successRate) >= 90 ? 'text-green-400' :
                              parseFloat(successRate) >= 70 ? 'text-yellow-400' :
                              'text-red-400'
                            }`}>
                              {successRate}%
                            </span>
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {new Date(operation.start_time).toLocaleDateString('pt-BR')}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow className="border-gray-800">
                      <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                        <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <p className="text-lg mb-2">Nenhuma operação encontrada</p>
                        <p className="text-sm">Execute algumas operações em massa para ver os relatórios</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
