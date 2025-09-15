
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { BulkOperation } from "@/api/entities";
import { 
  Activity, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye,
  X
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";

export default function BulkProgressModal({ operation: initialOperation, isOpen, onClose }) {
  const [operation, setOperation] = useState(initialOperation);
  const [showDetails, setShowDetails] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setOperation(initialOperation);
  }, [initialOperation]);

  useEffect(() => {
    if (!isOpen || !operation?.id) return;

    const interval = setInterval(async () => {
      if (operation.status === "completed" || operation.status === "failed") {
        clearInterval(interval);
        
        // ✅ DISPARAR EVENTO QUANDO OPERAÇÃO COMPLETA
        if (operation.status === "completed") {
          window.dispatchEvent(new CustomEvent('variantOperationComplete'));
        }
        
        return;
      }
      try {
        const updatedOperation = await BulkOperation.get(operation.id);
        setOperation(updatedOperation);
      } catch (error) {
        console.error("Erro ao atualizar progresso:", error);
        clearInterval(interval);
      }
    }, 2000); // Polling a cada 2 segundos

    return () => clearInterval(interval);
  }, [isOpen, operation?.id, operation?.status]);

  // ✅ FUNÇÃO PARA OBTER TÍTULO DO PRODUTO (CORRIGIDA)
  const getProductTitle = (productId) => {
    if (!productId || !window.allShopifyProducts) return `ID ${productId}`;
    
    const product = window.allShopifyProducts.find(p => String(p.id) === String(productId));
    return product ? product.title : `ID ${productId}`;
  };

  if (!operation) return null;

  const { progress } = operation;
  const progressPercentage = progress && progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;

  const getStatusInfo = () => {
    switch (operation.status) {
      case "processing":
        return {
          icon: <Activity className="w-5 h-5 text-orange-400 animate-spin" />,
          text: "Processando",
          color: "text-orange-400"
        };
      case "completed":
        return {
          icon: <CheckCircle className="w-5 h-5 text-green-400" />,
          text: "Concluído",
          color: "text-green-400"
        };
      case "failed":
        return {
          icon: <XCircle className="w-5 h-5 text-red-400" />,
          text: "Falhou",
          color: "text-red-400"
        };
      default:
        return {
          icon: <Clock className="w-5 h-5 text-gray-400" />,
          text: "Pendente",
          color: "text-gray-400"
        };
    }
  };

  const statusInfo = getStatusInfo();

  const StatCard = ({ title, value, color = "text-white" }) => (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <div className="text-center">
        <div className={`text-2xl font-bold ${color}`}>{value || 0}</div>
        <div className="text-sm text-gray-400 mt-1">{title}</div>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              {statusInfo.icon}
              Sistema de Progresso em Tempo Real
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status e Progresso */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {operation.operation_type === "bulk_edit" ? "Edição em Massa" : "Operação de Variantes"}
                </h3>
                <p className={`text-sm ${statusInfo.color}`}>
                  Status: {statusInfo.text}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-white">
                  {progressPercentage}%
                </div>
                <div className="text-sm text-gray-400">
                  {progress?.processed || 0} de {progress?.total || 0}
                </div>
              </div>
            </div>

            <Progress 
              value={progressPercentage} 
              className="w-full h-3"
            />
          </div>

          {/* Estatísticas em Tempo Real */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard 
              title="Analisados" 
              value={progress?.processed} 
              color="text-blue-400" 
            />
            <StatCard 
              title="Atualizados" 
              value={progress?.updated} 
              color="text-green-400" 
            />
            <StatCard 
              title="Falharam" 
              value={progress?.failed} 
              color="text-red-400" 
            />
            <StatCard 
              title="Inalterados" 
              value={progress?.unchanged} 
              color="text-gray-400" 
            />
          </div>

          {/* Detalhes */}
          {operation.results && operation.results.length > 0 && (
            <div>
              <Button
                variant="outline"
                onClick={() => setShowDetails(!showDetails)}
                className="w-full bg-transparent border-gray-600 text-white hover:bg-gray-800"
              >
                <Eye className="w-4 h-4 mr-2" />
                {showDetails ? "Ocultar Detalhes" : "Ver Detalhes"}
              </Button>

              {showDetails && (
                <Card className="bg-gray-800 border-gray-700 mt-4">
                  <CardHeader>
                    <CardTitle className="text-white text-sm">
                      Resultados Detalhados
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="max-h-60 overflow-y-auto space-y-2">
                      {operation.results.map((result, index) => (
                        <div 
                          key={index} 
                          className="flex items-center justify-between p-2 bg-gray-700 rounded"
                        >
                          <div className="flex-1 min-w-0">
                            <span className="text-sm text-white font-medium block truncate">
                              {getProductTitle(result.product_id)}
                            </span>
                            <p className="text-xs text-gray-400 mt-1">
                              {result.message}
                            </p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded ml-3 flex-shrink-0 ${
                            result.status === "updated" ? "bg-green-900 text-green-300" :
                            result.status === "failed" ? "bg-red-900 text-red-300" :
                            "bg-gray-600 text-gray-300"
                          }`}>
                            {result.status === "updated" ? "Atualizado" :
                             result.status === "failed" ? "Falha" : "Inalterado"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Botões */}
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={onClose}
              className="bg-transparent border-gray-600 text-white hover:bg-gray-800"
            >
              {operation.status === "completed" || operation.status === "failed" ? "Fechar" : "Minimizar"}
            </Button>
            {(operation.status === "completed" || operation.status === "failed") && (
              <Button
                className="bg-orange-600 hover:bg-orange-700 text-white"
                onClick={() => {
                  onClose();
                  navigate('/Products');
                }}
              >
                Ver Produtos
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
