import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  FileType,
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

const RenameProgressModal = ({ operation, isOpen, onClose, onCancel }) => {
  if (!isOpen || !operation) return null;

  const progress = operation.progress || {};
  const processed = Number(progress.processed) || 0;
  const total = Number(progress.total) || 0;
  const percentage = total > 0 ? Math.round((processed / total) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            {operation.status === "completed" ? (
              <Check className="w-6 h-6 text-green-400" />
            ) : (
              <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
            )}
            Renomeando Arquivos
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {operation.progress?.processed || 0} de {operation.progress?.total || 0} processadas
              </span>
              <span className="text-2xl font-bold text-white">{percentage}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-emerald-500 h-3 rounded-full transition-all"
                style={{
                  width: `${percentage}%`
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">{operation.progress?.successful || 0}</div>
              <div className="text-xs text-gray-400">Renomeados</div>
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
              <p className="text-green-300 font-medium">✅ Renomeação concluída com sucesso!</p>
              <p className="text-green-200 text-sm mt-1">Todas as alterações foram sincronizadas com sua loja Shopify.</p>
            </div>
          )}
          <div className="flex justify-end gap-3">
            {operation.status === 'processing' && (
              <Button
                variant="outline"
                onClick={onCancel}
                className="border-gray-400 bg-white text-gray-900 hover:bg-red-600 hover:text-white hover:border-red-500"
              >
                Cancelar
              </Button>
            )}
            <Button onClick={onClose} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {operation.status === "completed" || operation.status === "cancelled" ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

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

const processImageAndGetBase64 = (imageUrl) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const dataUrl = canvas.toDataURL("image/png");
      const base64 = dataUrl.split(',')[1];
      resolve(base64);
    };
    img.onerror = (errorEvent) => {
      console.error("Erro do Canvas ao carregar imagem:", errorEvent);
      reject(new Error(`Falha ao carregar a imagem do URL: ${imageUrl}`));
    };
    img.src = `${imageUrl}&t=${new Date().getTime()}`;
  });
};

export default function RenameTab({ images, connection, onImageUpdate }) {
  const [renameTemplate, setRenameTemplate] = useState("{{ product.title }}-{{ image.position }}");
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [alertConfig, setAlertConfig] = useState({});
  const [currentOperation, setCurrentOperation] = useState(null);
  const progressIntervalRef = useRef(null);
  const operationCancelled = useRef(false);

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

  const generatePreview = (image) => {
    let preview = renameTemplate;
    preview = preview.replace(/\{\{\s*product\.title\s*\}\}/g, image.product_title || "");
    preview = preview.replace(/\{\{\s*product\.handle\s*\}\}/g, image.product_handle || "");
    preview = preview.replace(/\{\{\s*product\.vendor\s*\}\}/g, image.product_vendor || "");
    preview = preview.replace(/\{\{\s*product\.type\s*\}\}/g, image.product_type || "");
    preview = preview.replace(/\{\{\s*image\.position\s*\}\}/g, (image.position || 1).toString());
    const variant = image.variant_associations?.[0];
    if (variant) {
      preview = preview.replace(/\{\{\s*variant\.name1\s*\}\}/g, variant.option1_name || "");
      preview = preview.replace(/\{\{\s*variant\.name2\s*\}\}/g, variant.option2_name || "");
      preview = preview.replace(/\{\{\s*variant\.name3\s*\}\}/g, variant.option3_name || "");
      preview = preview.replace(/\{\{\s*variant\.value1\s*\}\}/g, variant.option1 || "");
      preview = preview.replace(/\{\{\s*variant\.value2\s*\}\}/g, variant.option2 || "");
      preview = preview.replace(/\{\{\s*variant\.value3\s*\}\}/g, variant.option3 || "");
    } else {
      preview = preview.replace(/\{\{\s*variant\.name[1-3]\s*\}\}/g, "");
      preview = preview.replace(/\{\{\s*variant\.value[1-3]\s*\}\}/g, "");
    }
    return preview.trim().replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-]/g, '').replace(/--+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  };

  const handleApplyRename = async () => {
    if (images.length === 0) {
      setAlertConfig({ title: "Nenhuma Imagem Selecionada", message: "Nenhuma imagem foi selecionada pelos filtros.", type: "warning" });
      setShowAlert(true);
      return;
    }

    operationCancelled.current = false;
    const CONCURRENCY_LIMIT = 4;

    setIsProcessing(true);
    const progressTracker = { processed: 0, successful: 0, failed: 0, unchanged: 0, total: images.length };
    const initialOperation = { id: `rename-${Date.now()}`, type: "Renomeação de Arquivos", status: "processing", progress: { ...progressTracker } };
    setCurrentOperation(initialOperation);
    setShowProgressModal(true);

    progressIntervalRef.current = setInterval(() => {
      setCurrentOperation(prevOp => ({ ...prevOp, progress: { ...progressTracker } }));
    }, 300);

    const imageGroups = images.reduce((acc, image) => {
      const productId = image.product_id;
      if (!acc[productId]) {
        acc[productId] = [];
      }
      acc[productId].push(image);
      return acc;
    }, {});

    const productQueue = Object.entries(imageGroups);
    const results = [];

    const processProductBatch = async (productImageArray) => {
      for (const image of productImageArray) {
        if (operationCancelled.current) break;

        try {
          const newFileName = generatePreview(image);
          const oldFileName = image.filename || `image-${image.id}`;

          if (`${newFileName}.png` === oldFileName) {
            progressTracker.unchanged++;
            results.push({ image_id: image.id, status: 'unchanged' });
          } else {
            const cleanBase64 = await processImageAndGetBase64(image.url);
            const workerUrl = 'https://lucky-mouse-e115.somosagenciainfinity.workers.dev/rename-image';
            const payload = {
              connection: { store_name: connection.store_name, access_token: connection.access_token },
              productId: image.product_id,
              imageId: image.id,
              newFilename: newFileName,
              position: image.position || 1,
              variantIds: image.variant_ids || [],
              attachment: cleanBase64,
            };
            const response = await fetch(workerUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            const responseData = await response.json();
            if (response.ok && responseData.success) {
              progressTracker.successful++;
              results.push({ image_id: image.id, status: 'success' });
              if (onImageUpdate && responseData.newImage) {
                onImageUpdate(image.id, responseData.newImage);
              }
            } else {
              throw new Error(responseData.error || `Erro HTTP ${response.status}`);
            }
          }
        } catch (error) {
          progressTracker.failed++;
          results.push({ image_id: image.id, status: 'failed', error: error.message });
          console.error(`❌ Erro ao renomear imagem ${image.id} do produto ${image.product_id}:`, error);
        } finally {
          progressTracker.processed++;
        }
      }
    };

    const workers = [];
    for (let i = 0; i < CONCURRENCY_LIMIT; i++) {
      const worker = (async () => {
        while (productQueue.length > 0) {
          if (operationCancelled.current) break;
          const productTask = productQueue.shift();
          if (productTask) {
            const [productId, imagesForProduct] = productTask;
            console.log(`🚀 Iniciando lote para o produto ${productId} com ${imagesForProduct.length} imagem(ns).`);
            await processProductBatch(imagesForProduct);
          }
        }
      })();
      workers.push(worker);
    }

    await Promise.all(workers);

    clearInterval(progressIntervalRef.current);
    const finalStatus = operationCancelled.current ? "cancelled" : "completed";
    setCurrentOperation(prevOp => ({ ...prevOp, status: finalStatus, progress: { ...progressTracker }, results: results }));
    setIsProcessing(false);
  };
  
  const handleCancelProcess = () => {
    operationCancelled.current = true;
    setShowProgressModal(false);
    console.log("Solicitação de cancelamento de renomeação recebida.");
  };

  const insertVariable = (variable) => { setRenameTemplate(prev => prev + " " + variable); };
  const presetTemplates = [{ name: "Básico", template: "{{ product.title }}-{{ image.position }}", description: "Título + posição da imagem", example: "camiseta-basica-1" }, { name: "Completo", template: "{{ product.handle }}-{{ variant.value1 }}-{{ variant.value2 }}-{{ image.position }}", description: "Handle + variantes + posição", example: "camiseta-basica-azul-p-1" }, { name: "SEO Otimizado", template: "{{ product.type }}-{{ product.title }}-{{ product.vendor }}-{{ image.position }}", description: "Inclui tipo e marca para SEO", example: "roupas-camiseta-basica-minha-marca-1" }, { name: "Profissional", template: "{{ product.vendor }}-{{ product.type }}-{{ variant.value1 }}-{{ image.position }}", description: "Template profissional organizado", example: "minha-marca-roupas-azul-1" }];
  const stepIndicator = (step, title, isActive, isCompleted) => (<div className={`flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${isActive ? "border-emerald-500 bg-emerald-500/10" : isCompleted ? "border-green-500 bg-green-500/10" : "border-gray-600 bg-gray-800"}`}><div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${isCompleted ? "bg-green-500 text-white" : isActive ? "bg-emerald-500 text-white" : "bg-gray-600 text-gray-300"}`}>{isCompleted ? <CheckCircle className="w-4 h-4" /> : step}</div><span className={`font-medium ${isActive ? "text-white" : "text-gray-300"}`}>{title}</span></div>);
  
  return (
    <div className="space-y-6">
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader><CardTitle className="text-white flex items-center gap-2"><FileType className="w-5 h-5 text-emerald-400" />Status dos Arquivos</CardTitle></CardHeader>
        <CardContent><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="text-center p-4 bg-gray-800 rounded-lg border border-gray-700"><div className="text-2xl font-bold text-white">{images.length}</div><div className="text-gray-300 text-sm">Total de Imagens</div></div><div className="text-center p-4 bg-emerald-900/20 rounded-lg border border-emerald-600/30"><div className="text-2xl font-bold text-emerald-400">{images.length}</div><div className="text-emerald-300 text-sm">Serão Renomeadas</div></div></div></CardContent>
      </Card>
      <Card className="bg-gray-900 border-gray-700">
        <CardHeader><CardTitle className="text-white flex items-center gap-2"><Wand2 className="w-5 h-5 text-purple-400" />Editor de Template de Renomeação</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{stepIndicator(1, "Escolher Template", currentStep === 1, currentStep > 1)}{stepIndicator(2, "Personalizar", currentStep === 2, currentStep > 2)}{stepIndicator(3, "Aplicar", currentStep === 3, false)}</div>
          {currentStep === 1 && (<div className="space-y-4"><div className="flex items-center gap-2 mb-4"><Lightbulb className="w-5 h-5 text-yellow-400" /><h3 className="text-lg font-medium text-white">Templates Prontos</h3></div><div className="grid grid-cols-1 md:grid-cols-2 gap-4">{presetTemplates.map(preset => (<button key={preset.name} onClick={() => { setRenameTemplate(preset.template); setCurrentStep(2); }} className="p-4 text-left bg-gray-800 hover:bg-gray-700 rounded-lg border border-gray-600 hover:border-emerald-500/50 transition-all"><div className="font-medium text-white text-sm mb-2">{preset.name}</div><div className="text-xs text-gray-400 mb-3">{preset.description}</div><div className="text-xs text-emerald-300 font-mono bg-gray-900 p-2 rounded">{preset.example}</div></button>))}</div><Button onClick={() => setCurrentStep(2)} className="w-full bg-emerald-600 hover:bg-emerald-700">Continuar para Personalização</Button></div>)}
          {currentStep === 2 && (<div className="space-y-6"><div className="flex justify-between items-center"><h3 className="text-lg font-medium text-white">Template Personalizado</h3><Button variant="outline" onClick={() => setCurrentStep(1)} size="sm">Voltar aos Templates</Button></div><Input value={renameTemplate} onChange={(e) => setRenameTemplate(e.target.value)} placeholder="Digite seu template de renomeação..." className="bg-gray-800 border-gray-600 text-white" /><div className="space-y-3"><div className="flex items-center justify-between"><label className="text-sm font-medium text-gray-300 flex items-center gap-2"><HelpCircle className="w-4 h-4" />Variáveis Disponíveis</label><Button variant="outline" size="sm" onClick={() => setRenameTemplate('')} className="border-gray-500 text-black hover:bg-gray-200 hover:text-black bg-white"><Trash2 className="w-4 h-4 mr-2 text-black" />Limpar Template</Button></div><div className="grid grid-cols-2 md:grid-cols-4 gap-2">{availableVariables.map(variable => (<button key={variable.key} onClick={() => insertVariable(variable.key)} className="text-left p-2 bg-gray-800 hover:bg-gray-700 rounded border border-gray-600 hover:border-emerald-500/50 transition-all" title={`${variable.description} - Exemplo: ${variable.example}`}><code className="text-emerald-400 text-xs font-mono">{variable.key}</code></button>))}</div></div><Button onClick={() => setCurrentStep(3)} className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={!renameTemplate.trim()}>Continuar para Aplicação</Button></div>)}
          {currentStep === 3 && (<div className="space-y-6"><div className="flex justify-between items-center"><h3 className="text-lg font-medium text-white">Revisar e Aplicar</h3><Button variant="outline" onClick={() => setCurrentStep(2)} size="sm">Editar Template</Button></div><div className="space-y-3"><label className="text-sm font-medium text-gray-300">Preview (primeiras 3 imagens)</label><div className="space-y-3 max-h-64 overflow-y-auto">{images.slice(0, 3).map(image => { const renderedName = generatePreview(image); const currentName = image.filename || `imagem-${image.id}.jpg`; return (<div key={image.id} className="p-4 bg-gray-800 rounded-lg border border-gray-600"><div className="flex items-start gap-4"><img src={image.url} alt="" className="w-16 h-16 object-cover rounded border border-gray-600 flex-shrink-0" /><div className="flex-1 space-y-3"><div className="font-medium text-white text-sm">{image.product_title}</div><div className="space-y-2"><div><div className="text-xs text-gray-400 mb-1">Nome atual do arquivo:</div><div className="text-sm p-2 rounded text-gray-300 bg-gray-700">{currentName}</div></div><div><div className="text-xs text-gray-400 mb-1">Novo nome (com template):</div><div className="text-sm p-2 rounded border text-emerald-300 bg-emerald-900/20 border-emerald-600/30">{renderedName}.png</div></div></div></div></div></div>); })}</div></div></div>)}
        </CardContent>
      </Card>
      {currentStep === 3 && (<Card className="bg-gray-900 border-gray-700"><CardContent className="pt-6"><div className="flex justify-between items-center"><div className="space-y-1"><div className="flex items-center gap-2"><Badge className="bg-emerald-900/30 text-emerald-300 border border-emerald-600/30">{images.length} imagens filtradas</Badge></div><p className="text-sm text-gray-400">Aplicar template de renomeação em todas as imagens selecionadas</p></div><Button onClick={handleApplyRename} disabled={isProcessing || !renameTemplate.trim() || images.length === 0} className="bg-emerald-600 hover:bg-emerald-700 text-white">{isProcessing ? (<Loader2 className="w-4 h-4 mr-2 animate-spin" />) : (<Save className="w-4 h-4 mr-2" />)}{isProcessing ? "Aplicando..." : `Renomear ${images.length} arquivos`}</Button></div></CardContent></Card>)}
      
      <RenameProgressModal
        operation={currentOperation}
        isOpen={showProgressModal}
        onClose={() => setShowProgressModal(false)}
        onCancel={handleCancelProcess}
      />
      <StyledAlert isOpen={showAlert} onClose={() => setShowAlert(false)} title={alertConfig.title} message={alertConfig.message} type={alertConfig.type} />
    </div>
  );
}