import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, Crown, ArrowRight, CheckCircle } from "lucide-react";

export default function UpgradeRequiredPage({ 
    feature, 
    requiredPlans, 
    currentPlan, 
    description 
}) {
    const navigate = useNavigate();
    
    const planDetails = {
        BASIC: { 
            price: "R$ 37/mês", 
            color: "bg-blue-600", 
            features: ["Edição de produtos ilimitada", "1 loja conectada"]
        },
        PRO: { 
            price: "R$ 57/mês", 
            color: "bg-purple-600", 
            features: ["Todos os recursos BASIC", "Gestão de variantes", "3 lojas conectadas"]
        },
        MASTER: { 
            price: "R$ 97/mês", 
            color: "bg-orange-600", 
            features: ["Todos os recursos PRO", "Otimização de imagens", "Lojas ilimitadas", "Agendamento"]
        }
    };
    
    return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
            <Card className="bg-gray-900 border-gray-700 max-w-2xl w-full text-center">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <div className="p-4 bg-orange-600/20 rounded-full">
                            <Lock className="w-16 h-16 text-orange-400" />
                        </div>
                    </div>
                    <CardTitle className="text-white text-3xl mb-2">
                        {feature} Bloqueado
                    </CardTitle>
                    <p className="text-gray-300 text-lg">
                        {description || `Esta funcionalidade está disponível apenas para os planos: ${requiredPlans.join(', ')}`}
                    </p>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="bg-gray-800 rounded-lg p-4">
                        <p className="text-gray-400 text-sm mb-2">Seu plano atual:</p>
                        <Badge className="bg-gray-700 text-gray-300 text-lg px-4 py-2">
                            {currentPlan}
                        </Badge>
                    </div>
                    
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-white">Planos que incluem {feature}:</h3>
                        <div className="grid gap-4">
                            {requiredPlans.map(plan => {
                                const details = planDetails[plan];
                                return (
                                    <div key={plan} className="bg-gray-800 border border-gray-700 rounded-lg p-4 text-left">
                                        <div className="flex justify-between items-center mb-3">
                                            <h4 className="text-xl font-bold text-white">{plan}</h4>
                                            <Badge className={`${details.color} text-white`}>
                                                {details.price}
                                            </Badge>
                                        </div>
                                        <div className="space-y-2">
                                            {details.features.map((feat, index) => (
                                                <div key={index} className="flex items-center gap-2">
                                                    <CheckCircle className="w-4 h-4 text-green-400" />
                                                    <span className="text-gray-300 text-sm">{feat}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    
                    <div className="space-y-3">
                        <Button 
                            onClick={() => navigate('/Assinaturas')}
                            className="w-full bg-orange-600 hover:bg-orange-700 text-lg py-3"
                        >
                            <Crown className="w-5 h-5 mr-2" />
                            Ver Planos e Fazer Upgrade
                            <ArrowRight className="w-5 h-5 ml-2" />
                        </Button>
                        
                        <Button 
                            onClick={() => navigate('/Dashboard')}
                            variant="ghost"
                            className="w-full text-gray-400 hover:text-white"
                        >
                            Voltar ao Dashboard
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}