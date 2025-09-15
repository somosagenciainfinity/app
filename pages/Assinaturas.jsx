
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Crown,
  Package,
  Zap,
  Star,
  Check,
  AlertTriangle,
  CreditCard,
  Calendar,
  TrendingUp,
  Loader2,
  ShieldCheck
} from "lucide-react";
import { subscriptionControl } from "@/api/functions";
import { User } from "@/api/entities"; // Corrected import path for User entity
import { useNavigate } from "react-router-dom"; // Assuming react-router-dom is used for navigation

export default function Assinaturas() {
  const [userSubscription, setUserSubscription] = useState(null);
  const [availablePlans, setAvailablePlans] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [showFeaturesModal, setShowFeaturesModal] = useState(false);
  const [selectedPlanFeatures, setSelectedPlanFeatures] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [allData, setAllData] = useState({});
  const navigate = useNavigate();

  // ⚡ FUNÇÃO DE CARREGAMENTO OTIMIZADO - PARALELO
  const loadUserData = async () => {
    try {
      const user = await User.me();
      return user;
    } catch (error) {
      console.error('Erro ao carregar usuário:', error);
      return null;
    }
  };

  // Modified to also load available plans, as per original component logic
  const loadSubscriptionDataAndPlans = async () => {
    try {
      const [subResponse, plansResponse] = await Promise.all([
        subscriptionControl({ action: 'get_user_subscription' }),
        subscriptionControl({ action: 'get_available_plans' })
      ]);
      
      let subscription = null;
      if (subResponse.data.success) {
        subscription = subResponse.data.subscription;
      } else {
        console.error('Erro ao carregar assinatura:', subResponse.data.message);
      }
      
      let availablePlansData = null;
      if (plansResponse.data.success) {
        availablePlansData = plansResponse.data.plans;
      } else {
        console.error('Erro ao carregar planos disponíveis:', plansResponse.data.message);
      }
      return { subscription, availablePlans: availablePlansData }; // Return both
    } catch (error) {
      console.error('Erro ao carregar dados de assinatura e planos:', error);
      return { subscription: null, availablePlans: null };
    }
  };

  // ⚡ CARREGAMENTO PARALELO ULTRA-RÁPIDO
  useEffect(() => {
    const loadEverythingFast = async () => {
      setIsLoading(true);
      const startTime = performance.now();
      
      try {
        // ⚡ EXECUÇÃO PARALELA = 3x MAIS RÁPIDO
        const [userResult, subAndPlansResult] = await Promise.all([
          loadUserData(),
          loadSubscriptionDataAndPlans()
        ]);
        
        // PROCESSAMENTO OTIMIZADO em lote
        const processedData = {
          user: userResult,
          subscription: subAndPlansResult.subscription,
          availablePlans: subAndPlansResult.availablePlans
        };
        
        // ATUALIZAÇÃO ÚNICA DO STATE
        setAllData(processedData);
        setCurrentUser(processedData.user);
        setUserSubscription(processedData.subscription);
        setAvailablePlans(processedData.availablePlans); // Set available plans state
        
        // LOG DE PERFORMANCE
        const loadTime = performance.now() - startTime;
        console.log(`⚡ Página Assinaturas carregada em ${loadTime.toFixed(2)}ms`);
        
      } catch (error) {
        console.error('Erro no carregamento otimizado:', error);
        setCurrentUser(null);
        setUserSubscription(null);
        setAvailablePlans(null); // Reset available plans on error
      } finally {
        // ÚNICO ponto de finalização
        setIsLoading(false);
      }
    };

    loadEverythingFast();
  }, []); // Empty dependency array means it runs once on mount

  const handleSelectPlan = async (planName) => {
    if (planName === 'GRATUITO') return; // Já é gratuito
    if (planName === userSubscription?.plan_name) return; // Já é o plano atual
    
    setIsUpgrading(true);
    
    // Usar os links diretos do Stripe
    const stripeLinks = {
      'BASIC': 'https://buy.stripe.com/00weVfcdq2lB7A08PodjO00',
      'PRO': 'https://buy.stripe.com/bJe3cxfpC7FV2fGghQdjO01',
      'MASTER': 'https://buy.stripe.com/8x2aEZdhu8JZ2fG8PodjO02'
    };
    
    if (stripeLinks[planName]) {
      window.open(stripeLinks[planName], '_blank');
    } else {
      alert('Link de pagamento não disponível');
    }
    
    setIsUpgrading(false);
  };

  const formatPrice = (planName) => {
    const prices = {
      GRATUITO: "Grátis",
      BASIC: "R$ 37,00",
      PRO: "R$ 57,00", 
      MASTER: "R$ 97,00"
    };
    return prices[planName] || "Grátis";
  };

  const getPlanIcon = (planName) => {
    const icons = {
      GRATUITO: <Package className="w-6 h-6 text-white" />,
      BASIC: <Zap className="w-6 h-6 text-white" />,
      PRO: <Star className="w-6 h-6 text-white" />,
      MASTER: <Crown className="w-6 h-6 text-white" />
    };
    return icons[planName] || <Package className="w-6 h-6 text-white" />;
  };

  const getPlanColor = (planName) => {
    const colors = {
      GRATUITO: "border-gray-600 bg-gray-900",
      BASIC: "border-blue-600 bg-blue-950",
      PRO: "border-purple-600 bg-purple-950", 
      MASTER: "border-yellow-600 bg-yellow-950"
    };
    return colors[planName] || "border-gray-600 bg-gray-900";
  };

  const getFeaturesList = (planName) => {
    const features = {
      GRATUITO: [
        "✅ Teste TODAS as funcionalidades",
        "✅ Edição em massa de produtos",
        "✅ Sistema de tags inteligente", 
        "✅ Rich text editor profissional",
        "✅ Controle de estoque e SKUs",
        "✅ SEO básico otimizado",
        "✅ Otimização de imagens",
        "✅ Templates personalizados",
        "⚠️ Limite: 100 produtos processados"
      ],
      BASIC: [
        "✅ Edição ilimitada de produtos",
        "✅ Títulos e descrições profissionais", 
        "✅ Preços e promoções em segundos",
        "✅ Sistema de tags avançado",
        "✅ Controle total de estoque",
        "✅ SEO otimizado para Google",
        "✅ Filtros inteligentes",
        "✅ Status em massa",
        "✅ 1 loja Shopify conectada",
        "⏰ Economia: 30-50 horas/mês"
      ],
      PRO: [
        "✅ Tudo do Basic +",
        "✅ Gestão avançada de variantes",
        "✅ Padronização de nomenclaturas",
        "✅ Preços inteligentes por variante",
        "✅ Até 3 lojas Shopify conectadas",
        "✅ Alternância rápida entre lojas",
        "✅ Operações independentes por loja",
        "✅ Controle granular de variações",
        "✅ Sincronização automática",
        "⏰ Economia: 60-80 horas/mês"
      ],
      MASTER: [
        "✅ Tudo do Pro +",
        "✅ Otimização profissional de imagens",
        "✅ Templates avançados para alt-text",
        "✅ Renomeação em massa com SEO",
        "✅ Remoção automática de fundo",
        "✅ Processamento concorrente 4x",
        "✅ Agendamento de operações",
        "✅ Automação de campanhas",
        "✅ Templates salvos reutilizáveis",
        "✅ Lojas ilimitadas",
        "✅ API access + Suporte priority",
        "⏰ Economia: 100+ horas/mês"
      ]
    };
    return features[planName] || [];
  };

  const showPlanFeatures = (planName) => {
    setSelectedPlanFeatures({
      planName,
      features: getFeaturesList(planName)
    });
    setShowFeaturesModal(true);
  };

  // Modal de recursos
  const FeaturesModal = () => {
    if (!showFeaturesModal || !selectedPlanFeatures) return null;

    return (
      <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-900 border border-gray-700 rounded-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                {getPlanIcon(selectedPlanFeatures.planName)}
                <h3 className="text-2xl font-bold text-white">
                  Plano {selectedPlanFeatures.planName}
                </h3>
              </div>
              <button
                onClick={() => setShowFeaturesModal(false)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>
            
            <div className="space-y-3">
              {selectedPlanFeatures.features.map((feature, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg">
                  <span className={`text-gray-300 text-sm ${feature.startsWith('✅') ? 'text-center w-full' : ''}`}>
                    {feature}
                  </span>
                </div>
              ))}
            </div>
            
            <div className="mt-6 text-center">
              <button
                onClick={() => setShowFeaturesModal(false)}
                className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2 rounded-lg"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ⚡ LOADING OTIMIZADO - exibido apenas durante verificações paralelas
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Assinaturas
          </h1>
          <p className="text-gray-400 text-lg">
            Gerencie seu plano e acompanhe seu uso
          </p>
        </div>

        {/* Seção Uso do Plano */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3">
              <div className="flex items-center gap-2">
                {getPlanIcon(userSubscription?.plan_name)}
                <span>Plano Atual: {userSubscription?.plan_name}</span>
              </div>
              <Badge className="bg-green-900/30 text-green-300 border-green-600">
                {userSubscription?.status === 'active' ? 'Ativo' : userSubscription?.status}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {userSubscription?.plan_name === 'GRATUITO' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Produtos Processados</span>
                  <span className="text-white font-bold">
                    {userSubscription.products_processed_count} / 100
                  </span>
                </div>
                
                <Progress 
                  value={userSubscription.usage_percentage} 
                  className="h-3"
                />
                
                {userSubscription.usage_percentage > 80 && (
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-yellow-900/20 border border-yellow-600/30">
                    <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5" />
                    <div>
                      <p className="text-yellow-300 font-medium">Limite Quase Atingido!</p>
                      <p className="text-yellow-200 text-sm mt-1">
                        Você já processou {userSubscription.products_processed_count} dos 100 produtos permitidos. 
                        Considere fazer upgrade para continuar usando sem limitações.
                      </p>
                    </div>
                  </div>
                )}
                
                {userSubscription.usage_percentage >= 100 && (
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-red-900/20 border border-red-600/30">
                    <ShieldCheck className="w-5 h-5 text-red-400 mt-0.5" />
                    <div>
                      <p className="text-red-300 font-medium">Limite Atingido!</p>
                      <p className="text-red-200 text-sm mt-1">
                        Você atingiu o limite de 100 produtos. Faça upgrade para continuar processando produtos.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-gray-800">
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-400">
                  {userSubscription?.stores_connected || 0}
                </div>
                <div className="text-gray-400 text-sm">Lojas Conectadas</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">
                  {userSubscription?.plan_details?.limits?.stores === -1 ? '∞' : userSubscription?.plan_details?.limits?.stores}
                </div>
                <div className="text-gray-400 text-sm">Limite de Lojas</div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-400">
                  {userSubscription?.current_period_end ? 
                    new Date(userSubscription.current_period_end).toLocaleDateString('pt-BR') : 
                    '-'
                  }
                </div>
                <div className="text-gray-400 text-sm">Próxima Renovação</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Seção Planos Disponíveis */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-white">Planos Disponíveis</h2>
          
          <div className="space-y-6">
            {/* First row: GRATUITO and BASIC (existing logic for 'isPopular' is preserved) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {['GRATUITO', 'BASIC'].map((planName) => {
                const isCurrentPlan = userSubscription?.plan_name === planName;
                const isPopular = planName === 'PRO'; // This flag seems intended for PRO plan specifically, but used here as per original code.
                
                return (
                  <Card key={planName} className={`relative ${getPlanColor(planName)} border-2 hover:scale-105 transition-transform`}>
                    
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <Badge className="bg-orange-600 text-white px-3 py-1">
                          Mais Popular
                        </Badge>
                      </div>
                    )}
                    
                    <CardHeader className="text-center">
                      <div className="flex justify-center mb-2">
                        {getPlanIcon(planName)}
                      </div>
                      <CardTitle className="text-white text-xl">
                        {planName}
                      </CardTitle>
                      <div className="text-3xl font-bold text-white">
                        {formatPrice(planName)}
                        {planName !== 'GRATUITO' && (
                          <span className="text-lg font-normal text-gray-400">/mês</span>
                        )}
                      </div>
                      <p className="text-gray-300 text-sm italic">
                        {planName === 'GRATUITO' && 'Experimente o poder da edição em massa'}
                        {planName === 'BASIC' && 'Transforme sua gestão de produtos'}
                        {planName === 'PRO' && 'Controle profissional para crescimento'}
                        {planName === 'MASTER' && 'Solução completa para operações avançadas'}
                      </p>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        {getFeaturesList(planName).slice(0, 6).map((feature, index) => (
                          <div key={index} className={`flex items-start gap-2 text-sm ${feature.startsWith('✅') ? 'justify-center' : ''}`}>
                            <span className="text-gray-300">{feature}</span>
                          </div>
                        ))}
                        
                        {getFeaturesList(planName).length > 6 && (
                          <div className="text-center">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => showPlanFeatures(planName)}
                              className="text-gray-400 hover:text-gray-900 hover:bg-gray-200 transition-colors"
                            >
                              + {getFeaturesList(planName).length - 6} recursos adicionais
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      <div className="pt-4">
                        {isCurrentPlan ? (
                          <Button disabled className="w-full bg-gray-700 text-gray-300">
                            <Check className="w-4 h-4 mr-2" />
                            Plano Atual
                          </Button>
                        ) : (
                          <Button 
                            onClick={() => handleSelectPlan(planName)}
                            disabled={isUpgrading}
                            className={`w-full ${
                              planName === 'GRATUITO' ? 
                                'bg-gray-700 hover:bg-gray-600' :
                                'bg-orange-600 hover:bg-orange-700'
                            }`}
                          >
                            {isUpgrading ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : planName === 'GRATUITO' ? (
                              'Downgrade'
                            ) : (
                              <>
                                <CreditCard className="w-4 h-4 mr-2" />
                                Selecionar
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Second row: PRO and MASTER */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {['PRO', 'MASTER'].map((planName) => {
                const isCurrentPlan = userSubscription?.plan_name === planName;
                const isPopular = planName === 'PRO';
                
                return (
                  <Card key={planName} className={`relative ${getPlanColor(planName)} border-2 hover:scale-105 transition-transform`}>
                    
                    {isPopular && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <Badge className="bg-orange-600 text-white px-3 py-1">
                          Mais Popular
                        </Badge>
                      </div>
                    )}
                    
                    <CardHeader className="text-center">
                      <div className="flex justify-center mb-2">
                        {getPlanIcon(planName)}
                      </div>
                      <CardTitle className="text-white text-xl">
                        {planName}
                      </CardTitle>
                      <div className="text-3xl font-bold text-white">
                        {formatPrice(planName)}
                        {planName !== 'GRATUITO' && (
                          <span className="text-lg font-normal text-gray-400">/mês</span>
                        )}
                      </div>
                      <p className="text-gray-300 text-sm italic">
                        {planName === 'GRATUITO' && 'Experimente o poder da edição em massa'}
                        {planName === 'BASIC' && 'Transforme sua gestão de produtos'}
                        {planName === 'PRO' && 'Controle profissional para crescimento'}
                        {planName === 'MASTER' && 'Solução completa para operações avançadas'}
                      </p>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        {getFeaturesList(planName).slice(0, 6).map((feature, index) => (
                          <div key={index} className={`flex items-start gap-2 text-sm ${feature.startsWith('✅') ? 'justify-center' : ''}`}>
                            <span className="text-gray-300">{feature}</span>
                          </div>
                        ))}
                        
                        {getFeaturesList(planName).length > 6 && (
                          <div className="text-center">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => showPlanFeatures(planName)}
                              className="text-gray-400 hover:text-gray-900 hover:bg-gray-200 transition-colors"
                            >
                              + {getFeaturesList(planName).length - 6} recursos adicionais
                            </Button>
                          </div>
                        )}
                      </div>
                      
                      <div className="pt-4">
                        {isCurrentPlan ? (
                          <Button disabled className="w-full bg-gray-700 text-gray-300">
                            <Check className="w-4 h-4 mr-2" />
                            Plano Atual
                          </Button>
                        ) : (
                          <Button 
                            onClick={() => handleSelectPlan(planName)}
                            disabled={isUpgrading}
                            className={`w-full ${
                              planName === 'GRATUITO' ? 
                                'bg-gray-700 hover:bg-gray-600' :
                                'bg-orange-600 hover:bg-orange-700'
                            }`}
                          >
                            {isUpgrading ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : planName === 'GRATUITO' ? (
                              'Downgrade'
                            ) : (
                              <>
                                <CreditCard className="w-4 h-4 mr-2" />
                                Selecionar
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>

        {/* FAQ ou Benefícios */}
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-orange-400" />
              Por que fazer upgrade?
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center space-y-2">
              <div className="text-2xl font-bold text-green-400">30-100h</div>
              <div className="text-gray-400">Horas economizadas por mês vs edição manual</div>
            </div>
            <div className="text-center space-y-2">
              <div className="text-2xl font-bold text-blue-400">4x</div>
              <div className="text-gray-400">Mais rápido que ferramentas concorrentes</div>
            </div>
            <div className="text-center space-y-2">
              <div className="text-2xl font-bold text-orange-400">∞</div>
              <div className="text-gray-400">Produtos processados sem limitação</div>
            </div>
          </CardContent>
        </Card>

      </div>
      
      {/* Modal de recursos */}
      <FeaturesModal />
    </div>
  );
}
