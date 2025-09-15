import React from 'react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Crown, Zap, AlertTriangle } from 'lucide-react';

export default function UsageIndicator({ subscription, currentUser, className = "" }) {
  const navigate = useNavigate();

  // ✅ CRÍTICO: NÃO mostrar para administradores
  if (currentUser?.role === 'admin') {
    return null;
  }

  // ✅ CRÍTICO: NÃO mostrar para planos pagos
  if (['BASIC', 'PRO', 'MASTER'].includes(subscription?.plan_name)) {
    return null;
  }

  // ✅ CRÍTICO: Mostrar APENAS para usuários gratuitos
  if (!subscription || subscription.plan_name !== 'GRATUITO') {
    return null;
  }

  const getUsageColor = () => {
    if (subscription.usage_percentage >= 95) return 'text-red-400';
    if (subscription.usage_percentage >= 80) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getProgressColor = () => {
    if (subscription.usage_percentage >= 95) return '#dc2626';
    if (subscription.usage_percentage >= 80) return '#d97706';
    return '#059669';
  };

  const getIcon = () => {
    if (subscription.usage_percentage >= 95) return <AlertTriangle className="w-5 h-5 text-red-400" />;
    if (subscription.usage_percentage >= 80) return <TrendingUp className="w-5 h-5 text-yellow-400" />;
    return <Zap className="w-5 h-5 text-green-400" />;
  };

  const getMessage = () => {
    if (subscription.is_blocked) return 'Limite atingido - Upgrade necessário';
    if (subscription.is_critical_limit) return `Apenas ${subscription.remaining_products} produtos restantes`;
    if (subscription.is_near_limit) return 'Limite próximo - Considere fazer upgrade';
    return `${subscription.remaining_products} produtos disponíveis`;
  };

  return (
    <Card className={`bg-gray-900 border-gray-700 ${className}`}>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getIcon()}
              <div>
                <h3 className="text-white font-semibold text-sm">Plano Gratuito</h3>
                <p className={`text-xs ${getUsageColor()}`}>
                  {getMessage()}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-white font-semibold text-sm">
                {subscription.products_processed_count}/100
              </p>
              <p className="text-gray-400 text-xs">produtos</p>
            </div>
          </div>

          <div className="space-y-2">
            <Progress 
              value={subscription.usage_percentage} 
              className="h-2"
              style={{
                '--progress-color': getProgressColor()
              }}
            />
            
            <div className="flex justify-between text-xs text-gray-400">
              <span>{Math.round(subscription.usage_percentage)}% usado</span>
              {!subscription.is_blocked && (
                <span>{subscription.remaining_products} restantes</span>
              )}
            </div>
          </div>

          {subscription.usage_percentage >= 80 && (
            <Button 
              onClick={() => navigate('/Assinaturas')} 
              size="sm" 
              className="w-full bg-orange-600 hover:bg-orange-700"
            >
              {subscription.is_blocked ? 'Upgrade Obrigatório' : 'Fazer Upgrade'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}