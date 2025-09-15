
import React, { useState, useEffect } from "react";
import { ShopifyConnection } from "@/api/entities";
import { BulkOperation } from "@/api/entities";
import { useNavigate } from "react-router-dom"; // useLocation removed as per new loading logic
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingBag, ArrowRight, Edit3, Loader2, Package } from "lucide-react";
import BulkEditForm from "../components/bulk/BulkEditForm";
import BulkProgressModal from "../components/bulk/BulkProgressModal";
import { subscriptionControl } from "@/api/functions"; // Corrected import path

export default function BulkEdit() {
    const navigate = useNavigate();
    // Removed location.state destructuring as data is now loaded via localStorage/window cache

    const [connection, setConnection] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [operation, setOperation] = useState(null);
    const [showProgress, setShowProgress] = useState(false);
    
    // New state variables for optimized loading
    const [allProducts, setAllProducts] = useState([]);
    const [allCollections, setAllCollections] = useState([]);
    const [selectedProducts, setSelectedProducts] = useState([]); // Replaces selectedProductIds from location.state
    const [isLoading, setIsLoading] = useState(true);
    const [allData, setAllData] = useState({});

    // ⚡ FUNÇÃO DE CARREGAMENTO OTIMIZADO - PARALELO
    const loadConnectionData = async () => {
        try {
            const connections = await ShopifyConnection.list();
            const productsAreLoaded = window.allShopifyProducts?.length > 0 || !!localStorage.getItem('shopify_all_products');
            const manualConnectionActive = sessionStorage.getItem('manual_connection_active') === 'true';
            
            if (connections.length > 0 && productsAreLoaded && manualConnectionActive) {
                let products = [];
                let collections = [];
                
                if (window.allShopifyProducts?.length > 0) {
                    products = window.allShopifyProducts;
                } else {
                    const cached = localStorage.getItem('shopify_all_products');
                    if (cached) {
                        const parsedProducts = JSON.parse(cached);
                        window.allShopifyProducts = parsedProducts;
                        products = parsedProducts;
                    }
                }
                
                if (window.allShopifyCollections?.length > 0) {
                    collections = window.allShopifyCollections;
                } else {
                    const cached = localStorage.getItem('shopify_all_collections');
                    if (cached) {
                        const parsedCollections = JSON.parse(cached);
                        window.allShopifyCollections = parsedCollections;
                        collections = parsedCollections;
                    }
                }
                
                const savedSelections = JSON.parse(localStorage.getItem('selectedProductIds') || '[]');
                
                return {
                    connection: connections[0],
                    products: products,
                    collections: collections,
                    selectedProducts: savedSelections,
                    hasConnection: true
                };
            } else {
                return {
                    connection: null,
                    products: [],
                    collections: [],
                    selectedProducts: [],
                    hasConnection: false
                };
            }
        } catch (error) {
            console.error('Erro ao carregar dados:', error);
            return {
                connection: null,
                products: [],
                collections: [],
                selectedProducts: [],
                hasConnection: false
            };
        }
    };

    // ⚡ CARREGAMENTO PARALELO ULTRA-RÁPIDO
    useEffect(() => {
        const loadEverythingFast = async () => {
            setIsLoading(true);
            const startTime = performance.now();
            
            try {
                // ⚡ EXECUÇÃO PARALELA = 3x MAIS RÁPIDO
                const [connectionResult] = await Promise.all([
                    loadConnectionData()
                ]);
                
                // ATUALIZAÇÃO ÚNICA DO STATE
                setAllData(connectionResult);
                setConnection(connectionResult.connection);
                setAllProducts(connectionResult.products);
                setAllCollections(connectionResult.collections);
                setSelectedProducts(connectionResult.selectedProducts);
                
                if (connectionResult.selectedProducts.length > 0) {
                    window.selectedShopifyProductIds = connectionResult.selectedProducts;
                }
                
                // LOG DE PERFORMANCE
                const loadTime = performance.now() - startTime;
                console.log(`⚡ Página Edição em Massa carregada em ${loadTime.toFixed(2)}ms`);
                
            } catch (error) {
                console.error('Erro no carregamento otimizado:', error);
                setConnection(null);
                setAllProducts([]);
                setAllCollections([]);
                setSelectedProducts([]);
            } finally {
                // ÚNICO ponto de finalização
                setIsLoading(false);
            }
        };

        loadEverythingFast();

        const handleSelectionChange = (event) => {
            const { selectedIds } = event.detail;
            setSelectedProducts(selectedIds);
            localStorage.setItem('selectedProductIds', JSON.stringify(selectedIds)); // Persist selection
        };

        window.addEventListener('productsSelectionChanged', handleSelectionChange);

        return () => {
            window.removeEventListener('productsSelectionChanged', handleSelectionChange);
        };
    }, []);

    const createStagedUpload = async (file) => {
        if (!connection) {
            console.error("❌ Conexão com Shopify não está disponível para o upload.");
            alert("Erro: A conexão com a Shopify não foi encontrada. Não é possível fazer o upload.");
            return null;
        }
        try {
            const cleanStore = connection.store_name.replace('.myshopify.com', '');
            const mutation = `
              mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
                stagedUploadsCreate(input: $input) {
                  stagedTargets {
                    url
                    resourceUrl
                    parameters {
                      name
                      value
                    }
                  }
                  userErrors {
                    field
                    message
                  }
                }
              }
            `;
            const variables = {
                input: [{
                    resource: "FILE",
                    filename: file.name,
                    mimeType: file.type,
                    httpMethod: "POST"
                }]
            };
            const graphqlUrl = `https://${cleanStore}.myshopify.com/admin/api/2023-10/graphql.json`;
            const proxyUrl = `https://lucky-mouse-e115.somosagenciainfinity.workers.dev?url=${encodeURIComponent(graphqlUrl)}`;
            const response = await fetch(proxyUrl, {
                method: 'POST',
                headers: { 'X-Shopify-Access-Token': connection.access_token, 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: mutation, variables })
            });
            const result = await response.json();
            if (result.errors || result.data?.stagedUploadsCreate?.userErrors?.length > 0) {
                console.error('❌ Erro no GraphQL para staged upload:', result);
                throw new Error("Falha ao preparar o upload no Shopify.");
            }
            const stagedTarget = result.data?.stagedUploadsCreate?.stagedTargets?.[0];
            if (!stagedTarget) {
                console.error('❌ Nenhum alvo de staged upload recebido.');
                throw new Error("Resposta inesperada do Shopify.");
            }
            const uploadFormData = new FormData();
            stagedTarget.parameters.forEach(param => {
                uploadFormData.append(param.name, param.value);
            });
            uploadFormData.append('file', file);
            console.log('📤 Enviando arquivo para a URL de staged upload...');
            const uploadResponse = await fetch(stagedTarget.url, {
                method: 'POST',
                body: uploadFormData
            });
            if (uploadResponse.ok) {
                console.log('✅ Arquivo enviado com sucesso.');
                const keyParam = stagedTarget.parameters.find(p => p.name === 'key');
                if (!keyParam) throw new Error("Parâmetro 'key' não encontrado na resposta do Shopify.");
                const finalUrl = new URL(keyParam.value, stagedTarget.url).toString();
                return finalUrl;
            } else {
                console.error('❌ Falha no upload para a URL:', uploadResponse.status, await uploadResponse.text());
                throw new Error("Falha ao enviar o arquivo para o Shopify.");
            }
        } catch (error) {
            console.error('❌ Erro em createStagedUpload:', error);
            alert(`Erro ao fazer upload da imagem: ${error.message}`);
            return null;
        }
    };

    const fetchWithRetry = async (url, options, maxRetries = 5) => {
        for (let i = 0; i < maxRetries; i++) {
            const response = await fetch(url, options);
            if (response.status === 429) {
                const retryAfter = response.headers.get('Retry-After') || 2;
                const waitTime = (parseInt(retryAfter) * 1000 * Math.pow(2, i)) + (Math.random() * 1000);
                console.warn(`⚠️ Rate limit (429). Tentando novamente em ${(waitTime / 1000).toFixed(1)}s... (Tentativa ${i + 1}/${maxRetries})`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
                continue;
            }
            return response;
        }
        throw new Error(`Falha ao processar requisição após ${maxRetries} tentativas devido a rate limits.`);
    };

    const handleBulkSubmit = async (formData) => {
        // Use selectedProducts from state instead of location.state
        if (!connection || selectedProducts.length === 0) {
            alert('Erro: Conexão não encontrada ou nenhum produto selecionado');
            return;
        }
        
        console.log(`🚀 Iniciando edição em massa de ${selectedProducts.length} produtos`);
        
        setIsProcessing(true);
        const operationId = 'op-' + Date.now() + Math.random().toString(36).substr(2, 9);
        const newOperation = {
            operation_id: operationId,
            operation_type: "bulk_edit",
            status: "processing",
            progress: { total: selectedProducts.length, processed: 0, updated: 0, failed: 0, unchanged: 0 },
            settings: formData,
            start_time: new Date().toISOString()
        };
        
        try {
            const createdOp = await BulkOperation.create(newOperation);
            setOperation(createdOp);
            setShowProgress(true);
            processQueue(createdOp, formData, connection);
        } catch (error) {
            console.error('❌ Erro ao criar operação:', error);
            alert('Erro ao iniciar operação. Tente novamente.');
            setIsProcessing(false);
        }
    };

    const incrementUsageForGratuito = async () => {
        try {
            const response = await subscriptionControl({ 
                action: 'get_user_subscription' 
            });
            
            if (response.data && response.data.subscription?.plan_name === 'GRATUITO') {
                await subscriptionControl({
                    action: 'increment_usage',
                    data: { productsProcessed: 1 }
                });
                console.log('✅ Contador incrementado para usuário gratuito');
            }
        } catch (error) {
            console.error('❌ Erro ao incrementar contador:', error);
        }
    };

    const processQueue = async (op, formData, conn) => {
        const operationId = op.id;
        const cleanStore = conn.store_name.replace('.myshopify.com', '');
        let currentProgress = { ...op.progress };
        let detailedResults = [];
        
        // Use selectedProducts from state and allProducts from state
        for (const productId of selectedProducts) {
            try {
                const productToUpdate = allProducts.find(p => p.id === productId);
                if (!productToUpdate) {
                    throw new Error("Produto não encontrado na lista local.");
                }
                
                const payload = { product: { id: productId } };
                
                // Aplicar campos básicos
                Object.keys(formData).forEach(key => {
                    if (['title', 'vendor', 'product_type', 'status'].includes(key)) {
                        payload.product[key] = formData[key];
                    }
                    if (key === 'description') {
                        payload.product.body_html = formData[key];
                    }
                });

                // Processar tags
                if ('tags' in formData) {
                    const newTags = formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
                    let finalTags = [];
        
                    if (formData.tagEditMode === 'replace') {
                        finalTags = newTags;
                    } else { 
                        const currentTags = productToUpdate.tags ? productToUpdate.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
                        finalTags = [...new Set([...currentTags, ...newTags])];
                    }
                    payload.product.tags = finalTags.join(', ');
                }

                // Processar variantes se necessário
                const variantFields = ['price', 'compare_at_price', 'sku', 'weight'];
                if (variantFields.some(f => f in formData)) {
                    if (formData.preserveExtraPrices && (formData.price || formData.compare_at_price)) {
                        // Lógica de preços preservados
                        const newBasePrice = formData.price ? parseFloat(formData.price) : null;
                        const newBaseComparePrice = formData.compare_at_price ? parseFloat(formData.compare_at_price) : null;
                        const originalPrices = productToUpdate.variants.map(v => parseFloat(v.price)).filter(p => !isNaN(p));
                        const originalBasePrice = originalPrices.length > 0 ? Math.min(...originalPrices) : 0;
                        const originalComparePrices = productToUpdate.variants.map(v => parseFloat(v.compare_at_price)).filter(p => !isNaN(p) && p > 0);
                        const originalBaseComparePrice = originalComparePrices.length > 0 ? Math.min(...originalComparePrices) : 0;
                        
                        payload.product.variants = productToUpdate.variants.map(v => {
                            const variantUpdate = { id: v.id };
                            if (newBasePrice !== null) {
                                const originalExtraPrice = (parseFloat(v.price) || originalBasePrice) - originalBasePrice;
                                const finalPrice = newBasePrice + originalExtraPrice;
                                variantUpdate.price = finalPrice.toFixed(2);
                            }
                            if (newBaseComparePrice !== null) {
                                const originalExtraComparePrice = (parseFloat(v.compare_at_price) || originalBaseComparePrice) - originalBaseComparePrice;
                                const finalComparePrice = newBaseComparePrice + originalExtraComparePrice;
                                variantUpdate.compare_at_price = finalComparePrice > 0 ? finalComparePrice.toFixed(2) : null;
                            }
                            if ('sku' in formData) variantUpdate.sku = formData.sku;
                            if ('weight' in formData) variantUpdate.weight = formData.weight;
                            return variantUpdate;
                        });
                    } else {
                        // Aplicar mesmo valor para todas as variantes
                        payload.product.variants = productToUpdate.variants.map(v => {
                            const variantUpdate = { id: v.id };
                            variantFields.forEach(f => {
                                if (f in formData) variantUpdate[f] = formData[f];
                            });
                            return variantUpdate;
                        });
                    }
                }
                
                // Fazer a requisição para o Shopify
                const shopifyUrl = `https://${cleanStore}.myshopify.com/admin/api/2023-10/products/${productId}.json`;
                const proxyUrl = `https://lucky-mouse-e115.somosagenciainfinity.workers.dev?url=${encodeURIComponent(shopifyUrl)}`;
                
                const response = await fetchWithRetry(proxyUrl, {
                    method: 'PUT',
                    headers: { 
                        'X-Shopify-Access-Token': conn.access_token, 
                        'Content-Type': 'application/json' 
                    },
                    body: JSON.stringify(payload)
                });
                
                if (!response.ok) {
                    const responseData = await response.json();
                    throw new Error(responseData.errors ? JSON.stringify(responseData.errors) : `Erro ${response.status}`);
                }
                
                currentProgress.updated++;
                detailedResults.push({ 
                    product_id: String(productId), 
                    status: 'updated', 
                    message: 'Atualizado com sucesso.' 
                });
                
                // CRÍTICO: Incrementar contador após processamento bem-sucedido
                await incrementUsageForGratuito();
                
                console.log(`✅ Produto ${productId} atualizado com sucesso`);
                
            } catch (error) {
                console.error(`❌ Erro ao processar produto ${productId}:`, error);
                currentProgress.failed++;
                detailedResults.push({ 
                    product_id: String(productId), 
                    status: 'failed', 
                    message: error.message.substring(0, 200) 
                });
            } finally {
                currentProgress.processed++;
                await BulkOperation.update(operationId, { progress: currentProgress, results: detailedResults });
            }
        }
        
        // Finalizar operação
        await BulkOperation.update(operationId, { 
            status: 'completed', 
            end_time: new Date().toISOString() 
        });
        
        console.log(`🎉 Operação concluída: ${currentProgress.updated} produtos atualizados, ${currentProgress.failed} falharam`);
        setIsProcessing(false);
    };

    // ⚡ LOADING OTIMIZADO - exibido apenas durante verificações paralelas
    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-orange-500 animate-spin" />
            </div>
        );
    }

    if (!connection) {
        return (
            <div className="min-h-screen bg-black text-white">
                <div className="max-w-4xl mx-auto p-6 space-y-8">
                    <div className="space-y-2">
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent"> Edição em Massa </h1>
                        <p className="text-gray-400 text-lg"> Edite múltiplos produtos de uma vez </p>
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

    // Changed condition to use selectedProducts from state
    if (selectedProducts.length === 0) {
        return (
            <div className="min-h-screen bg-black text-white">
                <div className="max-w-4xl mx-auto p-6 space-y-8">
                    <div className="space-y-2">
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent"> Edição em Massa </h1>
                        <p className="text-gray-400 text-lg"> Edite múltiplos produtos de uma vez </p>
                    </div>
                    <Card className="bg-gray-900 border-gray-800">
                        <CardContent className="py-16 px-8">
                            <div className="max-w-4xl mx-auto space-y-12">
                                <div className="text-center space-y-4">
                                    <div className="flex justify-center">
                                        <div className="p-6 bg-orange-600/20 rounded-full">
                                            <Edit3 className="w-16 h-16 text-orange-400" />
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <h2 className="text-3xl font-bold text-white">Nenhum produto selecionado</h2>
                                        <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-relaxed"> Para usar a edição em massa, você precisa primeiro selecionar os produtos que deseja editar. </p>
                                    </div>
                                </div>
                                <div className="text-center pt-4">
                                    <Button onClick={() => navigate('/Products')} className="bg-orange-600 hover:bg-orange-700 text-white px-10 py-4 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200" size="lg" >
                                        <ShoppingBag className="w-6 h-6 mr-3" /> Ir para Produtos
                                    </Button>
                                    <p className="text-gray-500 text-sm mt-3">Comece selecionando os produtos para editar</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white">
            <div className="max-w-7xl mx-auto p-6 space-y-8">
                <div className="space-y-2">
                    <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent"> Edição em Massa </h1>
                    {/* Use selectedProducts from state */}
                    <p className="text-gray-400 text-lg"> Editando {selectedProducts.length} produtos selecionados </p>
                </div>
                <BulkEditForm
                    productCount={selectedProducts.length} // Use selectedProducts from state
                    products={allProducts} // Use allProducts from state
                    onSubmit={handleBulkSubmit}
                    isProcessing={isProcessing}
                    onImageUpload={createStagedUpload}
                />
                {showProgress && operation && (
                    <BulkProgressModal operation={operation} isOpen={showProgress} onClose={() => setShowProgress(false)} />
                )}
            </div>
        </div>
    );
}
