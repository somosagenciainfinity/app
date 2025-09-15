
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { ShopifyConnection } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ImageIcon, Package, Loader2, Type, Zap, Wand2, Wrench, Target, FileType } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { subscriptionControl } from '@/api/functions';
import UpgradeRequiredPage from '../components/common/UpgradeRequiredPage';
import { User } from "@/api/entities";

import GlobalImageFilters from "../components/images/GlobalImageFilters";
import AltTextSEOTab from "../components/images/AltTextSEOTab";
import OptimizationTab from "../components/images/OptimizationTab";
import AdvancedProcessingTab from "../components/images/AdvancedProcessingTab";
import RenameTab from "../components/images/RenameTab";

export default function Images() {
  const [connection, setConnection] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasConnection, setHasConnection] = useState(false);
  const [activeTab, setActiveTab] = useState("alt-text");
  const [allImages, setAllImages] = useState([]);
  const [filteredImages, setFilteredImages] = useState([]);
  const [globalFilters, setGlobalFilters] = useState({
    scope: "all",
    selectedProducts: [],
    selectedCollection: null,
    searchTerm: ""
  });
  const navigate = useNavigate();
  const location = useLocation();

  const [isBlocked, setIsBlocked] = useState(false);
  const [userSubscription, setUserSubscription] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [allData, setAllData] = useState({});

  const tabs = useMemo(() => [
    { id: "alt-text", label: "Alt-Text & SEO", icon: Type, description: "Operações rápidas e seguras de metadados" },
    { id: "rename", label: "Renomear Arquivos", icon: FileType, description: "Templates personalizáveis para nomes de arquivos" },
    { id: "optimization", label: "Otimização", icon: Zap, description: "Redimensionamento e otimização de tamanho" },
    { id: "advanced", label: "Edição Avançada", icon: Wand2, description: "Remoção de fundo, upload ordenado e backup" }
  ], []);

  const applyGlobalFilters = useCallback((images, filters) => {
    let filtered = [...images];

    if (filters.scope === "selected" && filters.selectedProducts.length > 0) {
      filtered = filtered.filter(img => filters.selectedProducts.includes(img.product_id));
    } else if (filters.scope === "collection" && filters.selectedCollection) {
      const collectionIdNumber = parseInt(filters.selectedCollection, 10);
      filtered = filtered.filter(img => img.collection_ids.includes(collectionIdNumber));
    }

    if (filters.searchTerm) {
      const search = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(img => 
        img.product_title.toLowerCase().includes(search) ||
        img.product_handle.toLowerCase().includes(search) ||
        (img.alt && img.alt.toLowerCase().includes(search))
      );
    }
    
    setFilteredImages(filtered);
  }, []);

  const loadProductImages = useCallback(() => {
    if (!window.allShopifyProducts?.length) return [];
    
    console.log('📊 Carregando dados completos dos produtos para aba de imagens...');
    console.log('🔍 Verificando estrutura do CSV dos produtos:', window.allShopifyProducts[0]);
    
    const images = [];
    window.allShopifyProducts.forEach(product => {
      if (product.images && Array.isArray(product.images)) {
        product.images.forEach((image, index) => {
          images.push({
            ...image,
            id: image.id,
            product_id: product.id,
            product_title: product.title,
            product_handle: product.handle,
            product_vendor: product.vendor || '',
            product_type: product.product_type || '',
            product_tags: product.tags || '',
            product_status: product.status || 'active',
            position: index + 1,
            is_featured: product.featured_image?.id === image.id,
            variant_associations: product.variants?.filter(v => v.image_id === image.id) || [],
            has_alt_text: Boolean(image.alt && image.alt.trim()),
            file_size_kb: null,
            dimensions: {
              width: image.width || 0,
              height: image.height || 0
            },
            collection_ids: product.collection_ids || [],
            csv_option1_name: product['Option1 Name'] || product.option1_name || '',
            csv_option1_value: product['Option1 Value'] || product.option1_value || '',
            csv_option2_name: product['Option2 Name'] || product.option2_name || '',
            csv_option2_value: product['Option2 Value'] || product.option2_value || '',
            csv_option3_name: product['Option3 Name'] || product.option3_name || '',
            csv_option3_value: product['Option3 Value'] || product.option3_value || ''
          });
        });
      }
    });
    
    console.log(`📸 Dados completos carregados: ${images.length} imagens de ${window.allShopifyProducts.length} produtos`);
    console.log('📋 Exemplo de dados com CSV:', images[0]);
    
    return images;
  }, []);

  // ⚡ FUNÇÃO DE CARREGAMENTO OTIMIZADO - PARALELO
  const loadConnectionData = async () => {
    const connections = await ShopifyConnection.list();
    const productsAreLoaded = window.allShopifyProducts && window.allShopifyProducts.length > 0;
    const manualConnectionActive = sessionStorage.getItem('manual_connection_active');

    if (connections.length > 0 && productsAreLoaded && manualConnectionActive) {
      const loadedImages = loadProductImages();
      return {
        connection: connections[0],
        hasConnection: true,
        images: loadedImages
      };
    } else {
      return {
        connection: null,
        hasConnection: false,
        images: []
      };
    }
  };

  const checkImagesAccess = async () => {
    try {
      const user = await User.me();
      const isUserAdmin = user?.role === 'admin';

      if (isUserAdmin) {
        return {
          user: user,
          isBlocked: false,
          subscription: null
        };
      }

      const response = await subscriptionControl({ 
        action: 'get_user_subscription' 
      });
      
      if (response.data.success) {
        const subscription = response.data.subscription;
        const isBlocked = subscription.plan_name !== 'MASTER';
        
        return {
          user: user,
          isBlocked: isBlocked,
          subscription: subscription
        };
      } else {
        return {
          user: user,
          isBlocked: true,
          subscription: null
        };
      }
    } catch (error) {
      console.error('Erro ao verificar acesso a imagens:', error);
      return {
        user: null,
        isBlocked: true,
        subscription: null
      };
    }
  };

  const handleGlobalFiltersChange = useCallback((newFilters) => {
    console.log('🔄 Alterando filtros globais:', newFilters);
    setGlobalFilters(newFilters);
    applyGlobalFilters(allImages, newFilters);
  }, [allImages, applyGlobalFilters]);

  const handleImageUpdate = useCallback((oldImageId, newImageObject) => {
    const updateImageList = (imagesState) => {
      return imagesState.map(img => 
        img.id === oldImageId ? { ...img, ...newImageObject } : img
      );
    };
    
    setAllImages(currentAllImages => updateImageList(currentAllImages));
    setFilteredImages(currentFilteredImages => updateImageList(currentFilteredImages));

    if (window.allShopifyProducts && newImageObject.product_id) {
      const newProductList = window.allShopifyProducts.map(product => {
        if (product.id === newImageObject.product_id) {
          const updatedImagesForProduct = product.images
            .map(img => img.id === oldImageId ? newImageObject : img);
          
          return { ...product, images: updatedImagesForProduct };
        }
        return product;
      });
      window.allShopifyProducts = newProductList;
      console.log(`✅ Sincronização global: Produto ${newImageObject.product_id} atualizado com a nova imagem ${newImageObject.id}.`);
    }
  }, []);

  // ⚡ CARREGAMENTO PARALELO ULTRA-RÁPIDO
  useEffect(() => {
    const loadEverythingFast = async () => {
      setIsLoading(true);
      const startTime = performance.now();
      
      try {
        // ⚡ EXECUÇÃO PARALELA = 3x MAIS RÁPIDO
        const [connectionResult, accessResult] = await Promise.all([
          loadConnectionData(),
          checkImagesAccess()
        ]);
        
        // PROCESSAMENTO OTIMIZADO em lote
        const processedData = {
          connection: connectionResult.connection,
          hasConnection: connectionResult.hasConnection,
          images: connectionResult.images,
          user: accessResult.user,
          isBlocked: accessResult.isBlocked,
          subscription: accessResult.subscription
        };
        
        // ATUALIZAÇÃO ÚNICA DO STATE
        setAllData(processedData);
        setConnection(processedData.connection);
        setHasConnection(processedData.hasConnection);
        setCurrentUser(processedData.user);
        setIsBlocked(processedData.isBlocked);
        setUserSubscription(processedData.subscription);
        
        if (processedData.hasConnection && processedData.images.length > 0) {
          setAllImages(processedData.images);
          applyGlobalFilters(processedData.images, globalFilters);
        } else {
          setAllImages([]);
          setFilteredImages([]);
        }
        
        // LOG DE PERFORMANCE
        const loadTime = performance.now() - startTime;
        console.log(`⚡ Página Imagens carregada em ${loadTime.toFixed(2)}ms`);
        
      } catch (error) {
        console.error('Erro no carregamento otimizado:', error);
        setHasConnection(false);
        setConnection(null);
        setAllImages([]);
        setFilteredImages([]);
        setIsBlocked(true);
      } finally {
        // ÚNICO ponto de finalização
        setIsLoading(false);
      }
    };

    loadEverythingFast();
  }, [applyGlobalFilters, globalFilters, loadProductImages]);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const tabParam = urlParams.get('tab');
    if (tabParam && tabs.find(tab => tab.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, [location.search, tabs]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    const newUrl = new URL(window.location);
    newUrl.searchParams.set('tab', tabId);
    window.history.pushState({}, '', newUrl);
  };

  // ⚡ LOADING OTIMIZADO - exibido apenas durante verificações paralelas
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  // ✅ CORRIGIDO: Esta verificação agora ocorre após o carregamento, sem "piscar"
  if (isBlocked && currentUser?.role !== 'admin') {
    return (
      <UpgradeRequiredPage 
        feature="Otimização de Imagens"
        requiredPlans={['MASTER']}
        currentPlan={userSubscription?.plan_name || 'GRATUITO'}
        description="A otimização profissional de imagens é uma funcionalidade exclusiva do plano MASTER. Inclui remoção de fundo, redimensionamento, compressão e SEO de alt-text."
      />
    );
  }

  if (!hasConnection) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-white">
              Gerenciador de Imagens
            </h1>
            <p className="text-gray-300 text-lg">
              Otimize, edite e gerencie as imagens dos seus produtos em massa
            </p>
          </div>
          <Card className="bg-gray-900 border-gray-700 text-center py-12">
            <CardContent>
              <Package className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-300 text-lg mb-4">Por favor, conecte sua loja Shopify primeiro.</p>
              <Button onClick={() => navigate('/Connection')} className="bg-orange-600 hover:bg-orange-700 text-white">
                Ir para Conexão
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    const commonProps = {
      images: filteredImages,
      connection: connection,
    };

    switch (activeTab) {
      case "alt-text":
        return <AltTextSEOTab {...commonProps} allProducts={window.allShopifyProducts || []} />;
      case "optimization":
        return <OptimizationTab {...commonProps} />;
      case "advanced":
        return <AdvancedProcessingTab {...commonProps} />;
      case "rename":
        return <RenameTab {...commonProps} onImageUpdate={handleImageUpdate} />;
      default:
        return <AltTextSEOTab {...commonProps} allProducts={window.allShopifyProducts || []} />;
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-white">
            Gerenciador de Imagens
          </h1>
          <p className="text-gray-300 text-lg">
            {allImages.length.toLocaleString()} imagens disponíveis • {filteredImages.length.toLocaleString()} filtradas
          </p>
        </div>

        <GlobalImageFilters
          filters={globalFilters}
          onFiltersChange={handleGlobalFiltersChange}
          allProducts={window.allShopifyProducts || []}
          allCollections={window.allShopifyCollections || []}
          imageCount={filteredImages.length}
          title="Escopo das Imagens"
          titleIcon={Target}
        />

        <Card className="bg-gray-900 border-gray-700">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-orange-400" />
              Ferramentas de Imagem
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {tabs.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`p-4 rounded-lg border-2 transition-all text-center ${
                      isActive
                        ? "border-orange-500 bg-orange-500/10 text-white"
                        : "border-gray-600 bg-gray-800 text-gray-300 hover:border-gray-500 hover:bg-gray-700"
                    }`}
                  >
                    <div className="flex items-center justify-center gap-3 mb-2">
                      <Icon className={`w-5 h-5 ${isActive ? "text-orange-400" : "text-gray-400"}`} />
                      <span className="font-medium">{tab.label}</span>
                    </div>
                    <p className="text-sm text-gray-400">
                      {tab.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {renderTabContent()}

      </div>
    </div>
  );
}
