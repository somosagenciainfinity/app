import React, { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useSubscription } from './SubscriptionGuard';
import { AlertTriangle, Lock, CreditCard, CheckCircle, XCircle } from 'lucide-react';

export default function PreOperationCheck({ 
  productsToProcess, 
  onProceed, 
  onCancel,
  operationType = "edição em massa"
}) {
  const [usageCheck, setUsageCheck] = useState(null);
  const [isChecking, setIsChecking] = useState(true);
  const { subscription, checkUsageLimit } = useSubscription();
  const navigate = useNavigate();

  useEffect(() => {
    const performCheck = async () => {
      if (!subscription || productsToProcess === 0) {
        setIsChecking(false);
        return;
      }

      const result = await checkUsageLimit(productsToProcess);
      setUsageCheck(result);
      setIsChecking(false);
    };

    performCheck();
  }, [subscription, productsToProcess, checkUsageLimit]);

  if (isChecking) {
    return (
      <Alert className="border-blue-600 bg-blue-900/20">
        <CheckCircle className="w-4 h-4 text-blue-400 animate-spin" />
        <AlertDescription className="text-blue-300">
          Verificando limites de uso...
        </AlertDescription>
      </Alert>
    );
  }

  // Plano pago - sem restrições
  if (subscription?.plan_name !== 'GRATUITO') {
    return (
      <Alert className="border-green-600 bg-green-900/20">
        <CheckCircle className="w-4 h-4 text-green-400" />
        <AlertDescription className="text-green-300">
          <div className="flex justify-between items-center">
            <div>
              <strong>Plano {subscription.plan_name}:</strong> Você pode processar {productsToProcess} produtos sem restrições.
            </div>
            <Button onClick={() => onProceed(productsToProcess)} className="bg-green-600 hover:bg-green-700">
              Prosseguir
            </Button>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Limite atingido - bloqueio total
  if (!usageCheck?.allowed) {
    return (
      <Alert className="border-red-600 bg-red-900/20">
        <XCircle className="w-4 h-4 text-red-400" />
        <AlertDescription className="text-red-300">
          <div className="space-y-4">
            <div>
              <strong>Limite Atingido!</strong> Você já processou {subscription?.products_processed_count}/100 produtos no plano gratuito.
            </div>
            
            <div className="flex gap-3">
              <Button onClick={() => navigate('/Assinaturas')} className="bg-orange-600 hover:bg-orange-700">
                <CreditCard className="w-4 h-4 mr-2" />
                Fazer Upgrade
              </Button>
              <Button onClick={onCancel} variant="outline" className="border-gray-600">
                Cancelar
              </Button>
            </div>
            
            <div className="text-xs text-gray-400">
              Planos pagos têm processamento ilimitado
            </div>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Pode processar apenas parte dos produtos
  if (!usageCheck?.can_process_all) {
    return (
      <Alert className="border-yellow-600 bg-yellow-900/20">
        <AlertTriangle className="w-4 h-4 text-yellow-400" />
        <AlertDescription className="text-yellow-300">
          <div className="space-y-4">
            <div>
              <strong>Limite Parcial:</strong> Você só pode processar <Badge className="bg-yellow-700 text-yellow-100">{usageCheck.allowed_count}</Badge> dos {productsToProcess} produtos selecionados.
            </div>
            
            <div className="bg-yellow-900/30 p-3 rounded">
              <div className="text-sm space-y-1">
                <div>• Produtos selecionados: {productsToProcess}</div>
                <div>• Produtos processáveis: {usageCheck.allowed_count}</div>
                <div>• Limite restante: {usageCheck.remaining}</div>
                <div>• Uso atual: {usageCheck.current_count}/100 ({Math.round(usageCheck.usage_percentage)}%)</div>
              </div>
            </div>
            
            <div className="flex gap-3">
              <Button onClick={() => onProceed(usageCheck.allowed_count)} className="bg-yellow-600 hover:bg-yellow-700">
                Processar {usageCheck.allowed_count} Produtos
              </Button>
              <Button onClick={() => navigate('/Assinaturas')} variant="outline" className="border-orange-600 text-orange-400">
                <CreditCard className="w-4 h-4 mr-2" />
                Upgrade para Todos
              </Button>
              <Button onClick={onCancel} variant="outline" className="border-gray-600">
                Cancelar
              </Button>
            </div>
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  // Pode processar todos, mas mostrar aviso se próximo do limite
  const isNearLimit = (usageCheck.current_count + productsToProcess) >= 80;

  return (
    <Alert className={isNearLimit ? "border-yellow-600 bg-yellow-900/20" : "border-green-600 bg-green-900/20"}>
      <CheckCircle className={`w-4 h-4 ${isNearLimit ? 'text-yellow-400' : 'text-green-400'}`} />
      <AlertDescription className={isNearLimit ? "text-yellow-300" : "text-green-300"}>
        <div className="flex justify-between items-center">
          <div>
            <strong>Operação permitida:</strong> Processar {productsToProcess} produtos. 
            {isNearLimit && ` Após esta operação você terá ${usageCheck.remaining - productsToProcess} produtos restantes.`}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => onProceed(productsToProcess)} className={isNearLimit ? "bg-yellow-600 hover:bg-yellow-700" : "bg-green-600 hover:bg-green-700"}>
              Prosseguir
            </Button>
            {isNearLimit && (
              <Button onClick={() => navigate('/Assinaturas')} size="sm" variant="outline" className="border-orange-600 text-orange-400">
                Upgrade
              </Button>
            )}
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
}