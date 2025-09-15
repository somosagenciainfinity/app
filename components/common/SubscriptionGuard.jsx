import React, { createContext, useContext, useState, useEffect } from 'react';
import { subscriptionControl } from '@/api/functions';
import { User } from '@/api/entities';
import UpgradeRequiredPage from './UpgradeRequiredPage';

const SubscriptionContext = createContext();

export const useSubscription = () => {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error('useSubscription deve ser usado dentro de um SubscriptionProvider');
  }
  return context;
};

export function SubscriptionProvider({ children }) {
  const [subscription, setSubscription] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadSubscriptionData = async () => {
      try {
        // Carregar dados do usuário atual
        const user = await User.me();
        setCurrentUser(user);

        // Carregar dados de assinatura
        const response = await subscriptionControl({
          action: 'get_user_subscription'
        });
        
        if (response.data.success) {
          setSubscription(response.data.subscription);
        }
      } catch (error) {
        console.error('Erro ao carregar dados de assinatura:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSubscriptionData();
  }, []);

  const incrementUsage = async (productsProcessed) => {
    try {
      const response = await subscriptionControl({
        action: 'increment_usage',
        data: { productsProcessed }
      });
      
      if (response.data.success) {
        setSubscription(response.data.subscription);
        return response.data.subscription;
      }
    } catch (error) {
      console.error('Erro ao incrementar uso:', error);
      throw error;
    }
  };

  return (
    <SubscriptionContext.Provider value={{
      subscription,
      currentUser,
      isLoading,
      incrementUsage,
      setSubscription
    }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export default function SubscriptionGuard({ children, requiredFeature, currentUser: propCurrentUser }) {
  const { subscription, currentUser: contextUser, isLoading } = useSubscription();
  
  // Usar currentUser do contexto ou da prop
  const user = propCurrentUser || contextUser;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-400">Verificando permissões...</p>
        </div>
      </div>
    );
  }

  // ✅ CRÍTICO: ADMINISTRADORES SEMPRE TÊM ACESSO TOTAL
  if (user?.role === 'admin') {
    return children;
  }

  if (!subscription) {
    return (
      <UpgradeRequiredPage 
        feature="Acesso ao Sistema"
        requiredPlans={['GRATUITO', 'BASIC', 'PRO', 'MASTER']}
        currentPlan="Não identificado"
        description="Não foi possível verificar sua assinatura. Por favor, faça login novamente."
      />
    );
  }

  const featureMap = {
    'products': ['GRATUITO', 'BASIC', 'PRO', 'MASTER'],
    'variants': ['PRO', 'MASTER'],
    'images': ['MASTER'],
    'scheduling': ['MASTER']
  };

  const allowedPlans = featureMap[requiredFeature] || [];

  if (!allowedPlans.includes(subscription.plan_name)) {
    return (
      <UpgradeRequiredPage 
        feature={requiredFeature}
        requiredPlans={allowedPlans.filter(plan => plan !== 'GRATUITO')}
        currentPlan={subscription.plan_name}
      />
    );
  }

  return children;
}