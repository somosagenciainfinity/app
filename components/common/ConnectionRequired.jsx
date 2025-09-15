import React from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function ConnectionRequired({ title, subtitle }) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            {title}
          </h1>
          <p className="text-gray-400 text-lg">
            {subtitle}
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