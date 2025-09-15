import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ShopifyConnection } from "@/api/entities";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Package, Search, Edit3, Filter, ChevronDown, Users, Target, List, X, Loader2, Tag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ProductTable from "../components/products/ProductTable";

export default function Products() {
  const [allProducts, setAllProducts] = useState([]);
  const [displayedProducts, setDisplayedProducts] = useState([]);
  const [allCollections, setAllCollections] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCollection, setSelectedCollection] = useState("all");
  const [selectedTag, setSelectedTag] = useState("all");
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [productsPerPage] = useState(250);
  const [hasConnection, setHasConnection] = useState(false);
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    
    try {
        const connections = await ShopifyConnection.list();
        const productsAreLoaded = window.allShopifyProducts?.length > 0 || !!localStorage.getItem('shopify_all_products');
        const manualConnectionActive = sessionStorage.getItem('manual_connection_active') === 'true';

        if (connections.length > 0 && productsAreLoaded && manualConnectionActive) {
            console.log('✅ Produtos: Mantendo conexão ativa existente');
            setHasConnection(true);

            if (window.allShopifyProducts?.length > 0) {
                setAllProducts(window.allShopifyProducts);
            } else {
                const cached = localStorage.getItem('shopify_all_products');
                if (cached) {
                    const products = JSON.parse(cached);
                    setAllProducts(products);
                    window.allShopifyProducts = products;
                }
            }
            
            if (window.allShopifyCollections?.length > 0) {
                setAllCollections(window.allShopifyCollections);
            } else {
                const cached = localStorage.getItem('shopify_all_collections');
                if (cached) {
                    const collections = JSON.parse(cached);
                    setAllCollections(collections);
                    window.allShopifyCollections = collections;
                }
            }
        } else {
            console.log('❌ Produtos: Nenhuma conexão ativa encontrada');
            setHasConnection(false);
            setAllProducts([]);
            setAllCollections([]);
            setSelectedProducts([]);
            localStorage.removeItem('shopify_all_products');
            localStorage.removeItem('shopify_all_collections');
            localStorage.removeItem('selectedProductIds');
            if (window.allShopifyProducts) delete window.allShopifyProducts;
            if (window.allShopifyCollections) delete window.allShopifyCollections;
            if (window.selectedShopifyProductIds) delete window.selectedShopifyProductIds;
            console.log('🧹 Cache e seleções limpos - nenhuma conexão ou dados de produto válidos encontrados.');
        }
    } catch (error) {
        console.error("Erro ao carregar dados:", error);
        setHasConnection(false);
    } finally {
        setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (allProducts.length > 0) {
        const tagsSet = new Set();
        allProducts.forEach(product => {
            if (product.tags && typeof product.tags === 'string') {
                product.tags.split(',').forEach(tag => {
                    const trimmedTag = tag.trim();
                    if (trimmedTag) {
                        tagsSet.add(trimmedTag);
                    }
                });
            }
        });
        setAllTags(Array.from(tagsSet).sort((a, b) => a.localeCompare(b)));
    }
  }, [allProducts]);

  const handleProductSelection = (productId, isSelected) => {
    if (!hasConnection) {
      console.warn('⚠️ Tentativa de seleção sem conexão ativa');
      return;
    }
    let selectedIds = JSON.parse(localStorage.getItem('selectedProductIds') || '[]');
    if (isSelected) {
      if (!selectedIds.includes(productId)) {
        selectedIds.push(productId);
      }
    } else {
      selectedIds = selectedIds.filter(id => id !== productId);
    }
    localStorage.setItem('selectedProductIds', JSON.stringify(selectedIds));
    window.selectedShopifyProductIds = selectedIds;
    window.dispatchEvent(new CustomEvent('productsSelectionChanged', { detail: { selectedIds } }));
    setSelectedProducts(selectedIds);
  };

  const handleDeselectAll = () => {
    setSelectedProducts([]);
    localStorage.removeItem('selectedProductIds');
    if (window.selectedShopifyProductIds) {
      delete window.selectedShopifyProductIds;
    }
    window.dispatchEvent(new CustomEvent('productsSelectionChanged', { detail: { selectedIds: [] } }));
    console.log('✅ Todas as seleções foram removidas');
  };

  useEffect(() => {
    if (hasConnection) {
      const savedSelections = JSON.parse(localStorage.getItem('selectedProductIds') || '[]');
      if (savedSelections.length > 0) {
        setSelectedProducts(savedSelections);
        window.selectedShopifyProductIds = savedSelections;
        console.log(`✅ Carregadas ${savedSelections.length} seleções de produtos`);
      }
    } else {
      setSelectedProducts([]);
      if (window.selectedShopifyProductIds) delete window.selectedShopifyProductIds;
    }
  }, [hasConnection]);

  const filteredProducts = useMemo(() => allProducts.filter(product => {
    const matchesSearch = !searchTerm || 
      product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.vendor && product.vendor.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (product.product_type && product.product_type.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCollection = selectedCollection === "all" || 
      (product.collection_ids && product.collection_ids.length > 0 && 
       product.collection_ids.includes(parseInt(selectedCollection)));

    const matchesTag = selectedTag === "all" ||
      (product.tags && typeof product.tags === 'string' && product.tags.split(',').map(t => t.trim()).includes(selectedTag));

    return matchesSearch && matchesCollection && matchesTag;
  }), [allProducts, searchTerm, selectedCollection, selectedTag]);

  const paginatedProducts = filteredProducts.slice(0, currentPage * productsPerPage);

  const loadMoreProducts = () => {
    setCurrentPage(prev => prev + 1);
  };

  const handleBulkEditAll = () => {
    if (allProducts.length === 0) {
      alert('Nenhum produto carregado. Conecte sua loja primeiro.');
      return;
    }
    navigate('/BulkEdit', { state: { selectedProductIds: allProducts.map(p => p.id), products: allProducts } });
  };

  const handleBulkEditSelected = () => {
    if (selectedProducts.length === 0) {
      alert('Selecione pelo menos um produto');
      return;
    }
    navigate('/BulkEdit', { state: { selectedProductIds: selectedProducts, products: allProducts.filter(p => selectedProducts.includes(p.id)) } });
  };

  const handleBulkEditCollection = () => {
    if (selectedCollection === 'all') {
      alert('Selecione uma coleção específica');
      return;
    }
    const collectionProducts = allProducts.filter(p => p.collection_ids && p.collection_ids.includes(parseInt(selectedCollection)));
    if (collectionProducts.length === 0) {
      alert('Esta coleção não possui produtos');
      return;
    }
    navigate('/BulkEdit', { state: { selectedProductIds: collectionProducts.map(p => p.id), products: collectionProducts } });
  };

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
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">Produtos da Loja</h1>
            <p className="text-gray-400 text-lg">Conecte sua loja Shopify para visualizar os produtos</p>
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
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">Produtos da Loja</h1>
            <p className="text-gray-400 text-lg">{allProducts.length.toLocaleString()} produtos • {allCollections.length} coleções</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gray-900 border-gray-800"><CardContent className="p-6 text-center"><div className="text-3xl font-bold text-white">{allProducts.length.toLocaleString()}</div><div className="text-gray-400">Total de Produtos</div></CardContent></Card>
          <Card className="bg-gray-900 border-gray-800"><CardContent className="p-6 text-center"><div className="text-3xl font-bold text-blue-400">{paginatedProducts.length}</div><div className="text-gray-400">Exibindo</div></CardContent></Card>
          <Card className="bg-gray-900 border-gray-800"><CardContent className="p-6 text-center"><div className="text-3xl font-bold text-orange-400">{selectedProducts.length}</div><div className="text-gray-400">Selecionados</div></CardContent></Card>
          <Card className="bg-gray-900 border-gray-800"><CardContent className="p-6 text-center"><div className="text-3xl font-bold text-green-400">{allCollections.length}</div><div className="text-gray-400">Coleções</div></CardContent></Card>
        </div>

        <div>
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-grow">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input placeholder="Buscar produtos..." value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }} className="pl-10 bg-gray-800 border-gray-700 text-white w-full" />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <Select value={selectedCollection} onValueChange={(value) => { setSelectedCollection(value); setCurrentPage(1); }}>
                <SelectTrigger className="w-48 bg-gray-800 border-gray-700 text-white">
                  <SelectValue placeholder="Filtrar por coleção" />
                </SelectTrigger>
                <SelectContent 
                  side="bottom" 
                  sideOffset={4}
                  align="start"
                  avoidCollisions={false}
                  className="bg-gray-800 border-gray-700 max-h-72"
                >
                  <SelectItem value="all" className="text-white">Todas as Coleções</SelectItem>
                  {allCollections.sort((a, b) => a.title.localeCompare(b.title)).map(collection => (
                    <SelectItem key={collection.id} value={collection.id.toString()} className="text-white">{collection.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-gray-400" />
              <Select value={selectedTag} onValueChange={(value) => { setSelectedTag(value); setCurrentPage(1); }}>
                <SelectTrigger className="w-48 bg-gray-800 border-gray-700 text-white">
                  <SelectValue placeholder="Filtrar por tag" />
                </SelectTrigger>
                <SelectContent 
                  side="bottom" 
                  sideOffset={4}
                  align="start"
                  avoidCollisions={false}
                  className="bg-gray-800 border-gray-700 max-h-72"
                >
                  <SelectItem value="all" className="text-white">Todas as Tags</SelectItem>
                  {allTags.map(tag => (
                    <SelectItem key={tag} value={tag} className="text-white">{tag}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-between items-center mt-3">
            <Badge className="bg-orange-900 text-orange-300">{filteredProducts.length} produtos encontrados</Badge>
            {selectedProducts.length > 0 && (
              <Button onClick={handleDeselectAll} variant="ghost" size="sm" className="text-gray-400 hover:text-red-400 hover:bg-red-950/20 text-xs px-3 py-1.5 h-auto border border-gray-600 hover:border-red-500/30 transition-all duration-200">
                <X className="w-3 h-3 mr-1.5" />
                Desselecionar Produtos
              </Button>
            )}
          </div>
        </div>
        
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-2"><Edit3 className="w-5 h-5 text-orange-400" />Edição em Massa</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button onClick={handleBulkEditAll} disabled={allProducts.length === 0} className="bg-red-600 hover:bg-red-700 h-auto p-4 flex-col gap-2 disabled:opacity-50"><Users className="w-6 h-6" /><div className="text-center"><div className="font-semibold">Editar TODOS</div><div className="text-xs opacity-80">{allProducts.length} produtos</div></div></Button>
              <Button onClick={handleBulkEditSelected} disabled={selectedProducts.length === 0} className="bg-orange-600 hover:bg-orange-700 h-auto p-4 flex-col gap-2 disabled:opacity-50"><Target className="w-6 h-6" /><div className="text-center"><div className="font-semibold">Editar SELECIONADOS</div><div className="text-xs opacity-80">{selectedProducts.length} produtos</div></div></Button>
              <Button onClick={handleBulkEditCollection} disabled={selectedCollection === 'all' || filteredProducts.length === 0} className="bg-blue-600 hover:bg-blue-700 h-auto p-4 flex-col gap-2 disabled:opacity-50"><List className="w-6 h-6" /><div className="text-center"><div className="font-semibold">Editar COLEÇÃO</div><div className="text-xs opacity-80">{selectedCollection !== 'all' ? `${filteredProducts.length} produtos` : 'Selecione uma coleção'}</div></div></Button>
            </div>
          </CardContent>
        </Card>

        <ProductTable products={paginatedProducts} selectedProducts={selectedProducts} setSelectedProducts={setSelectedProducts} onProductSelection={handleProductSelection} />

        {paginatedProducts.length < filteredProducts.length && (
          <div className="text-center">
            <Button onClick={loadMoreProducts} className="bg-gray-700 hover:bg-gray-600 px-8 py-3"><ChevronDown className="w-4 h-4 mr-2" />Carregar Mais ({filteredProducts.length - paginatedProducts.length} restantes)</Button>
          </div>
        )}

        <div className="text-center text-gray-400 text-sm">
          Exibindo {paginatedProducts.length} de {filteredProducts.length} produtos
          {filteredProducts.length !== allProducts.length && ` (${allProducts.length} total)`}
        </div>
      </div>
    </div>
  );
}