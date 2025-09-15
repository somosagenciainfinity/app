import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Type,
  Save,
  Wand2,
  Info,
  CheckCircle,
  HelpCircle,
  Lightbulb,
  Loader2,
  X,
  Check,
  Trash2
} from "lucide-react";

// Pop-up unificado para Alt-Text
const AltTextProgressModal = ({ operation, isOpen, onClose }) => {
  if (!isOpen || !operation) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            {operation.status === "completed" ? (
              <Check className="w-6 h-6 text-green-400" />
            ) : (
              <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
            )}
            Aplicando Alt-Text
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {operation.progress?.processed || 0} de {operation.progress?.total || 0} processadas
              </span>
              <Badge className="bg-blue-900/30 text-blue-300">
                Sistema Inteligente
              </Badge>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-blue-500 h-3 rounded-full transition-all"
                style={{
                  width: `${operation.progress?.total > 0 ?
                    (operation.progress.processed / operation.progress.total) * 100 : 0}%`
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">{operation.progress?.successful || 0}</div>
              <div className="text-xs text-gray-400">Atualizados</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-red-400">{operation.progress?.failed || 0}</div>
              <div className="text-xs text-gray-400">Falhas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-gray-400">{operation.progress?.unchanged || 0}</div>
              <div className="text-xs text-gray-400">Inalterados</div>
            </div>
          </div>
          {operation.status === "completed" && (
            <div className="p-4 bg-green-900/20 rounded-lg border border-green-600/30">
              <p className="text-green-300 font-medium">✅ Alt-Text aplicado com sucesso!</p>
              <p className="text-green-200 text-sm mt-1">Todas as alterações foram sincronizadas com sua loja Shopify.</p>
            </div>
          )}
          <div className="flex justify-end">
            <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white">
              {operation.status === "completed" ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Pop-up estilizado substituindo avisos
const StyledAlert = ({ isOpen, onClose, title, message, type = "info" }) => {
  if (!isOpen) return null;
  const getIcon = () => {
    switch (type) {
      case "success": return <Check className="w-8 h-8 text-green-400" />;
      case "warning": return <HelpCircle className="w-8 h-8 text-yellow-400" />;
      case "error": return <X className="w-8 h-8 text-red-400" />;
      default: return <Info className="w-8 h-8 text-blue-400" />;
    }
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-md">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4 mb-6">
            {getIcon()}
            <div className="flex-1">
              <h3 className="text-white text-lg font-semibold mb-2">{title}</h3>
              <p className="text-gray-300 text-sm leading-relaxed">{message}</p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={onClose} className="bg-orange-600 hover:bg-orange-700 text-white">Entendido</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function AltTextSEOTab({ images, allProducts, connection, onOperationStart }) {
  const [altTextTemplate, setAltTextTemplate] = useState("{{ product.title }} em {{ variant.value1 }} {{ variant.value2 }}");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [currentOperation, setCurrentOperation] = useState(null);
  // REMOVIDO: successMessage e showSuccess (card de sucesso removido)

  // Removido: enrichedImages e isLoadingFreshData, e o useEffect associado.
  // O componente agora usa diretamente o prop 'images' que já deve conter o 'alt' correto.

  const availableVariables = [
    { key: "{{ product.title }}", description: "Título do produto", example: "Camiseta Básica" },
    { key: "{{ product.handle }}", description: "Handle do produto", example: "camiseta-basica" },
    { key: "{{ product.vendor }}", description: "Marca/Fornecedor", example: "Minha Marca" },
    { key: "{{ product.type }}", description: "Tipo do produto", example: "Roupas" },
    { key: "{{ variant.name1 }}", description: "Nome da 1ª variante", example: "Cor" },
    { key: "{{ variant.name2 }}", description: "Nome da 2ª variante", example: "Tamanho" },
    { key: "{{ variant.name3 }}", description: "Nome da 3ª variante", example: "Material" },
    { key: "{{ variant.value1 }}", description: "Valor da 1ª variante", example: "Azul" },
    { key: "{{ variant.value2 }}", description: "Valor da 2ª variante", example: "P" },
    { key: "{{ variant.value3 }}", description: "Valor da 3ª variante", example: "Algodão" },
    { key: "{{ image.position }}", description: "Posição da imagem", example: "1" }
  ];

  const ensureProductsAreLoaded = () => {
    if (window.allShopifyProducts && window.allShopifyProducts.length > 0) return window.allShopifyProducts;
    try {
      const cachedProducts = localStorage.getItem('shopify_all_products');
      if (cachedProducts) {
        const products = JSON.parse(cachedProducts);
        window.allShopifyProducts = products;
        return products;
      }
    } catch (error) { console.error('Erro ao carregar do cache:', error); }
    if (allProducts && allProducts.length > 0) return allProducts;
    return [];
  };

  // ✅ FUNÇÃO MELHORADA PARA VERIFICAR SE REALMENTE TEM ALT-TEXT
  const hasRealAltText = (image) => {
    // ✅ VERIFICAR SE NÃO TEM ALT-TEXT
    if (!image.alt || image.alt.trim() === '') {
      return false;
    }
    
    // ✅ VERIFICAR SE O ALT-TEXT É IGUAL AO TÍTULO DO PRODUTO (fallback automático)
    const altText = image.alt.trim().toLowerCase();
    const productTitle = (image.product_title || '').trim().toLowerCase();
    
    if (altText === productTitle) {
      // Se for igual ao título do produto, pode ser um fallback automático do Shopify
      console.log(`⚠️ Alt-text suspeito (igual ao título): "${image.alt}" para produto "${image.product_title}"`);
      return false; // Considerar como sem alt-text real
    }
    
    // ✅ TEM ALT-TEXT REAL E ÚNICO
    return true;
  };

  const findVariantData = (image, product) => {
    const emptyResult = { name1: '', name2: '', name3: '', value1: '', value2: '', value3: '' };
    if (!product || !image || !product.variants || product.variants.length === 0 || !product.options || product.options.length === 0) return emptyResult;
    let targetVariant = null;
    if (image.variant_associations && image.variant_associations.length > 0) {
      const associatedVariantObject = image.variant_associations.find(v => v.image_id === image.id);
      if (associatedVariantObject) targetVariant = associatedVariantObject;
    }
    if (!targetVariant && image.variant_ids && image.variant_ids.length > 0) targetVariant = product.variants.find(v => v.id === image.variant_ids[0]);
    if (!targetVariant) targetVariant = product.variants[0];
    if (!targetVariant) return emptyResult;
    return {
      name1: product.options[0]?.name || '', name2: product.options[1]?.name || '', name3: product.options[2]?.name || '',
      value1: targetVariant.option1 || '', value2: targetVariant.option2 || '', value3: targetVariant.option3 || ''
    };
  };

  const generatePreview = (image) => {
    const completeProducts = ensureProductsAreLoaded();
    const product = completeProducts.find(p => p.id === image.product_id);
    let preview = altTextTemplate;
    const productTitle = product?.title || image.product_title || "";
    const productHandle = product?.handle || image.product_handle || "";
    const productVendor = product?.vendor || image.product_vendor || "";
    const productType = product?.product_type || product?.type || image.product_type || "";
    const imagePosition = image.position || image.order || 1;
    const variantData = findVariantData(image, product);
    preview = preview.replace(/\{\{\s*product\.title\s*\}\}/g, productTitle);
    preview = preview.replace(/\{\{\s*product\.handle\s*\}\}/g, productHandle);
    preview = preview.replace(/\{\{\s*product\.vendor\s*\}\}/g, productVendor);
    preview = preview.replace(/\{\{\s*product\.type\s*\}\}/g, productType);
    preview = preview.replace(/\{\{\s*image\.position\s*\}\}/g, imagePosition.toString());
    preview = preview.replace(/\{\{\s*variant\.name1\s*\}\}/g, variantData.name1);
    preview = preview.replace(/\{\{\s*variant\.name2\s*\}\}/g, variantData.name2);
    preview = preview.replace(/\{\{\s*variant\.name3\s*\}\}/g, variantData.name3);
    preview = preview.replace(/\{\{\s*variant\.value1\s*\}\}/g, variantData.value1);
    preview = preview.replace(/\{\{\s*variant\.value2\s*\}\}/g, variantData.value2);
    preview = preview.replace(/\{\{\s*variant\.value3\s*\}\}/g, variantData.value3);
    return preview.trim().replace(/\s+/g, ' ').replace(/^\s*-\s*|\s*-\s*$/g, '').replace(/\s*-\s*-\s*/g, ' - ').replace(/\s*,\s*,\s*/g, ', ').replace(/\s+,/g, ',').replace(/,\s*$/g, '');
  };

  const handleApplyAltText = async () => {
    if (images.length === 0) {
      setAlertConfig({ title: "Nenhuma Imagem Selecionada", message: "Nenhuma imagem foi selecionada pelos filtros. Ajuste os filtros e tente novamente.", type: "warning" });
      setShowAlert(true);
      return;
    }
    setIsProcessing(true);
    const operation = { id: `alt-text-${Date.now()}`, type: "Aplicação de Alt-Text", status: "processing", progress: { total: images.length, processed: 0, successful: 0, failed: 0, unchanged: 0 } };
    setCurrentOperation(operation);
    setShowProgressModal(true);
    try {
      const results = []; let successfulCount = 0; let failedCount = 0;
      const completeProducts = ensureProductsAreLoaded();
      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        try {
          const product = completeProducts.find(p => p.id === image.product_id);
          const altText = generatePreview(image);
          const cleanStore = connection.store_name.replace('.myshopify.com', '');
          const updateUrl = `https://${cleanStore}.myshopify.com/admin/api/2024-04/products/${image.product_id}/images/${image.id}.json`;
          const proxyUrl = `https://lucky-mouse-e115.somosagenciainfinity.workers.dev?url=${encodeURIComponent(updateUrl)}`;
          const response = await fetch(proxyUrl, {
            method: 'PUT', headers: { 'X-Shopify-Access-Token': connection.access_token, 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: { id: parseInt(image.id), alt: altText } })
          });
          if (response.ok) {
            successfulCount++; results.push({ image_id: image.id, status: 'success', alt_text: altText });
          } else {
            const errorData = await response.json();
            throw new Error(`Erro HTTP ${response.status}: ${errorData.errors ? JSON.stringify(errorData.errors) : response.statusText}`);
          }
        } catch (error) {
          failedCount++; results.push({ image_id: image.id, status: 'failed', error: error.message });
          console.error(`❌ Erro ao aplicar alt-text na imagem ${image.id}:`, error);
        }
        operation.progress.processed = i + 1; operation.progress.successful = successfulCount; operation.progress.failed = failedCount;
        setCurrentOperation({ ...operation });
        if (onOperationStart) onOperationStart({ ...operation });
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      operation.status = "completed"; operation.results = results;
      setCurrentOperation({ ...operation });
      if (onOperationStart) onOperationStart({ ...operation });
      // REMOVIDO: setSuccessMessage e setShowSuccess
    } catch (error) {
      console.error('Erro geral na aplicação de alt-text:', error);
      operation.status = "failed"; setCurrentOperation({ ...operation });
      if (onOperationStart) onOperationStart({ ...operation });
      setAlertConfig({ title: "Erro na Aplicação", message: `Erro inesperado: ${error.message}`, type: "error" });
      setShowAlert(true);
    } finally { setIsProcessing(false); }
  };

  const insertVariable = (variable) => { setAltTextTemplate(prev => prev + " " + variable); };

  const presetTemplates = [
    { name: "Básico", template: "{{ product.title }}", description: "Apenas o título do produto", example: "Camiseta Básica" },
    { name: "Completo", template: "{{ product.title }} - {{ variant.value1 }} {{ variant.value2 }}", description: "Título + valores das variantes", example: "Camiseta Básica - Azul P" },
    { name: "SEO Otimizado", template: "{{ product.title }} {{ product.type }} - {{ product.vendor }}", description: "Inclui tipo e marca para SEO", example: "Camiseta Básica Roupas - Minha Marca" },
    { name: "Descritivo Premium", template: "{{ product.title }} {{ product.type }} em {{ variant.name1 }} {{ variant.value1 }} - Qualidade {{ product.vendor }}", description: "Template completo e descritivo", example: "Camiseta Básica Roupas em Cor Azul - Qualidade Minha Marca" }
  ];

  // Agora usando diretamente o prop 'images'
  // ✅ CONTADORES CORRIGIDOS USANDO A NOVA FUNÇÃO hasRealAltText
  const imagesWithoutAlt = images.filter(img => !hasRealAltText(img));
  const imagesWithAlt = images.filter(img => hasRealAltText(img));

  const stepIndicator = (step, title, isActive, isCompleted) => (
    <div className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${isActive ? "border-orange-500 bg-orange-500/10" : isCompleted ? "border-green-500 bg-green-500/10" : "border-gray-600 bg-gray-800"}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${isCompleted ? "bg-green-500 text-white" : isActive ? "bg-orange-500 text-white" : "bg-gray-600 text-gray-300"}`}>
        {isCompleted ? <CheckCircle className="w-4 h-4" /> : step}
      </div>
      <span className={`font-medium ${isActive ? "text-white" : "text-gray-300"}`}>{title}</span>
    </div>
  );

  // Removido: o bloco de carregamento de 'isLoadingFreshData'
  
  return (
    <div className="space-y-6">
      {/* Status Overview */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Type className="w-5 h-5 text-blue-400" />Status do Alt-Text (SEO)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-800 rounded-lg border border-gray-700">
              <div className="text-2xl font-bold text-white">{images.length}</div>
              <div className="text-gray-300 text-sm">Total de Imagens</div>
            </div>
            <div className="text-center p-4 bg-red-900/20 rounded-lg border border-red-600/30">
              <div className="text-2xl font-bold text-red-400">{imagesWithoutAlt.length}</div>
              <div className="text-red-300 text-sm">Sem Alt-Text</div>
            </div>
            <div className="text-center p-4 bg-green-900/20 rounded-lg border border-green-600/30">
              <div className="text-2xl font-bold text-green-400">{imagesWithAlt.length}</div>
              <div className="text-green-300 text-sm">Com Alt-Text</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Editor de Template */}
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-purple-400" />Editor de Template Alt-Text
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {stepIndicator(1, "Escolher Template", currentStep === 1, currentStep > 1)}
            {stepIndicator(2, "Personalizar", currentStep === 2, currentStep > 2)}
            {stepIndicator(3, "Aplicar", currentStep === 3, false)}
          </div>

          {currentStep === 1 && (
             <div className="space-y-4">
               <div className="flex items-center gap-2 mb-4"><Lightbulb className="w-5 h-5 text-yellow-400" /><h3 className="text-lg font-medium text-white">Templates Prontos</h3></div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {presetTemplates.map(preset => (
                   <button key={preset.name} onClick={() => { setAltTextTemplate(preset.template); setCurrentStep(2); }} className="p-4 text-left bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-600 hover:border-purple-500/50 transition-all">
                     <div className="font-medium text-white text-sm mb-2">{preset.name}</div>
                     <div className="text-xs text-gray-400 mb-3">{preset.description}</div>
                     <div className="text-xs text-purple-300 font-mono bg-gray-900 p-2 rounded">{preset.example}</div>
                   </button>
                 ))}
               </div>
               <Button onClick={() => setCurrentStep(2)} className="w-full bg-purple-600 hover:bg-purple-700">Continuar para Personalização</Button>
             </div>
           )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="flex justify-between items-center"><h3 className="text-lg font-medium text-white">Template Personalizado</h3><Button variant="outline" onClick={() => setCurrentStep(1)} size="sm">Voltar aos Templates</Button></div>
              <Textarea value={altTextTemplate} onChange={(e) => setAltTextTemplate(e.target.value)} placeholder="Digite seu template de alt-text..." className="bg-gray-800 border-gray-600 text-white min-h-20" rows={3}/>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-300 flex items-center gap-2"><HelpCircle className="w-4 h-4" />Variáveis Disponíveis</label>
                  {/* ✅ TEXTO E ÍCONE MAIS CLAROS (PRETO) */}
                  <Button variant="outline" size="sm" onClick={() => setAltTextTemplate('')} className="border-gray-500 text-black hover:bg-gray-200 hover:text-black bg-white"><Trash2 className="w-4 h-4 mr-2 text-black" />Limpar Template</Button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {availableVariables.map(variable => (
                    <button key={variable.key} onClick={() => insertVariable(variable.key)} className="text-left p-2 bg-gray-800 hover:bg-gray-700 rounded border border-gray-600 hover:border-purple-500/50 transition-all" title={`${variable.description} - Exemplo: ${variable.example}`}>
                      <code className="text-purple-400 text-xs font-mono">{variable.key}</code>
                    </button>
                  ))}
                </div>
              </div>
              <Button onClick={() => setCurrentStep(3)} className="w-full bg-purple-600 hover:bg-purple-700" disabled={!altTextTemplate.trim()}>Continuar para Aplicação</Button>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex justify-between items-center"><h3 className="text-lg font-medium text-white">Revisar e Aplicar</h3><Button variant="outline" onClick={() => setCurrentStep(2)} size="sm">Editar Template</Button></div>
              <div className="space-y-3">
                <label className="text-sm font-medium text-gray-300">Preview (primeiras 3 imagens)</label>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {images.slice(0, 3).map(image => {
                    const renderedText = generatePreview(image);
                    
                    // ✅ MOSTRAR CORRETAMENTE O STATUS DO ALT-TEXT
                    const hasAlt = hasRealAltText(image);
                    const currentAlt = hasAlt ? image.alt : "❌ Sem alt-text";
                    const altTextColor = hasAlt ? "text-gray-300 bg-gray-700" : "text-red-300 bg-red-900/20 border border-red-600/30";
                    
                    return (
                      <div key={image.id} className="p-4 bg-gray-800 rounded-lg border border-gray-600">
                        <div className="flex items-start gap-4">
                          <img src={image.url} alt="" className="w-16 h-16 object-cover rounded border border-gray-600 flex-shrink-0" />
                          <div className="flex-1 space-y-3">
                            <div className="font-medium text-white text-sm">{image.product_title}</div>
                            <div className="space-y-2">
                              <div>
                                <div className="text-xs text-gray-400 mb-1">
                                  Atual: {hasAlt ? '✅ Alt-text configurado' : '❌ Sem alt-text'}
                                </div>
                                <div className={`text-sm p-2 rounded ${altTextColor}`}>
                                  "{currentAlt}"
                                </div>
                                {/* REMOVIDO: aviso de alt-text automático */}
                              </div>
                              <div>
                                <div className="text-xs text-gray-400 mb-1">Novo (com template):</div>
                                <div className="text-sm p-2 rounded border text-green-300 bg-green-900/20 border-green-600/30">"{renderedText}"</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {currentStep === 3 && (
        <Card className="bg-gray-900 border-gray-700">
          <CardContent className="pt-6">
            <div className="flex justify-between items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2"><Badge className="bg-blue-900/30 text-blue-300 border border-blue-600/30">{images.length} imagens filtradas</Badge></div>
                <p className="text-sm text-gray-400">Aplicar template em todas as imagens selecionadas</p>
              </div>
              <Button onClick={handleApplyAltText} disabled={isProcessing || !altTextTemplate.trim() || images.length === 0} className="bg-blue-600 hover:bg-blue-700 text-white">
                {isProcessing ? (<Loader2 className="w-4 h-4 mr-2 animate-spin" />) : (<Save className="w-4 h-4 mr-2" />)}
                {isProcessing ? "Aplicando..." : `Aplicar Alt-Text a ${images.length} imagens`}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <AltTextProgressModal operation={currentOperation} isOpen={showProgressModal} onClose={() => setShowProgressModal(false)}/>
      <StyledAlert isOpen={showAlert} onClose={() => setShowAlert(false)} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type}/>
      {/* REMOVIDO: Card de sucesso (StyledAlert para showSuccess) */}
    </div>
  );
}