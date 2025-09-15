import React, { useState, useRef } from "react";
import { ShopifyConnection } from "@/api/entities";
import { BulkOperation } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, Wand2, Loader2, Users, Target, List, ArrowRight, ShoppingBag, AlertCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

import VariantManagementForm from "../components/variants/VariantManagementForm";
import BulkProgressModal from "../components/bulk/BulkProgressModal";
import LoadingProgress from "../components/products/LoadingProgress";

const generateVariantsCSV = (products, submitData) => {
  const csvHeaders = [
    'Handle',
    'Title',
    'Body (HTML)',
    'Vendor',
    'Product Category',
    'Type',
    'Tags',
    'Published',
    'Option1 Name',
    'Option1 Value',
    'Option2 Name',
    'Option2 Value',
    'Option3 Name',
    'Option3 Value',
    'Variant SKU',
    'Variant Grams',
    'Variant Inventory Tracker',
    'Variant Inventory Qty',
    'Variant Inventory Policy',
    'Variant Fulfillment Service',
    'Variant Price',
    'Variant Compare At Price',
    'Variant Requires Shipping',
    'Variant Taxable',
    'Variant Barcode',
    'Image Src',
    'Image Position',
    'Image Alt Text',
    'Gift Card',
    'SEO Title',
    'SEO Description',
    'Google Shopping / Google Product Category',
    'Google Shopping / Gender',
    'Google Shopping / Age Group',
    'Google Shopping / MPN',
    'Google Shopping / AdWords Grouping',
    'Google Shopping / AdWords Labels',
    'Google Shopping / Condition',
    'Google Shopping / Custom Product',
    'Google Shopping / Custom Label 0',
    'Google Shopping / Custom Label 1',
    'Google Shopping / Custom Label 2',
    'Google Shopping / Custom Label 3',
    'Google Shopping / Custom Label 4',
    'Variant Image',
    'Variant Weight Unit',
    'Variant Tax Code',
    'Cost per item',
    'Included / Brazil',
    'Price / Brazil',
    'Compare At Price / Brazil',
    'Status'
  ];

  const csvRows = [csvHeaders.join(',')];
  let totalVariantsGenerated = 0;

  products.forEach(product => {
    console.log(`📋 Processando produto: ${product.title}`);

    const processedProduct = applyAllChangesToProduct(product, submitData);
    const variants = processedProduct.variants || [];

    console.log(`📋 ${variants.length} variantes para ${product.title}`);

    variants.forEach((variant, index) => {
      const isFirstRow = index === 0;

      const escapeCSV = (value) => {
        if (!value) return '';
        const str = String(value);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const row = [
        product.handle,
        isFirstRow ? escapeCSV(processedProduct.title) : '',
        isFirstRow ? escapeCSV(processedProduct.body_html || '') : '',
        isFirstRow ? escapeCSV(processedProduct.vendor || '') : '',
        isFirstRow ? escapeCSV(processedProduct.product_type || '') : '',
        isFirstRow ? escapeCSV(processedProduct.product_type || '') : '',
        isFirstRow ? escapeCSV(processedProduct.tags || '') : '',
        isFirstRow ? (processedProduct.published_at ? 'TRUE' : 'FALSE') : '',

        processedProduct.options[0]?.name || '',
        escapeCSV(variant.option1 || ''),
        processedProduct.options[1]?.name || '',
        escapeCSV(variant.option2 || ''),
        processedProduct.options[2]?.name || '',
        escapeCSV(variant.option3 || ''),

        escapeCSV(variant.sku || ''),
        variant.grams || variant.weight || '0',
        'shopify',
        '',
        'continue',
        'manual',
        variant.price || '0.00',
        variant.compare_at_price || '',
        variant.requires_shipping !== false ? 'TRUE' : 'FALSE',
        variant.taxable !== false ? 'TRUE' : 'FALSE',
        escapeCSV(variant.barcode || ''),

        isFirstRow ? (processedProduct.images?.[0]?.src || '') : '',
        isFirstRow ? '1' : '',
        isFirstRow ? escapeCSV(processedProduct.images?.[0]?.alt || '') : '',
        'FALSE',
        isFirstRow ? escapeCSV(processedProduct.seo_title || processedProduct.title) : '',
        isFirstRow ? escapeCSV(processedProduct.seo_description || '') : '',

        ...Array(13).fill(''),

        variant.image_id || '',
        variant.weight_unit || 'kg',
        '',
        variant.cost || '',
        'TRUE',
        variant.price || '0.00',
        variant.compare_at_price || '',
        'active'
      ];

      csvRows.push(row.join(','));
      totalVariantsGenerated++;
    });
  });

  console.log(`📋 CSV gerado com ${totalVariantsGenerated} variantes de ${products.length} produtos`);
  return csvRows.join('\n');
};

const applyAllChangesToProduct = (originalProduct, submitData) => {
  let product = JSON.parse(JSON.stringify(originalProduct));

  product.options = product.options || [];
  product.variants = product.variants || [];

  console.log(`🔧 Aplicando mudanças ao produto: ${product.title}`);

  // ✅ ETAPA 1: Criar mapeamento de nomes antigos para novos (ANTES de qualquer mudança)
  const titleMapping = {};
  if (submitData.titleChanges) {
    Object.entries(submitData.titleChanges).forEach(([oldName, newName]) => {
      titleMapping[oldName] = newName;
      console.log(`📝 Mapeamento: '${oldName}' → '${newName}'`);
    });
  }

  // ✅ ETAPA 2: Função helper para encontrar nome atual da opção
  const getCurrentOptionName = (originalName) => {
    return titleMapping[originalName] || originalName;
  };

  // ✅ ETAPA 3: Função helper para encontrar nome original da opção
  const getOriginalOptionName = (currentName) => {
    const reversed = Object.entries(titleMapping).find(([old, new_]) => new_ === currentName);
    return reversed ? reversed[0] : currentName;
  };

  // ✅ ETAPA 4: Aplicar mudanças de título primeiro
  if (submitData.titleChanges) {
    product.options = product.options.map(option => {
      if (submitData.titleChanges[option.name]) {
        console.log(`📝 Renomeando opção '${option.name}' para '${submitData.titleChanges[option.name]}'`);
        return {
          ...option,
          name: submitData.titleChanges[option.name]
        };
      }
      return option;
    });
  }

  // ✅ ETAPA 5: Aplicar mudanças de ordem (usando nomes atualizados)
  if (submitData.orderChanges) {
    product.options = product.options.map(option => {
      let newValues = [...option.values];
      
      // Buscar mudanças usando nome original OU nome atual
      const originalName = getOriginalOptionName(option.name);
      const orderChange = submitData.orderChanges[originalName] || submitData.orderChanges[option.name];
      
      if (orderChange) {
        const orderedValues = orderChange.map(item => item.name);
        newValues = orderedValues;
        console.log(`🔄 Nova ordem para '${option.name}' (era '${originalName}'):`, newValues);
      }

      return {
        ...option,
        values: newValues
      };
    });
  }

  // ✅ ETAPA 6: Aplicar mudanças de valores (usando nomes atualizados)
  if (submitData.valueChanges) {
    Object.entries(submitData.valueChanges).forEach(([originalOptionName, valueChanges]) => {
      const currentOptionName = getCurrentOptionName(originalOptionName);
      
      console.log(`🏷️ Processando mudanças de valores para '${currentOptionName}' (era '${originalOptionName}')`);
      
      product.options = product.options.map(option => {
        if (option.name === currentOptionName) {
          const updatedValues = option.values.map(value => {
            if (valueChanges[value] && valueChanges[value].newName !== value) {
              console.log(`🏷️ Renomeando valor '${value}' para '${valueChanges[value].newName}' na opção '${currentOptionName}'`);
              return valueChanges[value].newName;
            }
            return value;
          });
          return { ...option, values: updatedValues };
        }
        return option;
      });

      // Atualizar variants
      product.variants = product.variants.map(variant => {
        let updatedVariant = { ...variant };
        let variantChanged = false;

        ['option1', 'option2', 'option3'].forEach(optionField => {
          if (updatedVariant[optionField] && valueChanges[updatedVariant[optionField]]) {
            const change = valueChanges[updatedVariant[optionField]];

            if (change.newName && change.newName !== updatedVariant[optionField]) {
              updatedVariant[optionField] = change.newName;
              variantChanged = true;
            }

            if (change.extraPrice !== undefined) {
              const currentPrice = parseFloat(updatedVariant.price) || 0;
              const currentCompareAtPrice = parseFloat(updatedVariant.compare_at_price) || 0;
              const originalExtraPrice = change.originalExtraPrice || 0;
              const newExtraPrice = change.extraPrice || 0;

              const basePrice = currentPrice - originalExtraPrice;
              const finalPrice = basePrice + newExtraPrice;
              updatedVariant.price = finalPrice.toFixed(2);

              if (currentCompareAtPrice > 0) {
                const baseCompareAtPrice = currentCompareAtPrice - originalExtraPrice;
                const finalCompareAtPrice = baseCompareAtPrice + newExtraPrice;
                updatedVariant.compare_at_price = finalCompareAtPrice.toFixed(2);
              }

              console.log(`💰 Corrigindo preços da variant:`);
              console.log(`   - Preço atual: R$ ${currentPrice.toFixed(2)} → R$ ${finalPrice.toFixed(2)}`);
              if (currentCompareAtPrice > 0) {
                console.log(`   - Preço comparativo: R$ ${currentCompareAtPrice.toFixed(2)} → R$ ${updatedVariant.compare_at_price}`);
              }
              
              variantChanged = true;
            }
          }
        });

        return updatedVariant;
      });
    });
  }

  // ✅ ETAPA 7: Aplicar novos valores (usando nomes atualizados)
  if (submitData.newValues) {
  Object.entries(submitData.newValues).forEach(([originalOptionName, newValuesList]) => {
    const currentOptionName = getCurrentOptionName(originalOptionName);
    
    console.log(`🆕 Processando novos valores para '${currentOptionName}' (era '${originalOptionName}')`);
    
    const optionIndex = product.options.findIndex(opt => opt.name === currentOptionName);
    if (optionIndex !== -1) {
      const existingVariants = [...product.variants];

      // ✅ PRIMEIRO: ATUALIZAR A LISTA DE VALUES DA OPÇÃO PARA INCLUIR OS NOVOS
      // Preservar a ordem exata definida pelo usuário
      if (submitData.orderChanges && submitData.orderChanges[originalOptionName]) {
        // Se há mudanças de ordem, usar essa ordem
        const orderedValues = submitData.orderChanges[originalOptionName].map(item => item.name);
        product.options[optionIndex].values = orderedValues;
        console.log(`🔄 Valores da opção '${currentOptionName}' atualizados com ordem preservada:`, orderedValues);
      } else {
        // Se não há mudanças de ordem, apenas adicionar os novos valores no final
        const currentValues = [...product.options[optionIndex].values];
        newValuesList.forEach(newValue => {
          if (!currentValues.includes(newValue.name)) {
            currentValues.push(newValue.name);
          }
        });
        product.options[optionIndex].values = currentValues;
        console.log(`➕ Novos valores adicionados à opção '${currentOptionName}':`, currentValues);
      }

      // ✅ SEGUNDO: CRIAR AS VARIANTS PARA OS NOVOS VALORES
      newValuesList.forEach(newValue => {
        const otherOptions = product.options.filter((_, idx) => idx !== optionIndex);
        const combinations = generateCombinations(otherOptions, newValue.name, optionIndex, product.options.length);

        combinations.forEach(combo => {
          const variantExists = existingVariants.some(v =>
            v.option1 === combo[0] &&
            v.option2 === combo[1] &&
            v.option3 === combo[2]
          );

          if (!variantExists) {
            const baseVariant = existingVariants[0] || {};
            let newVariant = {
              option1: combo[0] || null,
              option2: combo[1] || null,
              option3: combo[2] || null,
              price: baseVariant.price || "0.00",
              compare_at_price: baseVariant.compare_at_price || null,
              sku: `${product.handle}-${newValue.name.replace(/\s+/g, '-').toLowerCase()}-${Date.now().toString().slice(-4)}`,
              inventory_quantity: 0,
              inventory_management: "shopify",
              inventory_policy: "continue",
              fulfillment_service: "manual",
              requires_shipping: baseVariant.requires_shipping !== false,
              taxable: baseVariant.taxable !== false,
              barcode: null,
              grams: baseVariant.grams || baseVariant.weight || 0,
              weight_unit: baseVariant.weight_unit || "kg"
            };

            if (newValue.extraPrice > 0) {
              const basePrice = parseFloat(newVariant.price) || 0;
              newVariant.price = (basePrice + newValue.extraPrice).toFixed(2);
              
              const baseCompareAtPrice = parseFloat(newVariant.compare_at_price) || 0;
              if (baseCompareAtPrice > 0) {
                  newVariant.compare_at_price = (baseCompareAtPrice + newValue.extraPrice).toFixed(2);
              }
            }

            existingVariants.push(newVariant);
            console.log(`🆕 Nova variant criada para "${newValue.name}" na posição ${newValue.order}:`, newVariant);
          }
        });
      });

      product.variants = existingVariants;
    }
  });
}

  // ✅ ETAPA 8: Reordenar variants (usando nomes atualizados)
  if (submitData.orderChanges) {
    product.variants.sort((a, b) => {
      for (let i = 0; i < product.options.length; i++) {
        const currentOptionName = product.options[i].name;
        const originalOptionName = getOriginalOptionName(currentOptionName);
        const optionField = `option${i + 1}`;

        const orderChange = submitData.orderChanges[originalOptionName] || submitData.orderChanges[currentOptionName];
        
        if (orderChange) {
          const newOrder = orderChange.map(item => item.name);
          const aIndex = newOrder.indexOf(a[optionField]);
          const bIndex = newOrder.indexOf(b[optionField]);

          const aPos = aIndex === -1 ? 999 : aIndex;
          const bPos = bIndex === -1 ? 999 : bIndex;

          if (aPos !== bPos) {
            return aPos - bPos;
          }
        }
      }
      return 0;
    });
  }

  console.log(`✅ Produto processado: ${product.variants.length} variants finais`);
  return product;
};

const generateCombinations = (otherOptions, newValue, changedOptionIndex, totalOptions) => {
  if (otherOptions.length === 0) {
    const combo = new Array(totalOptions).fill(null);
    combo[changedOptionIndex] = newValue;
    return [combo];
  }

  let combinations = [[]];

  otherOptions.forEach(option => {
    const newCombinations = [];
    option.values.forEach(value => {
      combinations.forEach(combo => {
        newCombinations.push([...combo, value]);
      });
    });
    combinations = newCombinations;
  });

  return combinations.map(combo => {
    const fullCombo = new Array(totalOptions).fill(null);
    fullCombo[changedOptionIndex] = newValue;

    let comboIndex = 0;
    for (let i = 0; i < totalOptions; i++) {
      if (i !== changedOptionIndex) {
        fullCombo[i] = combo[comboIndex];
        comboIndex++;
      }
    }

    return fullCombo;
  });
};

export default function Variants() {
  const [connection, setConnection] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [allCollections, setAllCollections] = useState([]);
  const [analysisMethod, setAnalysisMethod] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [operation, setOperation] = useState(null);
  const [showProgress, setShowProgress] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState({ loaded: 0, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [emptyCollectionMessage, setEmptyCollectionMessage] = useState("");

  const emptyCollectionRef = useRef(null);
  const navigate = useNavigate();

  const debugLoadedData = () => {
    console.log('🔍 DIAGNÓSTICO COMPLETO DE DADOS:');
    console.log('window.allShopifyProducts:', window.allShopifyProducts?.length || 0);
    
    if (window.allShopifyProducts && window.allShopifyProducts.length > 0) {
      const sampleProduct = window.allShopifyProducts[0];
      console.log('📦 Produto exemplo:', {
        id: sampleProduct.id,
        title: sampleProduct.title,
        hasVariants: !!sampleProduct.variants,
        variantsCount: sampleProduct.variants?.length || 0,
        hasOptions: !!sampleProduct.options,
        optionsCount: sampleProduct.options?.length || 0
      });
      
      if (sampleProduct.variants && sampleProduct.variants.length > 0) {
        console.log('🎯 Variant exemplo:', sampleProduct.variants[0]);
      }
      
      if (sampleProduct.options && sampleProduct.options.length > 0) {
        console.log('⚙️ Options exemplo:', sampleProduct.options);
      }
    }
    
    console.log('localStorage products:', !!localStorage.getItem('shopify_all_products'));
    console.log('localStorage collections:', !!localStorage.getItem('shopify_all_collections'));
  };

  const ensureDataIsLoaded = () => {
    console.log('🔄 Verificando dados carregados...');
    
    if (window.allShopifyProducts && window.allShopifyProducts.length > 0) {
      console.log(`✅ Dados na memória: ${window.allShopifyProducts.length} produtos`);
      return window.allShopifyProducts;
    }
    
    try {
      const cachedProducts = localStorage.getItem('shopify_all_products');
      if (cachedProducts) {
        const products = JSON.parse(cachedProducts);
        window.allShopifyProducts = products;
        console.log(`💾 Dados carregados do cache: ${products.length} produtos`);
        return products;
      }
    } catch (error) {
      console.error('Erro ao carregar do cache:', error);
    }
    
    console.warn('⚠️ Nenhum dado encontrado!');
    return [];
  };

  React.useEffect(() => {
    loadConnectionInstantly();

    const handleSelectionChange = (event) => {
      const { selectedIds } = event.detail;
      setSelectedProducts(selectedIds);
    };

    window.addEventListener('productsSelectionChanged', handleSelectionChange);

    return () => {
      window.removeEventListener('productsSelectionChanged', handleSelectionChange);
    };
  }, []);

  const makeRequest = async (url, config = {}, maxRetries = 3, timeout = 45000) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        const response = await fetch(url, {
          ...config,
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          return await response.json();
        }

        if (attempt < maxRetries) {
          const waitTime = Math.min(1000 * Math.pow(2, attempt), 10000);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }

        throw new Error(`HTTP ${response.status} - ${response.statusText}`);

      } catch (error) {
        if (attempt < maxRetries) {
          const waitTime = Math.min(2000 * attempt, 15000);
          await new Promise(resolve => setTimeout(resolve, waitTime));
        } else {
          throw error;
        }
      }
    }
  };

  const loadConnectionInstantly = async () => {
    setIsLoading(true);
    setEmptyCollectionMessage("");

    try {
      const connections = await ShopifyConnection.list();
      const productsAreLoaded = window.allShopifyProducts?.length > 0 || !!localStorage.getItem('shopify_all_products');

      // CORREÇÃO: A condição agora verifica a conexão E se os produtos estão carregados.
      if (connections.length > 0 && productsAreLoaded) {
        setConnection(connections[0]);

        // A lógica de carregamento de dados permanece a mesma.
        if (window.allShopifyProducts?.length > 0) {
          setAllProducts(window.allShopifyProducts);
        } else {
            const cachedProducts = localStorage.getItem('shopify_all_products');
            if (cachedProducts) {
              const parsedProducts = JSON.parse(cachedProducts);
              window.allShopifyProducts = parsedProducts;
              setAllProducts(parsedProducts);
            }
        }

        if (window.allShopifyCollections?.length > 0) {
          const uniqueCollections = Array.from(new Map(window.allShopifyCollections.map(col => [col.id, col])).values());
          setAllCollections(uniqueCollections);
        } else {
            const cachedCollections = localStorage.getItem('shopify_all_collections');
            if (cachedCollections) {
              const parsedCollections = JSON.parse(cachedCollections);
              const uniqueCollections = Array.from(new Map(parsedCollections.map(col => [col.id, col])).values());
              window.allShopifyCollections = uniqueCollections;
              setAllCollections(uniqueCollections);
            }
        }

        if (!window.productCollectionMap) {
          const cachedMap = localStorage.getItem('shopify_collection_map');
          if (cachedMap) {
            window.productCollectionMap = JSON.parse(cachedMap);
          }
        }

        const savedSelections = JSON.parse(localStorage.getItem('selectedProductIds') || '[]');
        if (savedSelections.length > 0) {
          setSelectedProducts(savedSelections);
          window.selectedShopifyProductIds = savedSelections;
        }
      } else {
        // Se não houver conexão OU não houver produtos, o estado é "desconectado".
        setConnection(null);
      }
    } catch (error) {
      console.error('Erro ao carregar conexão:', error);
      setConnection(null);
    } finally {
        setIsLoading(false);
    }
  };

  const handleMethodSelection = async (method) => {
    setAnalysisMethod(method);
    setEmptyCollectionMessage("");

    if (method === 'all') {
      setCurrentStep(3);
      await handleAnalyzeVariants(method);
    } else {
      setCurrentStep(2);
    }
  };

  const checkCollectionProducts = () => {
    if (!selectedCollection || !window.allShopifyProducts || !window.productCollectionMap) {
      return;
    }

    const collectionId = parseInt(selectedCollection);

    const productsInCollection = window.allShopifyProducts.filter(product => {
      if (product.collection_ids && Array.isArray(product.collection_ids)) {
        return product.collection_ids.includes(collectionId);
      }

      if (window.productCollectionMap && window.productCollectionMap[product.id]) {
        return window.productCollectionMap[product.id].includes(collectionId);
      }

      return false;
    });

    if (productsInCollection.length === 0) {
      const selectedCollectionName = allCollections.find(c => String(c.id) === String(selectedCollection))?.title || 'desconhecida';
      setEmptyCollectionMessage(`A coleção "${selectedCollectionName}" não possui produtos para serem analisados.`);

      setTimeout(() => {
        if (emptyCollectionRef.current) {
          emptyCollectionRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });
        }
      }, 100);

      return false;
    }

    return true;
  };

  const handleAnalyzeVariants = async (methodOverride) => {
    console.log('🚀 Iniciando análise de variantes...');
    debugLoadedData();
    
    if (!connection) {
      alert("Nenhuma conexão ativa encontrada.");
      return;
    }

    let currentMethod = analysisMethod;
    if (methodOverride && typeof methodOverride === 'string') {
      currentMethod = methodOverride;
    }

    if (!currentMethod) {
      alert("Método de análise não selecionado.");
      return;
    }

    if (currentMethod === 'collection' && !checkCollectionProducts()) {
      return;
    }

    setCurrentStep(3);
    setIsAnalyzing(true);
    setAnalysis(null);
    setEmptyCollectionMessage("");

    let productsToAnalyze = [];

    const allProductsLoaded = ensureDataIsLoaded();
    
    if (!allProductsLoaded || allProductsLoaded.length === 0) {
      alert("Nenhum produto carregado. Por favor, visite a página de Conexão primeiro para carregar todos os produtos.");
      setIsAnalyzing(false);
      return;
    }

    if (currentMethod === 'all') {
      productsToAnalyze = allProductsLoaded;
    } else if (currentMethod === 'selected') {
      const savedSelections = JSON.parse(localStorage.getItem('selectedProductIds') || '[]');
      const currentSelections = selectedProducts.length > 0 ? selectedProducts : savedSelections;
      
      productsToAnalyze = allProductsLoaded.filter(p => currentSelections.includes(p.id));
      
      if (productsToAnalyze.length === 0) {
        alert("Nenhum produto selecionado encontrado. Por favor, selecione produtos na página de Produtos primeiro.");
        setIsAnalyzing(false);
        return;
      }
    } else if (currentMethod === 'collection' && selectedCollection) {
      const collectionId = parseInt(selectedCollection);
      
      if (!window.productCollectionMap) {
        alert("Mapeamento de coleções não encontrado. Por favor, reconecte sua loja na aba Conexão para carregar os dados completos.");
        setIsAnalyzing(false);
        return;
      }

      productsToAnalyze = allProductsLoaded.filter(product => {
        if (product.collection_ids && Array.isArray(product.collection_ids)) {
          return product.collection_ids.includes(collectionId);
        }
        
        if (window.productCollectionMap && window.productCollectionMap[product.id]) {
          return window.productCollectionMap[product.id].includes(collectionId);
        }
        
        return false;
      });
    }

    console.log(`📊 Produtos para análise: ${productsToAnalyze.length}`);
    
    if (productsToAnalyze.length === 0) {
      alert("Nenhum produto encontrado para análise. Verifique suas seleções ou a coleção.");
      setIsAnalyzing(false);
      return;
    }

    setAllProducts(productsToAnalyze);

    const optionsUsed = {};
    const allVariants = [];
    const seenValues = new Map();

    console.log('🔍 Iniciando análise detalhada de variantes...');

    let productsWithVariants = 0;
    let productsWithOptions = 0;
    let totalVariantsProcessed = 0;

    productsToAnalyze.forEach((product, productIndex) => {
      console.log(`\n📦 Analisando produto ${productIndex + 1}/${productsToAnalyze.length}: ${product.title}`);
      console.log(`   - ID: ${product.id}`);
      console.log(`   - Variants: ${product.variants?.length || 0}`);
      console.log(`   - Options: ${product.options?.length || 0}`);
      
      if (product.options && product.variants) {
        if (product.variants.length > 0) productsWithVariants++;
        if (product.options.length > 0) productsWithOptions++;
        
        product.variants.forEach((variant, variantIndex) => {
          const price = parseFloat(variant.price) || 0;
          console.log(`   📋 Variant ${variantIndex + 1}: ${variant.option1 || 'N/A'} | ${variant.option2 || 'N/A'} | ${variant.option3 || 'N/A'} = R$ ${price}`);
          
          if (price > 0) {
            allVariants.push({
              id: variant.id,
              productId: product.id,
              productHandle: product.handle,
              productTitle: product.title,
              price: price,
              compareAtPrice: parseFloat(variant.compare_at_price) || null,
              option1: variant.option1 || null,
              option2: variant.option2 || null,
              option3: variant.option3 || null,
              sku: variant.sku || null,
              barcode: variant.barcode || null
            });
            totalVariantsProcessed++;
          }
        });

        product.options.forEach((option, optionIndex) => {
          if (option.name && option.name !== 'Title') {
            console.log(`   ⚙️ Option ${optionIndex + 1}: ${option.name} = [${option.values?.join(', ') || 'N/A'}]`);
            
            if (!optionsUsed[option.name]) {
              optionsUsed[option.name] = {
                count: 0,
                values: [],
                originalOrder: [],
                position: optionIndex + 1,
                priceAnalysis: {}
              };
              seenValues.set(option.name, new Set());
            }
            optionsUsed[option.name].count++;

            if (option.values && Array.isArray(option.values)) {
              option.values.forEach(value => {
                if (!seenValues.get(option.name).has(value)) {
                  seenValues.get(option.name).add(value);
                  optionsUsed[option.name].originalOrder.push(value);
                }
                optionsUsed[option.name].values.push(value);
              });
            }
          }
        });
      } else {
        console.log(`   ⚠️ Produto sem variants ou options válidas`);
      }
    });

    console.log(`\n📊 RESUMO DA ANÁLISE INICIAL:`);
    console.log(`   - Produtos analisados: ${productsToAnalyze.length}`);
    console.log(`   - Produtos com variants: ${productsWithVariants}`);
    console.log(`   - Produtos com options: ${productsWithOptions}`);
    console.log(`   - Total de variants processadas para análise de preço: ${totalVariantsProcessed}`);
    console.log(`   - Opções de produtos encontradas: ${Object.keys(optionsUsed).length}`);

    console.log('\n🧠 Iniciando análise de preços por valor...');

    Object.entries(optionsUsed).forEach(([optionName, optionData]) => {
      const optionField = `option${optionData.position}`;
      
      optionData.originalOrder.forEach(value => {
        const variantsWithThisValue = allVariants.filter(variant => 
          variant[optionField] === value
        );

        if (variantsWithThisValue.length === 0) {
          optionData.priceAnalysis[value] = {
            averagePrice: 0,
            minPrice: 0,
            maxPrice: 0,
            extraPrice: 0,
            variantCount: 0,
            variantDetails: [],
            hasSignificantExtra: false,
            analysis: 'Nenhuma variant encontrada'
          };
          return;
        }

        let productComparisons = [];
        let allPriceDifferences = [];
        const productIdsWithCurrentValue = [...new Set(variantsWithThisValue.map(v => v.productId))];

        productIdsWithCurrentValue.forEach(productId => {
          const allVariantsForProduct = allVariants.filter(v => v.productId === productId);
          const productWithValue = allVariantsForProduct.filter(v => v[optionField] === value);
          const productWithoutValue = allVariantsForProduct.filter(v => v[optionField] !== value);

          if (productWithValue.length > 0 && productWithoutValue.length > 0) {
            productWithValue.forEach(variantWith => {
              let bestMatch = null;
              let bestScore = -Infinity;
              
              productWithoutValue.forEach(variantWithout => {
                let similarity = 0;
                for (let i = 1; i <= 3; i++) {
                  const optField = `option${i}`;
                  if (optField !== optionField && variantWith[optField] === variantWithout[optField]) {
                    similarity++;
                  }
                }
                
                const priceDiff = Math.abs(variantWith.price - variantWithout.price);
                const score = (similarity * 1000) - priceDiff;
                
                if (score > bestScore) {
                  bestScore = score;
                  bestMatch = variantWithout;
                }
              });
              
              if (bestMatch) {
                const priceDifference = variantWith.price - bestMatch.price;
                allPriceDifferences.push(priceDifference);
              }
            });

            const avgPriceWith = productWithValue.reduce((sum, v) => sum + v.price, 0) / productWithValue.length;
            const avgPriceWithout = productWithoutValue.reduce((sum, v) => sum + v.price, 0) / productWithoutValue.length;
            const avgPriceDifference = avgPriceWith - avgPriceWithout;
            
            if (Math.abs(avgPriceDifference) > 0.01) {
              const productTitle = productWithValue[0].productTitle || 'Desconhecido';
              productComparisons.push({
                productId: productId,
                productTitle: productTitle,
                priceDifference: avgPriceDifference,
                avgPriceWith: avgPriceWith,
                avgPriceWithout: avgPriceWithout
              });
            }
          }
        });

        let finalExtraPrice = 0;
        let analysisResult = 'Sem diferença significativa de preço';

        if (allPriceDifferences.length > 0) {
          const positiveDifferences = allPriceDifferences.filter(diff => diff > 0.01);
          
          if (positiveDifferences.length > 0) {
            const sortedDifferences = positiveDifferences.sort((a, b) => a - b);
            const medianIndex = Math.floor(sortedDifferences.length / 2);
            
            if (sortedDifferences.length % 2 === 0) {
              finalExtraPrice = (sortedDifferences[medianIndex - 1] + sortedDifferences[medianIndex]) / 2;
            } else {
              finalExtraPrice = sortedDifferences[medianIndex];
            }
            
            finalExtraPrice = Math.round(finalExtraPrice * 100) / 100;
            analysisResult = `Preço extra detectado em ${positiveDifferences.length} produto(s)`;
          }
        }

        const prices = variantsWithThisValue.map(v => v.price);
        
        optionData.priceAnalysis[value] = {
          averagePrice: Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100,
          minPrice: Math.round(Math.min(...prices) * 100) / 100,
          maxPrice: Math.round(Math.max(...prices) * 100) / 100,
          extraPrice: finalExtraPrice,
          variantCount: variantsWithThisValue.length,
          variantDetails: productComparisons.slice(0, 3),
          hasSignificantExtra: finalExtraPrice > 0.01,
          analysis: analysisResult,
          productComparisonsCount: productComparisons.length,
          testedProductsCount: productIdsWithCurrentValue.length
        };
      });
      
      const valuesWithExtra = Object.entries(optionData.priceAnalysis)
        .filter(([, data]) => data.hasSignificantExtra)
        .map(([value]) => value);
        
      console.log(`\n📋 RESUMO da Opção "${optionName}":`);
      console.log(`   - ${valuesWithExtra.length}/${optionData.originalOrder.length} valores com preço extra detectado`);
      if (valuesWithExtra.length > 0) {
        console.log(`   - Valores com preço extra: ${valuesWithExtra.join(', ')}`);
      }
    });

    const finalAnalysis = {
      optionsUsed,
      allVariants,
      totalVariants: allVariants.length,
      productsAnalyzed: productsToAnalyze.length,
      analysisDate: new Date().toISOString(),
      debugInfo: {
        productsWithVariants,
        productsWithOptions,
        totalVariantsProcessed,
        optionsFound: Object.keys(optionsUsed)
      }
    };

    console.log('\n✅ ANÁLISE COMPLETA FINALIZADA:');
    console.log(`   - ${finalAnalysis.totalVariants} variants com preço > 0 analisadas`);
    console.log(`   - ${finalAnalysis.productsAnalyzed} produtos processados`);
    console.log(`   - ${Object.keys(finalAnalysis.optionsUsed).length} opções únicas encontradas`);
    
    setAnalysis(finalAnalysis);
    setIsAnalyzing(false);
  };

  const createStagedUpload = async (fileContent, connection) => {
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
          filename: `temp-upload-${Date.now()}.csv`,
          mimeType: "text/csv",
          httpMethod: "POST"
        }]
      };

      const graphqlUrl = `https://${cleanStore}.myshopify.com/admin/api/2023-10/graphql.json`;
      const proxyUrl = `https://lucky-mouse-e115.somosagenciainfinity.workers.dev?url=${encodeURIComponent(graphqlUrl)}`;

      const response = await makeRequest(proxyUrl, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': connection.access_token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query: mutation, variables })
      });

      const result = response;

      if (result.errors || result.data?.stagedUploadsCreate?.userErrors?.length > 0) {
        console.error('❌ Erro no staged upload GraphQL request:', result);
        return null;
      }

      const stagedTarget = result.data?.stagedUploadsCreate?.stagedTargets?.[0];
      if (!stagedTarget) {
        console.error('❌ Nenhum staged target recebido.');
        return null;
      }

      const uploadFormData = new FormData();
      stagedTarget.parameters.forEach(param => {
        uploadFormData.append(param.name, param.value);
      });
      uploadFormData.append('file', new Blob([fileContent], { type: variables.input[0].mimeType }), variables.input[0].filename);

      console.log('📤 Enviando arquivo para staged upload URL...');
      const uploadResponse = await fetch(stagedTarget.url, {
        method: 'POST',
        body: uploadFormData
      });

      if (uploadResponse.ok) {
        console.log('✅ Arquivo enviado para staged upload com sucesso.');
        return stagedTarget.resourceUrl;
      } else {
        console.error('❌ Falha no upload do arquivo para staged URL:', uploadResponse.status, uploadResponse.statusText, await uploadResponse.text());
        return null;
      }

    } catch (error) {
      console.error('❌ Erro em createStagedUpload:', error);
      return null;
    }
  };

  const handleVariantSubmit = async (submitData) => {
    if (!connection) return;

    setIsProcessing(true);
    const opId = 'op-' + Date.now() + Math.random().toString(36).substr(2, 9);
    let productsToUpdate = allProducts.filter(p => p.options && p.options.length > 0);

    const op = await BulkOperation.create({
      operation_id: opId,
      operation_type: 'variant_management',
      status: 'processing',
      progress: { total: productsToUpdate.length, processed: 0, updated: 0, failed: 0, unchanged: 0 },
      settings: submitData,
      start_time: new Date().toISOString()
    });

    setOperation(op);
    setShowProgress(true);

    processVariantsRealTime(op.id, productsToUpdate, submitData, connection);
  };

  const processVariantsRealTime = async (operationId, productsToUpdate, submitData, conn) => {
    let currentProgress = {
      total: productsToUpdate.length,
      processed: 0,
      updated: 0,
      failed: 0,
      unchanged: 0
    };
    let detailedResults = [];

    try {
      console.log('🔄 Iniciando processamento em tempo real...');

      currentProgress.total = productsToUpdate.length;
      await BulkOperation.update(operationId, { progress: currentProgress });

      for (const originalProduct of productsToUpdate) {
        console.log(`🔄 Processando produto: ${originalProduct.title}`);

        try {
          const updatedProduct = applyAllChangesToProduct(originalProduct, submitData);

          const validationErrors = validateProductData(originalProduct, updatedProduct);
          if (validationErrors.length > 0) {
            throw new Error(`Validação falhou: ${validationErrors.join('; ')}`);
          }

          const hasRealChanges = JSON.stringify(originalProduct.options) !== JSON.stringify(updatedProduct.options) ||
                                JSON.stringify(originalProduct.variants) !== JSON.stringify(updatedProduct.variants);

          if (!hasRealChanges) {
            console.log(`⚪ Produto '${originalProduct.title}' não tem mudanças reais - pulando`);
            currentProgress.unchanged++;
            currentProgress.processed++;
            
            detailedResults.push({
              product_id: originalProduct.id.toString(),
              status: 'unchanged',
              message: 'Nenhuma alteração detectada.'
            });
            
            await BulkOperation.update(operationId, {
              progress: currentProgress,
              results: detailedResults
            });
            continue;
          }

          const payload = buildValidatedPayload(originalProduct, updatedProduct);
          
          console.log(`📋 DEBUG PAYLOAD para "${originalProduct.title}":`, {
            productId: payload.product.id,
            optionsCount: payload.product.options?.length || 0,
            variantsCount: payload.product.variants?.length || 0,
            sampleOption: payload.product.options?.[0],
            sampleVariant: payload.product.variants?.[0]
          });

          const cleanStore = conn.store_name.replace('.myshopify.com', '');
          const updateUrl = `https://${cleanStore}.myshopify.com/admin/api/2023-10/products/${originalProduct.id}.json`;
          const proxyUrl = `https://lucky-mouse-e115.somosagenciainfinity.workers.dev?url=${encodeURIComponent(updateUrl)}`;

          const response = await makeRequest(proxyUrl, {
            method: 'PUT',
            headers: {
              'X-Shopify-Access-Token': conn.access_token,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
          });

          if (response && response.product) {
            currentProgress.updated++;
            detailedResults.push({
              product_id: originalProduct.id.toString(),
              status: 'updated',
              message: `Produto atualizado: ${payload.product.options?.length || 0} opções, ${payload.product.variants?.length || 0} variantes`
            });
            console.log(`✅ Produto '${originalProduct.title}' atualizado com sucesso.`);
          } else {
            currentProgress.failed++;
            const errorMessage = response?.errors ? JSON.stringify(response.errors) : 'Resposta vazia da API';
            detailedResults.push({
              product_id: originalProduct.id.toString(),
              status: 'failed',
              message: `Falha na API: ${errorMessage}`
            });
            console.error(`❌ Falha ao atualizar '${originalProduct.title}'. Resposta:`, response);
          }

        } catch (innerError) {
          currentProgress.failed++;
          
          if (innerError.message.includes('HTTP 422')) {
            console.error(`🚨 ERRO 422 DETALHADO para "${originalProduct.title}":`);
            console.error('📋 Original Product:', {
              id: originalProduct.id,
              title: originalProduct.title,
              options: originalProduct.options,
              variantsCount: originalProduct.variants?.length || 0,
              firstVariant: originalProduct.variants?.[0]
            });
            
            const updatedProduct = applyAllChangesToProduct(originalProduct, submitData);
            console.error('📋 Updated Product:', {
              options: updatedProduct.options,
              variantsCount: updatedProduct.variants?.length || 0,
              firstVariant: updatedProduct.variants?.[0]
            });
          }
          
          detailedResults.push({
            product_id: originalProduct.id.toString(),
            status: 'failed',
            message: `Erro: ${innerError.message}`
          });
          console.error(`❌ Erro ao processar '${originalProduct.title}':`, innerError.message);
        }

        currentProgress.processed++;

        await BulkOperation.update(operationId, {
          progress: currentProgress,
          results: detailedResults
        });

        await new Promise(resolve => setTimeout(resolve, 1500));
      }

      let finalStatus = 'completed';
      if (currentProgress.updated === 0 && currentProgress.failed > 0) {
        finalStatus = 'failed';
      } else if (currentProgress.updated > 0 && currentProgress.failed > 0) {
        finalStatus = 'partially_completed';
      }

      await BulkOperation.update(operationId, {
        status: finalStatus,
        end_time: new Date().toISOString(),
        progress: currentProgress,
        results: detailedResults
      });

      console.log(`✅ Processamento concluído: ${currentProgress.updated} sucesso, ${currentProgress.failed} falhas, ${currentProgress.unchanged} inalterados`);

    } catch (error) {
      console.error('❌ Erro no processamento geral:', error);

      await BulkOperation.update(operationId, {
        status: 'failed',
        end_time: new Date().toISOString(),
        progress: {
          ...currentProgress,
          processed: currentProgress.total,
          failed: currentProgress.total - currentProgress.updated - currentProgress.unchanged
        },
        results: [{
          product_id: 'system',
          status: 'failed',
          message: `Erro geral: ${error.message}`
        }]
      });
    }

    setIsProcessing(false);
  };

  const validateProductData = (originalProduct, updatedProduct) => {
    const errors = [];

    if (!originalProduct.id || isNaN(parseInt(originalProduct.id))) {
      errors.push('Produto original sem ID válido');
      return errors;
    }

    if (!updatedProduct.options || updatedProduct.options.length === 0) {
      errors.push('Produto deve ter pelo menos uma opção');
    } else {
      updatedProduct.options.forEach((option, index) => {
        if (!option.name || typeof option.name !== 'string' || option.name.trim() === '') {
          errors.push(`Opção ${index + 1} tem nome inválido: "${option.name}"`);
        }
        if (!option.values || !Array.isArray(option.values) || option.values.length === 0) {
          errors.push(`Opção "${option.name}" não tem valores válidos`);
        } else {
          option.values.forEach((value, vIndex) => {
            if (!value || typeof value !== 'string' || value.trim() === '') {
              errors.push(`Opção "${option.name}" tem valor inválido no índice ${vIndex}: "${value}"`);
            }
          });
        }
      });
    }

    if (!updatedProduct.variants || updatedProduct.variants.length === 0) {
      errors.push('Produto deve ter pelo menos uma variante');
    } else {
      updatedProduct.variants.forEach((variant, index) => {
        const price = parseFloat(variant.price);
        if (isNaN(price) || price < 0) {
          errors.push(`Variante ${index + 1} tem preço inválido: "${variant.price}"`);
        }

        if (variant.compare_at_price) {
          const comparePrice = parseFloat(variant.compare_at_price);
          if (isNaN(comparePrice) || comparePrice < 0) {
            errors.push(`Variante ${index + 1} tem compare_at_price inválido: "${variant.compare_at_price}"`);
          }
        }

        const invQty = parseInt(variant.inventory_quantity);
        if (isNaN(invQty) || invQty < 0) {
          errors.push(`Variante ${index + 1} tem inventory_quantity inválido: "${variant.inventory_quantity}"`);
        }

        const weight = parseFloat(variant.weight || variant.grams || 0);
        if (isNaN(weight) || weight < 0) {
          errors.push(`Variante ${index + 1} tem weight inválido: "${variant.weight || variant.grams}"`);
        }
      });
    }

    return errors;
  };

  const buildValidatedPayload = (originalProduct, updatedProduct) => {
    const payload = {
      product: {
        id: parseInt(originalProduct.id),
        options: updatedProduct.options.map((opt, index) => {
          const originalOption = originalProduct.options[index];
          
          const optionPayload = {
            name: String(opt.name).trim(),
            position: index + 1,
            values: opt.values.filter(v => v && String(v).trim()).map(v => String(v).trim())
          };

          if (originalOption?.id && !isNaN(parseInt(originalOption.id))) {
            optionPayload.id = parseInt(originalOption.id);
          }

          return optionPayload;
        }),
        variants: updatedProduct.variants.map(variant => {
          const originalVariant = originalProduct.variants?.find(ov => 
            ov.option1 === variant.option1 && 
            ov.option2 === variant.option2 && 
            ov.option3 === variant.option3
          );

          const variantPayload = {
            option1: variant.option1 ? String(variant.option1).trim() : null,
            option2: variant.option2 ? String(variant.option2).trim() : null,
            option3: variant.option3 ? String(variant.option3).trim() : null,
            price: parseFloat(variant.price || 0).toFixed(2),
            sku: variant.sku ? String(variant.sku).trim() : "",
            inventory_quantity: Math.max(0, parseInt(variant.inventory_quantity || 0)),
            inventory_management: "shopify",
            inventory_policy: "continue",
            fulfillment_service: "manual",
            requires_shipping: Boolean(variant.requires_shipping !== false),
            taxable: Boolean(variant.taxable !== false),
            weight: Math.max(0, parseFloat(variant.weight || variant.grams || 0)),
            weight_unit: "kg"
          };

          if (variant.compare_at_price && parseFloat(variant.compare_at_price) > 0) {
            variantPayload.compare_at_price = parseFloat(variant.compare_at_price).toFixed(2);
          }

          if (variant.barcode && String(variant.barcode).trim()) {
            variantPayload.barcode = String(variant.barcode).trim();
          }

          if (originalVariant?.id && !isNaN(parseInt(originalVariant.id))) {
            variantPayload.id = parseInt(originalVariant.id);
          }

          return variantPayload;
        })
      }
    };

    return payload;
  };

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
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Gerenciamento de Variantes
            </h1>
            <p className="text-gray-400 text-lg">
              Otimize e padronize as variantes dos seus produtos em toda a loja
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

  if (currentStep === 1) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Gerenciamento de Variantes
            </h1>
            <p className="text-gray-400 text-lg">
              Otimize e padronize as variantes dos seus produtos
            </p>
          </div>

          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="py-16 px-8">
              <div className="max-w-4xl mx-auto space-y-12">
                <div className="text-center space-y-4">
                  <div className="flex justify-center">
                    <div className="p-6 bg-orange-600/20 rounded-full">
                      <Wand2 className="w-16 h-16 text-orange-400" />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h2 className="text-3xl font-bold text-white">Escolha o método de análise</h2>
                    <p className="text-gray-400 text-lg max-w-2xl mx-auto leading-relaxed">
                      Selecione quais produtos deseja analisar para otimizar as variantes
                    </p>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12">
                  <div className="flex flex-col items-center text-center space-y-3">
                    <Badge className="bg-orange-900 text-orange-300 w-8 h-8 rounded-full flex items-center justify-center text-lg font-bold">1</Badge>
                    <div>
                      <p className="text-white font-semibold text-lg">Escolher método</p>
                      <p className="text-gray-400 text-sm">Selecione o escopo</p>
                    </div>
                  </div>

                  <ArrowRight className="w-5 h-5 text-gray-400 hidden md:block" />

                  <div className="flex flex-col items-center text-center space-y-3 opacity-50">
                    <Badge className="bg-gray-700 text-gray-400 w-8 h-8 rounded-full flex items-center justify-center text-lg font-bold">2</Badge>
                    <div>
                      <p className="text-gray-400 font-semibold text-lg">Configurar</p>
                      <p className="text-gray-500 text-sm">Se necessário</p>
                    </div>
                  </div>

                  <ArrowRight className="w-5 h-5 text-gray-400 hidden md:block opacity-50" />

                  <div className="flex flex-col items-center text-center space-y-3 opacity-50">
                    <Badge className="bg-gray-700 text-gray-400 w-8 h-8 rounded-full flex items-center justify-center text-lg font-bold">3</Badge>
                    <div>
                      <p className="text-gray-400 font-semibold text-lg">Analisar</p>
                      <p className="text-gray-500 text-sm">Processar dados</p>
                    </div>
                  </div>
                </div>

                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-xl font-bold text-white flex items-center gap-2">
                      <Wand2 className="w-5 h-5 text-orange-400" />
                      Métodos de Análise
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Button
                        onClick={() => handleMethodSelection('all')}
                        className="bg-red-600 hover:bg-red-700 h-auto p-4 flex-col gap-2"
                      >
                        <Users className="w-6 h-6 md:w-8 md:h-8" />
                        <div className="text-center">
                          <div className="font-semibold text-sm md:text-lg leading-tight">TODOS</div>
                          <div className="text-xs md:text-sm opacity-80 leading-tight">Toda a loja</div>
                        </div>
                      </Button>

                      <Button
                        onClick={() => handleMethodSelection('selected')}
                        className="bg-orange-600 hover:bg-orange-700 h-auto px-6 py-4 flex-col gap-2"
                      >
                        <Target className="w-6 h-6 md:w-8 md:h-8" />
                        <div className="text-center">
                          <div className="font-semibold text-sm md:text-lg leading-tight">SELECIONADOS</div>
                          <div className="text-xs md:text-sm opacity-80 leading-tight">Produtos específicos</div>
                        </div>
                      </Button>

                      <Button
                        onClick={() => handleMethodSelection('collection')}
                        className="bg-blue-600 hover:bg-blue-700 h-auto p-4 flex-col gap-2"
                      >
                        <List className="w-6 h-6 md:w-8 md:h-8" />
                        <div className="text-center">
                          <div className="font-semibold text-sm md:text-lg leading-tight">COLEÇÃO</div>
                          <div className="text-xs md:text-sm opacity-80 leading-tight">Por coleção</div>
                        </div>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (currentStep === 2 && (analysisMethod === 'selected' || analysisMethod === 'collection')) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Gerenciamento de Variantes
            </h1>
            <p className="text-gray-400 text-lg">
              {analysisMethod === 'selected' ? 'Selecione os produtos para análise' : 'Escolha uma coleção para análise'}
            </p>
          </div>

          <Card className="bg-gray-900 border-gray-800 text-center py-12">
            <div className="space-y-6">
              {analysisMethod === 'selected' ? (
                <div>
                  <Target className="w-16 h-16 mx-auto mb-4 text-orange-400" />
                  <h3 className="text-2xl font-bold text-white mb-4">Seleção de Produtos Específicos</h3>
                  <p className="text-gray-400 mb-6">
                    {selectedProducts.length > 0 ? (
                      `${selectedProducts.length} produtos selecionados e prontos para análise.`
                    ) : (
                      "Para selecionar produtos específicos, vá para a página de Produtos e marque os desejados."
                    )}
                  </p>
                  <div className="flex gap-4 justify-center">
                    <Button
                      onClick={() => {
                        setCurrentStep(1);
                        setAnalysisMethod(null);
                        setEmptyCollectionMessage("");
                      }}
                      variant="outline"
                      className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 hover:border-gray-500 hover:text-white"
                    >
                      Voltar
                    </Button>
                    {selectedProducts.length > 0 ? (
                      <Button
                        onClick={() => handleAnalyzeVariants()}
                        className="bg-orange-600 hover:bg-orange-700"
                      >
                        Analisar {selectedProducts.length} Produtos
                      </Button>
                    ) : (
                      <Button onClick={() => navigate('/Products')} className="bg-orange-600 hover:bg-orange-700">
                        <ShoppingBag className="w-4 h-4 mr-2" />
                        Ir para Produtos
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <List className="w-16 h-16 mx-auto mb-4 text-blue-400" />
                  <h3 className="text-2xl font-bold text-white mb-4">Seleção de Coleção</h3>
                  <p className="text-gray-400 mb-6">
                    Escolha uma coleção para analisar as variantes de todos os seus produtos.
                  </p>
                  {allCollections.length > 0 ? (
                    <div className="max-w-md mx-auto space-y-4">
                      <select
                        value={selectedCollection || ""}
                        onChange={(e) => {
                          setSelectedCollection(e.target.value);
                          setEmptyCollectionMessage("");
                        }}
                        className="w-full p-3 bg-gray-800 border border-gray-600 text-white rounded"
                      >
                        <option value="">Selecione uma coleção...</option>
                        {allCollections.map(collection => (
                          <option key={collection.id} value={collection.id}>
                            {collection.title}
                          </option>
                        ))}
                      </select>
                      <div className="flex gap-4 justify-center">
                        <Button
                          onClick={() => {
                            setCurrentStep(1);
                            setAnalysisMethod(null);
                            setSelectedCollection(null);
                            setEmptyCollectionMessage("");
                          }}
                          variant="outline"
                          className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 hover:border-gray-500 hover:text-white"
                        >
                          Voltar
                        </Button>
                        <Button
                          onClick={() => checkCollectionProducts() && handleAnalyzeVariants()}
                          disabled={!selectedCollection}
                          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                        >
                          Analisar Coleção
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-gray-400">Nenhuma coleção encontrada. Por favor, verifique se há coleções na sua loja ou reconecte na aba Conexão.</p>
                      <Button onClick={() => navigate('/Connection')} className="bg-orange-600 hover:bg-orange-700">
                        Ir para Conexão
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>

          {emptyCollectionMessage && (
            <Card
              ref={emptyCollectionRef}
              className="bg-yellow-900/20 border-yellow-600/50"
            >
              <CardContent className="py-6">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-6 h-6 text-yellow-400" />
                  <div>
                    <h3 className="text-yellow-300 font-semibold">Coleção sem produtos</h3>
                    <p className="text-yellow-200/80">{emptyCollectionMessage}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  if (currentStep === 3 && isAnalyzing) {
    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Gerenciamento de Variantes
            </h1>
            <p className="text-gray-400 text-lg">Analisando variantes...</p>
          </div>
          <LoadingProgress progress={loadingProgress} message="Analisando variantes dos produtos..." />
        </div>
      </div>
    );
  }

  if (analysis) {
    const analyzedScopeText = analysisMethod === 'all'
      ? 'Todos os produtos'
      : analysisMethod === 'selected'
        ? `Produtos selecionados (${selectedProducts.length} itens)`
        : `Produtos da coleção "${allCollections.find(c => String(c.id) === String(selectedCollection))?.title || 'desconhecida'}"`;

    return (
      <div className="min-h-screen bg-black text-white">
        <div className="max-w-7xl mx-auto p-6 space-y-8">
          <div className="flex justify-between items-center">
            <div className="space-y-2">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                Gerenciamento de Variantes
              </h1>
              <p className="text-gray-400 text-lg">
                Análise completa - {analyzedScopeText}
              </p>
            </div>

            <Button
              onClick={() => {
                setCurrentStep(1);
                setAnalysis(null);
                setAnalysisMethod(null);
                setSelectedCollection(null);
                setSelectedProducts([]);
                setEmptyCollectionMessage("");
              }}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              Nova Análise
            </Button>
          </div>

          <Tabs defaultValue="management" className="w-full">
            <TabsContent value="management">
              <VariantManagementForm
                analysis={analysis}
                onSubmit={handleVariantSubmit}
                isLoading={isProcessing}
              />
            </TabsContent>
          </Tabs>

          {showProgress && operation && (
            <BulkProgressModal operation={operation} isOpen={showProgress} onClose={() => setShowProgress(false)} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      <p className="text-gray-400">Preparando interface...</p>
    </div>
  );
}