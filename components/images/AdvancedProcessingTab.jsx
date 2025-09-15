import React, { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Wand2, FileType, AlertTriangle, Loader2, X, Key, Check, ChevronDown, ChevronUp } from "lucide-react";
import { processImagesCutout } from "@/api/functions";

// Modal de Progress Unificado
const UnifiedProgressModal = ({ operation, isOpen, onClose, onCancelProcess }) => {
  const [showDetails, setShowDetails] = useState(false);
  if (!isOpen || !operation) return null;

  const getStatusIcon = () => {
    const status = operation.status || "processing";
    switch (status) {
      case "processing":
        return <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />;
      case "paused":
        return <AlertTriangle className="w-6 h-6 text-yellow-400" />;
      case "completed":
        return <Check className="w-6 h-6 text-green-400" />;
      case "failed":
      case "cancelled":
        return <AlertTriangle className="w-6 h-6 text-red-400" />;
      default:
        return <Loader2 className="w-6 h-6 text-gray-400" />;
    }
  };

  const progress = operation.progress || {};
  const processed = Number(progress.processed) || 0;
  const total = Number(progress.total) || 0;
  const successful = Number(progress.successful) || 0;
  const failed = Number(progress.failed) || 0;
  const remaining = Number(progress.remaining) || 0;
  const errors = operation.errors || [];
  const percentage = total > 0 ? Math.round((processed / total) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-2xl">
        <CardHeader>
          {/* SOLUÇÃO 1: Alinhamento vertical perfeito dos textos */}
          <CardTitle className="text-white flex items-center gap-3">
            {getStatusIcon()}
            <div className="flex items-baseline gap-3">
              <span className="text-2xl">Processando Imagens</span>
              <Badge className="bg-orange-900/30 text-orange-300 font-normal text-sm">
                {String(operation.type || "Processamento")}
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">
                {processed} de {total} processadas
              </span>
            </div>
            <div className="flex justify-end pr-1">
              {/* SOLUÇÃO 2: Fonte da porcentagem aumentada */}
              <span className="text-2xl font-bold text-white">{percentage}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-3">
              <div
                className="bg-orange-500 h-3 rounded-full transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>

          {operation.status === "failed" && operation.error && (
            <div className="p-4 bg-red-900/20 rounded-lg border border-red-600/30">
              <p className="text-red-300 font-medium">❌ Ocorreu um erro</p>
              <p className="text-red-200 text-sm mt-1">{String(operation.error)}</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-green-400">{successful}</div>
              <div className="text-xs text-gray-400">Sucessos</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-red-400">{failed}</div>
              <div className="text-xs text-gray-400">Falhas</div>
            </div>
            <div className="text-center p-3 bg-gray-900 rounded-lg">
              <div className="text-lg font-bold text-blue-400">{remaining}</div>
              <div className="text-xs text-gray-400">Restantes</div>
            </div>
          </div>

          {failed > 0 && errors.length > 0 && (
            <div className="space-y-3">
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => setShowDetails(!showDetails)}
                  className="bg-white border-gray-400 text-slate-900 hover:bg-gray-700 hover:text-white text-sm"
                >
                  {showDetails ? (
                    <>
                      <ChevronUp className="w-4 h-4 mr-2" /> Ocultar Detalhes
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-4 h-4 mr-2" /> Mostrar Detalhes
                    </>
                  )}
                </Button>
              </div>

              {showDetails && (
                <div className="max-h-40 overflow-y-auto space-y-2 p-3 bg-gray-900/50 rounded-lg border border-gray-600">
                  <p className="text-red-300 font-medium text-sm mb-2">Detalhes dos Erros:</p>
                  {errors.map((error, index) => (
                    <div key={index} className="p-2 bg-red-900/20 rounded border border-red-600/30">
                      <p className="text-red-200 text-xs font-medium">
                        {error.productTitle} - Imagem {error.imageNumber}
                      </p>
                      <p className="text-red-100 text-xs mt-1">
                        Erro: {error.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3">
             {(operation.status === "processing" || operation.status === "paused") && (
                <Button
                    onClick={onCancelProcess}
                    className="bg-orange-600 hover:bg-red-600 text-white"
                >
                    Cancelar
                </Button>
             )}
            <Button
              onClick={onClose}
              className="bg-white border border-gray-400 text-slate-900 hover:bg-gray-700 hover:text-white"
            >
              {operation.status === "completed" || operation.status === "failed" || operation.status === "cancelled" ? "Fechar" : "Minimizar"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Modal para inserir nova API key do Remove.bg
const ContinueRemoveBgModal = ({ isOpen, onContinue, onCancel, remainingImages }) => {
  const [newApiKey, setNewApiKey] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [isValid, setIsValid] = useState(false);

  const validateNewKey = async () => {
    if (!newApiKey.trim()) return;
    setIsValidating(true);
    try {
      const response = await fetch('https://api.remove.bg/v1.0/account', {
        headers: { 'X-Api-Key': newApiKey.trim() }
      });
      setIsValid(response.ok);
    } catch (error) {
      setIsValid(false);
    } finally {
      setIsValidating(false);
    }
  };

  const handleContinue = () => {
    if (isValid) {
      onContinue(newApiKey.trim());
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-85 flex items-center justify-center z-[70] p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-lg shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-yellow-400" />
            Créditos Remove.bg Esgotados
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 bg-yellow-900/30 rounded-lg border border-yellow-600/50">
            <p className="text-yellow-300 font-medium mb-2">
              ⚠️ Créditos insuficientes detectados
            </p>
            <p className="text-yellow-100 text-sm leading-relaxed">
              Ainda restam <strong>{Number(remainingImages) || 0}</strong> imagens para processar. Insira uma nova chave de API para continuar de onde parou.
            </p>
          </div>
          <div className="space-y-2">
            <Label className="text-white font-medium">Nova chave de API Remove.bg</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Digite a nova chave de API..."
                value={newApiKey}
                onChange={(e) => {
                  setNewApiKey(e.target.value);
                  setIsValid(false);
                }}
                className="bg-gray-900 border-gray-600 text-white placeholder:text-gray-400 flex-1 focus:border-orange-500 focus:ring-orange-500"
              />
              <Button
                onClick={validateNewKey}
                disabled={!newApiKey.trim() || isValidating}
                variant="outline"
                className="border-gray-400 text-slate-900 hover:bg-green-600 hover:text-white hover:border-green-500 disabled:opacity-50"
              >
                {isValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Validar"}
              </Button>
            </div>
            {isValid && (
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <Check className="w-4 h-4" />
                Nova chave validada com sucesso!
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-gray-400 text-slate-900 hover:bg-red-600 hover:text-white hover:border-red-500 transition-all"
            >
              Cancelar Processo
            </Button>
            <Button
              onClick={handleContinue}
              disabled={!isValid}
              className="bg-orange-600 hover:bg-orange-700 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Continuar Processamento
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Pop-up estilo card
const StyledConfirmModal = ({ isOpen, onConfirm, onCancel, title, message, type = "warning" }) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case "warning":
        return <AlertTriangle className="w-8 h-8 text-yellow-400" />;
      case "info":
        return <Wand2 className="w-8 h-8 text-blue-400" />;
      case "success":
        return <Check className="w-8 h-8 text-green-400" />;
      default:
        return <AlertTriangle className="w-8 h-8 text-gray-400" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-md">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4 mb-6">
            {getIcon()}
            <div className="flex-1">
              <h3 className="text-white text-lg font-semibold mb-2">{String(title)}</h3>
              <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">{String(message)}</p>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-gray-400 text-slate-900 hover:bg-red-600 hover:text-white hover:border-red-500"
            >
              Cancelar
            </Button>
            <Button onClick={onConfirm} className="bg-orange-600 hover:bg-orange-700 text-white">
              Confirmar
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Modal de configuração Remove.bg
const RemoveBgConfigModal = ({ isOpen, onConfirm, onCancel }) => {
  const [apiToken, setApiToken] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [isValid, setIsValid] = useState(false);

  const validateToken = async () => {
    if (!apiToken.trim()) return;
    setIsValidating(true);
    try {
      const response = await fetch('https://api.remove.bg/v1.0/account', {
        headers: { 'X-Api-Key': apiToken.trim() }
      });
      setIsValid(response.ok);
    } catch (error) {
      setIsValid(false);
    } finally {
      setIsValidating(false);
    }
  };

  const handleConfirm = () => {
    if (isValid) onConfirm(apiToken.trim());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="bg-gray-800 border-gray-700 w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-3">
            <Key className="w-6 h-6 text-blue-400" />
            Configuração Remove.bg
          </CardTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCancel}
            className="absolute top-3 right-3 text-gray-400 hover:text-white h-8 w-8"
          >
            <X className="w-5 h-5" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-gray-300 text-sm">
            Para usar a remoção de fundo profissional, insira sua chave de API do Remove.bg
          </p>
          <div className="space-y-2">
            <Label className="text-white">Token de API Remove.bg</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Digite seu token de API..."
                value={apiToken}
                onChange={(e) => {
                  setApiToken(e.target.value);
                  setIsValid(false);
                }}
                className="bg-gray-900 border-gray-600 text-white flex-1"
              />
              <Button
                onClick={validateToken}
                disabled={!apiToken.trim() || isValidating}
                variant="outline"
                className="border-gray-400 text-slate-900 hover:bg-green-600 hover:text-white hover:border-green-500"
              >
                {isValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Validar"}
              </Button>
            </div>
            {isValid && (
              <div className="flex items-center gap-2 text-green-400 text-sm">
                <Check className="w-4 h-4" />
                Token validado com sucesso!
              </div>
            )}
          </div>
          <div className="p-3 bg-blue-900/20 rounded-lg border border-blue-600/30">
            <p className="text-blue-300 text-sm">
              💡 Não possui uma conta? Crie gratuitamente em remove.bg e obtenha seu token de API.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-gray-400 text-slate-900 hover:bg-red-600 hover:text-white hover:border-red-500"
            >
              Cancelar
            </Button>
            <Button onClick={handleConfirm} disabled={!isValid} className="bg-blue-600 hover:bg-blue-700 text-white">
              Continuar com Remoção
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function AdvancedProcessingTab({ images = [], connection, onOperationStart }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentOperation, setCurrentOperation] = useState(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showRemoveBgModal, setShowRemoveBgModal] = useState(false);
  const [showContinueModal, setShowContinueModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState({});
  const [renameSettings, setRenameSettings] = useState({
    pattern: "produto-{number}",
    startNumber: 1,
    prefix: "",
    suffix: ""
  });
  
  const operationRef = useRef(currentOperation);
  useEffect(() => {
    operationRef.current = currentOperation;
  }, [currentOperation]);

  const translateErrorMessage = (message) => {
    const lowerMessage = String(message).toLowerCase();
    if (lowerMessage.includes("could not identify foreground")) {
      return "O Remove.bg não conseguiu identificar um objeto principal na imagem para isolar do fundo.";
    }
    return message;
  };

  const processBackgroundRemoval = async (apiToken, imagesToProcess) => {
    setIsProcessing(true);
    if (!operationRef.current || operationRef.current.status !== 'paused') {
      const newOperation = {
        id: `remove-bg-${Date.now()}`,
        type: "Remoção de Fundo",
        status: "processing",
        progress: {
          total: images.length,
          processed: 0,
          successful: 0,
          failed: 0,
          remaining: images.length
        },
        errors: []
      };
      setCurrentOperation(newOperation);
    } else {
      setCurrentOperation(prev => ({ ...prev, status: 'processing' }));
    }
    setShowProgressModal(true);
    setShowRemoveBgModal(false);

    for (let index = 0; index < imagesToProcess.length; index++) {
      if (operationRef.current?.status === 'cancelled') {
        console.log("Processo cancelado pelo usuário.");
        break; 
      }

      const image = imagesToProcess[index];
      try {
        const payload = {
          connection: {
            store_name: connection.store_name,
            access_token: connection.access_token
          },
          image: {
            id: String(image.id),
            url: image.url,
            product_id: String(image.product_id),
            product_title: image.product_title || `produto-${image.id}`,
            position: image.position
          },
          options: {
            api_token: apiToken,
            format: "png",
            size: "auto",
            type: "product"
          }
        };

        const result = await processImagesCutout(payload);

        if (result && result.data && result.data.success) {
          setCurrentOperation(prev => prev && {
            ...prev,
            progress: {
              ...prev.progress,
              processed: prev.progress.processed + 1,
              successful: prev.progress.successful + 1,
              remaining: prev.progress.remaining - 1,
            }
          });
        } else {
          let errorMessage = 'Erro desconhecido no processamento';
          try {
            if (result && typeof result === 'object') {
              if (result.data && typeof result.data.message === 'string') {
                errorMessage = result.data.message;
              } else if (typeof result.message === 'string') {
                errorMessage = result.message;
              } else if (typeof result.error === 'string') {
                errorMessage = result.error;
              }
            } else if (typeof result === 'string') {
              errorMessage = result;
            }
          } catch (parseError) {
            console.error('Erro ao processar resposta:', parseError);
          }

          console.error(`Falha ao processar imagem ${image.id}: ${errorMessage}`);
          const lowerErrorMessage = String(errorMessage).toLowerCase();

          if (lowerErrorMessage.includes('créditos') || lowerErrorMessage.includes('credits') || lowerErrorMessage.includes('insufficient') || lowerErrorMessage.includes('limit exceeded')) {
            setCurrentOperation(prev => prev && { ...prev, status: "paused" });
            setShowContinueModal(true);
            return;
          }

          setCurrentOperation(prev => prev && {
            ...prev,
            progress: {
              ...prev.progress,
              processed: prev.progress.processed + 1,
              failed: prev.progress.failed + 1,
              remaining: prev.progress.remaining - 1,
            },
            errors: [
              ...prev.errors,
              {
                productTitle: image.product_title || `Produto ${image.product_id}`,
                imageNumber: image.position || index + 1,
                message: translateErrorMessage(errorMessage)
              }
            ]
          });
        }
      } catch (networkError) {
        console.error(`Falha de rede ao processar imagem ${image.id}:`, networkError);
        setCurrentOperation(prev => prev && {
          ...prev,
          progress: {
            ...prev.progress,
            processed: prev.progress.processed + 1,
            failed: prev.progress.failed + 1,
            remaining: prev.progress.remaining - 1,
          },
          errors: [
            ...prev.errors,
            {
              productTitle: image.product_title || `Produto ${image.product_id}`,
              imageNumber: image.position || index + 1,
              message: 'Erro de conexão com o servidor.'
            }
          ]
        });
      }
    }

    setCurrentOperation(prev => {
      if (!prev) return null;
      if (prev.status === 'processing') return { ...prev, status: "completed" };
      if (prev.status === 'cancelled') return { ...prev, error: "Processo cancelado pelo usuário." };
      return prev;
    });
    setIsProcessing(false);
  };

  const handleBackgroundRemoval = () => {
    if (images.length === 0) {
      setConfirmAction({
        title: "Nenhuma Imagem Selecionada",
        message: "Nenhuma imagem foi selecionada pelos filtros.\n\nAjuste os filtros e tente novamente.",
        type: "warning",
        onConfirm: () => setShowConfirmModal(false)
      });
      setShowConfirmModal(true);
      return;
    }

    setConfirmAction({
      title: "Operação Irreversível",
      message: `⚠️ IMPORTANTE\n\nIsso irá SUBSTITUIR ${images.length} imagens originais.\nAs imagens terão o fundo removido permanentemente.\n\nEsta ação NÃO PODE SER DESFEITA.\n\nDeseja continuar?`,
      type: "warning",
      onConfirm: () => {
        setShowConfirmModal(false);
        setShowRemoveBgModal(true);
      }
    });
    setShowConfirmModal(true);
  };

  const confirmAndStartBackgroundRemoval = (apiToken) => {
    processBackgroundRemoval(apiToken, images);
  };
  
  const handleCancelProcess = () => {
      if (operationRef.current) {
          setCurrentOperation(prev => ({...prev, status: 'cancelled'}));
      }
      setIsProcessing(false);
      setShowProgressModal(false);
  };

  const handleRename = () => {
    if (images.length === 0) {
      setConfirmAction({
        title: "Nenhuma Imagem Selecionada",
        message: "Selecione imagens para renomear usando os filtros globais.",
        type: "warning",
        onConfirm: () => setShowConfirmModal(false)
      });
      setShowConfirmModal(true);
      return;
    }
    setShowRenameModal(true);
  };

  const processRename = () => {
    setShowRenameModal(false);
    setIsProcessing(true);
    const operation = {
      id: `rename-${Date.now()}`,
      type: "Renomeação de Arquivos",
      images,
      settings: renameSettings,
      status: "processing",
      progress: {
        total: images.length,
        processed: 0,
        successful: 0,
        failed: 0,
        remaining: images.length
      },
      errors: []
    };
    setCurrentOperation(operation);
    setShowProgressModal(true);

    let processed = 0;
    const interval = setInterval(() => {
      processed++;
      setCurrentOperation(prev => ({
        ...prev,
        progress: {
          ...prev.progress,
          processed,
          successful: processed,
          remaining: prev.progress.total - processed
        }
      }));
      if (processed >= images.length) {
        clearInterval(interval);
        setCurrentOperation(prev => ({ ...prev, status: "completed" }));
        setIsProcessing(false);
      }
    }, 500);
  };

  const handleContinueWithNewKey = (newApiKey) => {
    setShowContinueModal(false);
    if (currentOperation) {
      const remainingImages = images.slice(currentOperation.progress.processed);
      processBackgroundRemoval(newApiKey, remainingImages);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-red-900/20 border border-red-700/60">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-red-300 font-medium text-lg mb-2">Operações Irreversíveis</h4>
              <p className="text-red-200 text-sm leading-relaxed">
                Estas ações modificam permanentemente as imagens na sua loja. <strong>Recomendamos backup antes.</strong>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-gray-800 border border-gray-700 hover:border-indigo-500 transition-colors duration-300 flex flex-col">
          <CardHeader className="pb-4">
            <CardTitle className="text-white flex items-center gap-3 text-lg">
              <Wand2 className="w-6 h-6 text-indigo-400" />
              <div>
                <span className="text-white font-semibold">Remover Fundo</span>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className="bg-indigo-500/20 text-indigo-200 text-xs px-2 py-0.5">Remove.bg API</Badge>
                  <Badge className="bg-purple-500/20 text-purple-200 text-xs px-2 py-0.5">Qualidade Pro</Badge>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 flex-grow flex flex-col">
            <p className="text-gray-300 text-sm leading-relaxed">
              Remoção automática de fundo usando a API profissional Remove.bg com qualidade premium.
            </p>
            <div className="flex items-center gap-2 text-gray-300 text-sm">
              <Check className="w-4 h-4 text-green-500" />
              <span>Processamento inteligente de produtos</span>
            </div>
            <Button
              onClick={handleBackgroundRemoval}
              disabled={isProcessing || images.length === 0}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 transition-colors duration-300 mt-auto"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Processando...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 mr-2" /> Processar ({images.length} imagens)
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="bg-gray-800 border border-gray-700 hover:border-emerald-500 transition-colors duration-300 flex flex-col">
          <CardHeader className="pb-4">
            <CardTitle className="text-white flex items-center gap-3 text-lg">
              <FileType className="w-6 h-6 text-emerald-400" />
              <div>
                <span className="text-white font-semibold">Renomear Arquivos</span>
                <div className="flex items-center gap-2 mt-1">
                  <Badge className="bg-emerald-500/20 text-emerald-200 text-xs px-2 py-0.5">Padrões Custom</Badge>
                  <Badge className="bg-teal-500/20 text-teal-200 text-xs px-2 py-0.5">Numeração Auto</Badge>
                </div>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 flex-grow flex flex-col">
            <p className="text-gray-300 text-sm leading-relaxed">
              Renomeie os arquivos utilizando padrões customizáveis e numeração sequencial automática.
            </p>
            <div className="flex items-center gap-2 text-gray-300 text-sm">
              <Check className="w-4 h-4 text-green-500" />
              <span>Organização profissional de arquivos</span>
            </div>
            <Button
              onClick={handleRename}
              disabled={isProcessing || images.length === 0}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 transition-colors duration-300 mt-auto"
            >
              <FileType className="w-4 h-4 mr-2" /> Configurar Renomeação ({images.length})
            </Button>
          </CardContent>
        </Card>
      </div>

      <StyledConfirmModal
        isOpen={showConfirmModal}
        title={confirmAction.title}
        message={confirmAction.message}
        type={confirmAction.type}
        onConfirm={confirmAction.onConfirm}
        onCancel={() => setShowConfirmModal(false)}
      />
      <RemoveBgConfigModal
        isOpen={showRemoveBgModal}
        onConfirm={confirmAndStartBackgroundRemoval}
        onCancel={() => setShowRemoveBgModal(false)}
      />
      <ContinueRemoveBgModal
        isOpen={showContinueModal}
        onContinue={handleContinueWithNewKey}
        onCancel={() => setShowContinueModal(false)}
        remainingImages={currentOperation?.progress?.remaining || 0}
      />
      <UnifiedProgressModal
        operation={currentOperation}
        isOpen={showProgressModal}
        onClose={() => setShowProgressModal(false)}
        onCancelProcess={handleCancelProcess}
      />
      {showRenameModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <Card className="bg-gray-800 border-gray-700 w-full max-w-lg">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-3">
                <FileType className="w-6 h-6 text-green-400" />
                Configurar Renomeação
              </CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowRenameModal(false)}
                className="absolute top-3 right-3 text-gray-400 hover:text-white h-8 w-8"
              >
                <X className="w-5 h-5" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label className="text-white">Padrão de Nome</Label>
                  <Input
                    value={renameSettings.pattern}
                    onChange={(e) => setRenameSettings({ ...renameSettings, pattern: e.target.value })}
                    className="bg-gray-900 border-gray-600 text-white"
                    placeholder="produto-{number}"
                  />
                  <p className="text-gray-400 text-xs mt-1">Use {"{number}"} para numeração automática</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">Número Inicial</Label>
                    <Input
                      type="number"
                      value={renameSettings.startNumber}
                      onChange={(e) =>
                        setRenameSettings({ ...renameSettings, startNumber: parseInt(e.target.value) || 1 })
                      }
                      className="bg-gray-900 border-gray-600 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-white">Prefixo (opcional)</Label>
                    <Input
                      value={renameSettings.prefix}
                      onChange={(e) => setRenameSettings({ ...renameSettings, prefix: e.target.value })}
                      className="bg-gray-900 border-gray-600 text-white"
                    />
                  </div>
                </div>
                <div className="p-3 bg-green-900/20 rounded-lg border border-green-600/30">
                  <p className="text-green-300 text-sm">
                    <strong>Preview:</strong> {renameSettings.prefix}{" "}
                    {renameSettings.pattern.replace("{number}", String(renameSettings.startNumber))}.jpg
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setShowRenameModal(false)} className="border-gray-400 text-slate-900 hover:bg-gray-200">
                  Cancelar
                </Button>
                <Button onClick={processRename} className="bg-green-600 hover:bg-green-700 text-white">
                  Aplicar Renomeação
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}