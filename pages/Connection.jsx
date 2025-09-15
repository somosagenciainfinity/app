import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShopifyConnection } from "@/api/entities";
import { Store, CheckCircle, Loader2, Trash2, AlertCircle, HelpCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

// 🔗 IMPORTAR O CONTEXTO (sem alterar nada da lógica)
import { useConnection } from "@/components/ConnectionContext";

const makeGraphQLRequest = async (cleanStore, accessToken, query, variables = {}, retryCount = 0) => {
  const maxRetries = 3;
  const graphqlUrl = `https://${cleanStore}.myshopify.com/admin/api/2024-10/graphql.json`;
  const proxyUrl = `https://lucky-mouse-e115.somosagenciainfinity.workers.dev?url=${encodeURIComponent(graphqlUrl)}`;
  
  try {
    const response = await fetch(proxyUrl, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(45000)
    });

    if (!response.ok) {
      throw new Error(`GraphQL request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    if (result.errors) {
      throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
    }

    return result;
  } catch (error) {
    if (retryCount < maxRetries && (error.name === 'AbortError' || error.message.includes('Failed to fetch'))) {
      console.warn(`Tentativa ${retryCount + 1}/${maxRetries + 1} falhou, tentando novamente em ${(retryCount + 1) * 2}s...`);
      await new Promise(resolve => setTimeout(resolve, (retryCount + 1) * 2000));
      return makeGraphQLRequest(cleanStore, accessToken, query, variables, retryCount + 1);
    }
    throw error;
  }
};

export default function Connection() {
  // 🔗 USAR O CONTEXTO (mas manter TODA a lógica original)
  const contextConnection = useConnection();
  
  // 🔒 MANTER TODOS OS ESTADOS ORIGINAIS (sem alterar nada)
  const [formData, setFormData] = useState({
    store_name: "",
    access_token: ""
  });
  const [isConnecting, setIsConnecting] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [connection, setConnection] = useState(null);
  const [productCount, setProductCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [validationErrors, setValidationErrors] = useState({});
  const navigate = useNavigate();

  const validateForm = useCallback(() => {
    const errors = {};
    setValidationErrors({});
    setConnectionError("");

    if (!formData.store_name.trim()) {
      errors.store_name = "Nome da loja é obrigatório";
    } else {
      const cleanStore = formData.store_name.replace('.myshopify.com', '').trim();
      if (cleanStore.length < 3) {
        errors.store_name = "Nome da loja deve ter pelo menos 3 caracteres";
      } else if (!/^[a-z0-9\-]+$/i.test(cleanStore)) {
        errors.store_name = "Nome da loja deve conter apenas letras, números e hífens";
      }
    }

    if (!formData.access_token.trim()) {
      errors.access_token = "Access Token é obrigatório";
    } else if (!formData.access_token.startsWith('shpat_')) {
      errors.access_token = "Access Token deve começar com 'shpat_'";
    } else if (formData.access_token.length < 32) {
      errors.access_token = "Access Token parece estar incompleto";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const clearCache = useCallback(() => {
    localStorage.removeItem('shopify_all_products');
    localStorage.removeItem('shopify_all_collections');
    localStorage.removeItem('shopify_collection_map');
    localStorage.removeItem('selectedProductIds');
    if (window.allShopifyProducts) delete window.allShopifyProducts;
    if (window.allShopifyCollections) delete window.allShopifyCollections;
    if (window.productCollectionMap) delete window.productCollectionMap;
  }, []);

  const loadAllCollectionsComplete = useCallback(async (conn, cleanStore) => {
    const allCollections = [];
    let hasNextPage = true;
    let cursor = null;
    let batchCount = 0;

    while (hasNextPage) {
      try {
        batchCount++;
        
        const query = `
          query($cursor: String) {
            collections(first: 250, after: $cursor) {
              edges {
                node {
                  id
                  title
                  handle
                  description
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }
        `;

        const result = await makeGraphQLRequest(cleanStore, conn.access_token, query, { cursor });
        const collectionsData = result.data.collections;

        const processedCollections = collectionsData.edges.map(edge => ({
          id: parseInt(edge.node.id.split('/').pop()),
          title: edge.node.title,
          handle: edge.node.handle,
          description: edge.node.description || '',
          products_count: 0
        }));

        allCollections.push(...processedCollections);
        hasNextPage = collectionsData.pageInfo.hasNextPage;
        cursor = collectionsData.pageInfo.endCursor;

        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(`Erro no lote ${batchCount} de coleções:`, error);
        break;
      }
    }

    console.log(`✅ Todas as coleções carregadas: ${allCollections.length}`);
    return allCollections;
  }, []);

  const loadProductsWithCollectionsDirectly = useCallback(async (conn, cleanStore) => {
    const allProducts = [];
    let hasNextPage = true;
    let cursor = null;
    let batchCount = 0;
    let consecutiveErrors = 0;
    const maxConsecutiveErrors = 3;

    while (hasNextPage && consecutiveErrors < maxConsecutiveErrors) {
      try {
        batchCount++;
        setLoadingMessage(`🚀 ${allProducts.length} produtos carregados...`);

        const query = `
          query($cursor: String) {
            products(first: 200, after: $cursor) {
              edges {
                node {
                  id
                  title
                  handle
                  status
                  createdAt
                  updatedAt
                  productType
                  vendor
                  tags
                  bodyHtml
                  publishedAt
                  seo {
                    title
                    description
                  }
                  featuredImage {
                    url
                    altText
                    width
                    height
                  }
                  images(first: 10) {
                    edges {
                      node {
                        id
                        url
                        altText
                        width
                        height
                      }
                    }
                  }
                  collections(first: 50) {
                    edges {
                      node {
                        id
                        title
                        handle
                        description
                      }
                    }
                  }
                  options {
                    id
                    name
                    position
                    values
                  }
                  variants(first: 100) {
                    edges {
                      node {
                        id
                        title
                        price
                        compareAtPrice
                        inventoryQuantity
                        inventoryItem {
                          tracked
                        }
                        sku
                        barcode
                        taxable
                        selectedOptions {
                          name
                          value
                        }
                        image {
                          id
                          url
                          altText
                        }
                      }
                    }
                  }
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }
        `;

        const result = await makeGraphQLRequest(cleanStore, conn.access_token, query, { cursor });
        const productsData = result.data.products;

        const processedProducts = productsData.edges.map(edge => {
          const product = edge.node;

          const productCollections = product.collections.edges.map(collectionEdge => {
            const collection = collectionEdge.node;
            return parseInt(collection.id.split('/').pop());
          });

          const featuredImage = product.featuredImage ? {
            id: product.featuredImage.id ? parseInt(product.featuredImage.id.split('/').pop()) : null,
            url: product.featuredImage.url,
            alt: product.featuredImage.altText || product.title,
            width: product.featuredImage.width || 0,
            height: product.featuredImage.height || 0
          } : null;

          const images = product.images.edges.map(imageEdge => ({
            id: parseInt(imageEdge.node.id.split('/').pop()),
            url: imageEdge.node.url,
            alt: imageEdge.node.altText || product.title,
            width: imageEdge.node.width || 0,
            height: imageEdge.node.height || 0
          }));

          const options = product.options.map((option, index) => ({
            id: parseInt(option.id.split('/').pop()),
            name: option.name,
            position: option.position || (index + 1),
            values: option.values || []
          }));

          const variants = product.variants.edges.map(variantEdge => {
            const variant = variantEdge.node;
            
            let option1 = null, option2 = null, option3 = null;
            
            if (variant.selectedOptions && variant.selectedOptions.length > 0) {
              variant.selectedOptions.forEach((selectedOption, index) => {
                if (index === 0) option1 = selectedOption.value;
                else if (index === 1) option2 = selectedOption.value;
                else if (index === 2) option3 = selectedOption.value;
              });
            }

            return {
              id: parseInt(variant.id.split('/').pop()),
              title: variant.title,
              price: variant.price,
              compare_at_price: variant.compareAtPrice,
              inventory_quantity: variant.inventoryQuantity || 0,
              inventory_management: variant.inventoryItem?.tracked ? "shopify" : null,
              inventory_policy: "deny",
              sku: variant.sku || '',
              barcode: variant.barcode || '',
              weight: 0,
              weight_unit: 'kg',
              requires_shipping: true,
              taxable: variant.taxable !== false,
              option1: option1,
              option2: option2,
              option3: option3,
              grams: 0,
              image_id: variant.image?.id ? parseInt(variant.image.id.split('/').pop()) : null,
              cost: null,
              fulfillment_service: "manual"
            };
          });

          const translateStatus = (status) => {
            switch (status.toUpperCase()) {
              case 'ACTIVE': return 'ATIVO';
              case 'DRAFT': return 'RASCUNHO';
              case 'ARCHIVED': return 'ARQUIVADO';
              default: return status;
            }
          };

          return {
            id: parseInt(product.id.split('/').pop()),
            title: product.title,
            handle: product.handle,
            status: translateStatus(product.status),
            status_original: product.status,
            created_at: product.createdAt,
            updated_at: product.updatedAt,
            published_at: product.publishedAt,
            product_type: product.productType || '',
            vendor: product.vendor || '',
            tags: product.tags ? product.tags.join(', ') : '', // <-- LINHA CORRIGIDA
            body_html: product.bodyHtml || '',
            seo_title: product.seo?.title || '',
            seo_description: product.seo?.description || '',
            collection_ids: productCollections,
            featured_image: featuredImage,
            images: images,
            options: options,
            variants: variants
          };
        });

        allProducts.push(...processedProducts);
        hasNextPage = productsData.pageInfo.hasNextPage;
        cursor = productsData.pageInfo.endCursor;

        consecutiveErrors = 0;

        const delay = Math.min(200 + (batchCount * 50), 1000);
        await new Promise(resolve => setTimeout(resolve, delay));
      } catch (error) {
        consecutiveErrors++;
        console.error(`Erro no lote ${batchCount} (tentativa ${consecutiveErrors}):`, error.message);
        
        if (consecutiveErrors < maxConsecutiveErrors) {
          const errorDelay = consecutiveErrors * 3000;
          setLoadingMessage(`⚠️ Erro no lote ${batchCount}, tentando novamente em ${errorDelay/1000}s...`);
          await new Promise(resolve => setTimeout(resolve, errorDelay));
        } else {
          console.error('Muitos erros consecutivos, parando carregamento de produtos');
          break;
        }
      }
    }
    
    return allProducts;
  }, []);

  const loadAllDataRevolutionary = useCallback(async (conn) => {
    const cleanStore = conn.store_name.replace('.myshopify.com', '');
    
    try {
      setIsLoadingProducts(true);
      
      const allCollections = await loadAllCollectionsComplete(conn, cleanStore);
      const products = await loadProductsWithCollectionsDirectly(conn, cleanStore);

      const collectionProductCounts = {};
      products.forEach(product => {
        product.collection_ids.forEach(collectionId => {
          collectionProductCounts[collectionId] = (collectionProductCounts[collectionId] || 0) + 1;
        });
      });

      const finalCollections = allCollections.map(collection => ({
        ...collection,
        products_count: collectionProductCounts[collection.id] || 0
      }));

      const productCollectionMap = {};
      products.forEach(product => {
        if (product.collection_ids.length > 0) {
          productCollectionMap[product.id] = product.collection_ids;
        }
      });

      window.allShopifyProducts = products;
      window.allShopifyCollections = finalCollections;
      window.productCollectionMap = productCollectionMap;

      try {
        localStorage.setItem('shopify_all_products', JSON.stringify(products));
        localStorage.setItem('shopify_all_collections', JSON.stringify(finalCollections));
        localStorage.setItem('shopify_collection_map', JSON.stringify(productCollectionMap));
      } catch (e) {
        console.warn('Cache cheio, usando apenas memória:', e.message);
      }

      setProductCount(products.length);
      setLoadingMessage("");
      setIsLoadingProducts(false);
      
    } catch (error) {
      console.error('Erro no carregamento revolucionário:', error);
      setLoadingMessage(`Erro: ${error.message}`);
      setIsLoadingProducts(false);
    }
  }, [loadAllCollectionsComplete, loadProductsWithCollectionsDirectly]);

  const handleConnect = useCallback(async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsConnecting(true);
    setConnectionError("");
    
    const cleanStore = formData.store_name.replace('.myshopify.com', '').trim();
    const accessToken = formData.access_token.trim();
    
    const shopifyUrl = `https://${cleanStore}.myshopify.com/admin/api/2024-10/shop.json`;
    const proxyUrl = `https://lucky-mouse-e115.somosagenciainfinity.workers.dev?url=${encodeURIComponent(shopifyUrl)}`;
    
    try {
      const response = await fetch(proxyUrl, {
        method: 'GET',
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'Infinity-Bulk-Manager/1.0'
        },
        signal: AbortSignal.timeout(20000)
      });

      const responseText = await response.text();

      if (!response.ok) {
        let errorDetails = "";
        try {
          const errorData = JSON.parse(responseText);
          if (errorData.errors) {
            errorDetails = typeof errorData.errors === 'string' 
              ? errorData.errors 
              : JSON.stringify(errorData.errors);
          } else {
            errorDetails = errorData.message || errorData.error || responseText;
          }
        } catch {
          errorDetails = responseText || "Resposta vazia da API";
        }

        let userMessage = "";
        switch (response.status) {
          case 401:
            userMessage = "❌ Token de acesso inválido ou expirado. Verifique:\n" +
                         "• Se o token está correto e completo\n" +
                         "• Se o app privado tem as permissões necessárias\n" +
                         "• Se o token não foi revogado ou expirou\n" +
                         "• Logs do Worker para mais detalhes";
            break;
          case 403:
            userMessage = "❌ Acesso negado. O token não tem permissões suficientes.";
            break;
          case 404:
            userMessage = "❌ Loja não encontrada. Verifique o nome da loja.";
            break;
          case 429:
            userMessage = "❌ Muitas tentativas. Aguarde alguns minutos e tente novamente.";
            break;
          default:
            userMessage = `❌ Erro ${response.status}: ${errorDetails}`;
        }

        setConnectionError(userMessage);
        throw new Error(`${response.status}: ${errorDetails}`);
      }

      const result = JSON.parse(responseText);

      if (!result.shop) {
        throw new Error("Resposta da API não contém informações da loja");
      }

      // ✅ LIMPAR CONEXÕES ANTIGAS ANTES DE CRIAR NOVA
      const existingConnections = await ShopifyConnection.list();
      for (const conn of existingConnections) {
        await ShopifyConnection.delete(conn.id);
      }
      
      clearCache();

      const newConnection = await ShopifyConnection.create({
        store_name: result.shop.domain,
        access_token: accessToken,
        store_info: result.shop,
        status: 'connected',
        last_sync: new Date().toISOString()
      });

      setConnection(newConnection);
      setFormData({ store_name: "", access_token: "" });
      setConnectionError("");
      
      // ✅ MARCAR QUE FOI UMA CONEXÃO MANUAL (para manter durante navegação)
      sessionStorage.setItem('manual_connection_active', 'true');
      
      loadAllDataRevolutionary(newConnection);

    } catch (error) {
      console.error("💥 Erro completo na conexão:", error);
      if (!connectionError) {
        if (error.name === 'AbortError') {
          setConnectionError("❌ Timeout na conexão. Verifique sua internet e tente novamente.");
        } else if (error.message.includes('Failed to fetch')) {
          setConnectionError("❌ Erro de rede. Verifique sua conexão com a internet ou configurações do proxy.");
        } else {
          setConnectionError(error.message);
        }
      }
    } finally {
      setIsConnecting(false);
    }
  }, [validateForm, formData, connectionError, clearCache, loadAllDataRevolutionary]);

  const handleDisconnect = useCallback(async () => {
    if (connection) {
      await ShopifyConnection.delete(connection.id);
      setConnection(null);
      setProductCount(0);
      setIsLoadingProducts(false);
      setLoadingMessage("");
      setConnectionError("");
      setValidationErrors({});
      clearCache();
      
      // ✅ REMOVER MARCA DE CONEXÃO MANUAL
      sessionStorage.removeItem('manual_connection_active');
    }
  }, [connection, clearCache]);

  // ✅ USEEFFECT CORRIGIDO - NÃO RECONECTAR AUTOMATICAMENTE NA PÁGINA DE CONEXÃO
  useEffect(() => {
    const checkExistingConnection = async () => {
      setIsLoading(true);
      
      try {
        // ✅ NA PÁGINA DE CONEXÃO, SEMPRE COMEÇAR LIMPO
        console.log('🔄 Página de conexão carregada - verificando estado atual sem reconectar automaticamente');
        
        const connections = await ShopifyConnection.list();
        const productsAreLoaded = window.allShopifyProducts && window.allShopifyProducts.length > 0;
        const manualConnectionActive = sessionStorage.getItem('manual_connection_active');
        
        if (connections.length > 0 && productsAreLoaded && manualConnectionActive) {
          // ✅ JÁ EXISTE CONEXÃO ATIVA E PRODUTOS CARREGADOS - MOSTRAR COMO CONECTADO
          console.log('✅ Conexão ativa encontrada, exibindo como conectado');
          setConnection(connections[0]);
          setProductCount(window.allShopifyProducts.length);
          setConnectionError("");
          setValidationErrors({});
          setIsLoadingProducts(false);
          setLoadingMessage("");
        } else {
          // ✅ MOSTRAR COMO DESCONECTADO - USUÁRIO DEVE CONECTAR MANUALMENTE
          console.log('❌ Nenhuma conexão ativa ou dados não carregados - aguardando conexão manual');
          setConnection(null);
          setProductCount(0);
          setIsLoadingProducts(false);
          setLoadingMessage("");
          setConnectionError("");
          setValidationErrors({});
          
          // ✅ LIMPAR DADOS SE NÃO HÁ CONEXÃO VÁLIDA
          if (!manualConnectionActive || !productsAreLoaded) {
            clearCache();
            sessionStorage.removeItem('manual_connection_active');
          }
        }
        
      } catch (error) {
        console.error("❌ Erro ao verificar conexão existente:", error);
        setConnection(null);
        setProductCount(0);
        setIsLoadingProducts(false);
        setLoadingMessage("");
        setConnectionError("");
        setValidationErrors({});
        clearCache();
        sessionStorage.removeItem('manual_connection_active');
      } finally {
        setIsLoading(false);
      }
    };

    checkExistingConnection();
  }, [clearCache]); // ✅ INCLUIR clearCache NA DEPENDÊNCIA

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-2xl mx-auto p-6 space-y-8">

        {connection ? (
          <Card className="bg-gray-900 border-green-500 border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-2xl text-white">
                <CheckCircle className="h-8 w-8 text-green-400" />
                Loja Conectada!
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-center">
              <p className="text-xl font-bold text-white">{connection.store_info.name}</p>
              <p className="text-gray-400">
                {isLoadingProducts ? (
                  <span className="flex items-center justify-center">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {loadingMessage || 'Carregando produtos...'}
                  </span>
                ) : (
                  productCount > 0 ? 
                    `${productCount} produtos carregados com sucesso!` : 
                    'Sua loja está conectada e pronta para usar.'
                )}
              </p>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              {!isLoadingProducts && productCount > 0 && (
                <Button 
                  onClick={() => navigate('/Products')} 
                  className="w-full bg-orange-600 hover:bg-orange-700"
                >
                  Ver Produtos ({productCount})
                </Button>
              )}
              <Button 
                onClick={handleDisconnect} 
                className="w-full bg-red-900 hover:bg-red-800 text-red-300 border border-red-700"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Desconectar
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <>
            <Card className="bg-gray-900 border-gray-700">
              <CardHeader className="text-center pb-4">
                <CardTitle className="flex items-center justify-center gap-3 text-2xl text-white">
                  <Store className="h-8 w-8 text-blue-400" />
                  Conectar Loja Shopify
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleConnect} className="space-y-6">
                  <div className="space-y-3">
                    <Label className="text-gray-300 font-medium">Nome da Loja</Label>
                    <Input 
                      type="text" 
                      placeholder="sua-loja (sem .myshopify.com)" 
                      value={formData.store_name} 
                      onChange={(e) => {
                        setFormData({...formData, store_name: e.target.value});
                        if (validationErrors.store_name) {
                          const newErrors = {...validationErrors};
                          delete newErrors.store_name;
                          setValidationErrors(newErrors);
                        }
                      }} 
                      className={`bg-gray-800 border-gray-600 text-white ${
                        validationErrors.store_name ? 'border-red-500' : ''
                      }`}
                    />
                    {validationErrors.store_name && (
                      <p className="text-red-400 text-sm flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {validationErrors.store_name}
                      </p>
                    )}
                  </div>
                  <div className="space-y-3">
                    <Label className="text-gray-300 font-medium">Access Token</Label>
                    <Input 
                      type="password" 
                      placeholder="shpat_..." 
                      value={formData.access_token} 
                      onChange={(e) => {
                        setFormData({...formData, access_token: e.target.value});
                        if (validationErrors.access_token) {
                          const newErrors = {...validationErrors};
                          delete newErrors.access_token;
                          setValidationErrors(newErrors);
                        }
                      }} 
                      className={`bg-gray-800 border-gray-600 text-white ${
                        validationErrors.access_token ? 'border-red-500' : ''
                      }`}
                    />
                    {validationErrors.access_token && (
                      <p className="text-red-400 text-sm flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {validationErrors.access_token}
                      </p>
                    )}
                  </div>
                  
                  {connectionError && (
                    <div className="bg-red-900/20 border border-red-600 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <h4 className="text-red-300 font-medium text-sm mb-1">Erro na Conexão</h4>
                          <pre className="text-red-200 text-xs whitespace-pre-wrap">{connectionError}</pre>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <Button 
                    type="submit" 
                    disabled={isConnecting} 
                    className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 disabled:opacity-50"
                  >
                    {isConnecting ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Conectando...
                      </>
                    ) : (
                      <>
                        <Store className="mr-2 h-5 w-5" />
                        Conectar Loja
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-gray-900 border-gray-800 border-dashed">
                <CardHeader>
                    <CardTitle className="flex items-center gap-3 text-lg text-gray-200">
                        <HelpCircle className="w-6 h-6 text-orange-400" />
                        Como Obter seu Access Token
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-gray-300">
                    <ol className="list-decimal list-inside space-y-2">
                        <li>No admin da Shopify, vá em <strong>Apps e canais de vendas &gt; Desenvolver apps</strong>.</li>
                        <li>Clique em <strong>Criar um app</strong> e dê um nome a ele (ex: Infinity Bulk).</li>
                        <li>Vá para a aba <strong>Configurar escopos da Admin API</strong>.</li>
                        <li className="text-orange-300 bg-orange-900/20 p-3 rounded-md border border-orange-800">
                            <strong>Atenção:</strong> Para que a aplicação funcione perfeitamente, é <strong>crucial</strong> que você conceda <strong>TODAS</strong> as permissões de escopo da Admin API. Marque todas as caixas de seleção disponíveis, tanto de leitura (read) quanto de escrita (write), sem deixar nenhuma de fora.
                        </li>
                         <li>Clique em <strong>Salvar</strong> e, na aba <strong>Credenciais da API</strong>, clique em <strong>Instalar app</strong>.</li>
                        <li>Revele e copie seu <strong>Token de acesso da API Admin</strong>. Ele começa com <code>shpat_</code>.</li>
                    </ol>
                </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}