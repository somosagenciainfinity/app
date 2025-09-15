import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Package } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// ✅ COMPONENTE PARA IMAGEM DO PRODUTO
const ProductImage = ({ product, className = "w-12 h-12" }) => {
  const imageUrl = product.featured_image?.url || 
                  (product.images && product.images.length > 0 ? product.images[0].url : null) ||
                  product.image?.src; // Fallback para estrutura antiga
  
  const imageAlt = product.featured_image?.alt || 
                  (product.images && product.images.length > 0 ? product.images[0].alt : null) || 
                  product.image?.alt ||
                  product.title;

  if (!imageUrl) {
    return (
      <div className={`${className} bg-gray-700 rounded flex items-center justify-center border border-gray-700`}>
        <Package className="w-6 h-6 text-gray-400" />
      </div>
    );
  }

  return (
    <div className={`${className} bg-gray-700 rounded overflow-hidden border border-gray-700`}>
      <img 
        src={imageUrl}
        alt={imageAlt}
        className="w-full h-full object-cover"
        loading="lazy"
        onError={(e) => {
          // Em caso de erro, mostrar ícone genérico
          e.target.parentElement.innerHTML = `
            <div class="w-full h-full bg-gray-700 rounded flex items-center justify-center border border-gray-700">
              <svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
              </svg>
            </div>
          `;
        }}
      />
    </div>
  );
};

export default function ProductTable({ products, selectedProducts, setSelectedProducts, onProductSelection }) {
  const handleSelectAll = (checked) => {
    if (checked) {
      // Selecionar todos os produtos da página atual
      products.forEach(product => {
        if (!selectedProducts.includes(product.id)) {
          onProductSelection(product.id, true);
        }
      });
    } else {
      // Desselecionar todos os produtos da página atual
      products.forEach(product => {
        if (selectedProducts.includes(product.id)) {
          onProductSelection(product.id, false);
        }
      });
    }
  };

  const handleRowSelect = (productId, checked) => {
    // Usar a função de callback para notificar mudanças
    if (onProductSelection) {
      onProductSelection(productId, checked);
    } else {
      // Fallback para compatibilidade
      if (checked) {
        setSelectedProducts([...selectedProducts, productId]);
      } else {
        setSelectedProducts(selectedProducts.filter(id => id !== productId));
      }
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', { 
      style: 'currency', 
      currency: 'BRL' 
    }).format(parseFloat(price) || 0);
  };
  
  const getStatusBadge = (status) => {
    const colors = {
      ATIVO: "bg-green-900 text-green-300 border-green-600",
      active: "bg-green-900 text-green-300 border-green-600",
      RASCUNHO: "bg-yellow-900 text-yellow-300 border-yellow-600",
      draft: "bg-yellow-900 text-yellow-300 border-yellow-600",
      ARQUIVADO: "bg-gray-700 text-gray-300 border-gray-500",
      archived: "bg-gray-700 text-gray-300 border-gray-500",
    };
    
    const labels = {
      ATIVO: "Ativo",
      active: "Ativo",
      RASCUNHO: "Rascunho",
      draft: "Rascunho", 
      ARQUIVADO: "Arquivado",
      archived: "Arquivado"
    };

    return (
      <Badge className={`${colors[status] || 'bg-gray-700 text-gray-300 border-gray-500'} border`}>
        {labels[status] || status}
      </Badge>
    );
  };

  const getTotalStock = (variants) => {
    return variants.reduce((total, variant) => {
      return total + (parseInt(variant.inventory_quantity) || 0);
    }, 0);
  };

  return (
    <Card className="bg-gray-900 border-gray-800">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-800 hover:bg-gray-800">
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedProducts.length === products.length && products.length > 0}
                    onCheckedChange={handleSelectAll}
                    className="border-gray-600"
                  />
                </TableHead>
                <TableHead className="w-20">Imagem</TableHead>
                <TableHead>Produto</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Estoque</TableHead>
                <TableHead>Preço</TableHead>
                <TableHead>Variantes</TableHead>
                <TableHead>Tipo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.length === 0 ? (
                <TableRow className="border-gray-800">
                  <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                    <Package className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p className="text-lg mb-2">Nenhum produto encontrado</p>
                    <p className="text-sm">Tente ajustar os filtros de busca</p>
                  </TableCell>
                </TableRow>
              ) : (
                products.map((product) => (
                  <TableRow
                    key={product.id}
                    className={`border-gray-800 hover:bg-gray-800 cursor-pointer transition-colors ${
                      selectedProducts.includes(product.id) ? 'bg-orange-900/20' : ''
                    }`}
                    onClick={() => handleRowSelect(product.id, !selectedProducts.includes(product.id))}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selectedProducts.includes(product.id)}
                        onCheckedChange={(checked) => handleRowSelect(product.id, checked)}
                        className="border-gray-600"
                      />
                    </TableCell>
                    
                    {/* ✅ CÉLULA DA IMAGEM - MUDANÇA PRINCIPAL */}
                    <TableCell>
                      <ProductImage product={product} className="w-12 h-12" />
                    </TableCell>
                    
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium text-white line-clamp-2">
                          {product.title}
                        </div>
                        <div className="text-sm text-gray-400">
                          {product.vendor || 'Sem fornecedor'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(product.status)}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className={`font-medium ${
                        getTotalStock(product.variants || []) > 0 ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {getTotalStock(product.variants || [])}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-green-400">
                        {formatPrice(product.variants?.[0]?.price || 0)}
                      </div>
                      {product.variants?.[0]?.compare_at_price && (
                        <div className="text-sm text-gray-400 line-through">
                          {formatPrice(product.variants[0].compare_at_price)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="border-gray-600 text-gray-300">
                        {product.variants?.length || 0}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-gray-400">
                        {product.product_type || 'Sem tipo'}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}