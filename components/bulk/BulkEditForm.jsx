import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Edit3, Save, Loader2, Image, Code2, Eye, X, Tag } from "lucide-react";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

const FieldInput = React.memo(React.forwardRef(({ field, value, onChange, showHtmlView, onToggleHtmlView, quillModules, quillFormats }, ref) => {
    if (field.type === "rich-editor") {
        return (
            <div className="space-y-2">
                <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={onToggleHtmlView} className="bg-gray-700 border-gray-600 text-white hover:bg-gray-600" >
                        {showHtmlView ? <Eye className="w-4 h-4 mr-1" /> : <Code2 className="w-4 h-4 mr-1" />}
                        {showHtmlView ? 'Visual' : 'HTML'}
                    </Button>
                </div>
                {showHtmlView ? (
                    <Textarea value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder="Cole seu HTML aqui..." className="bg-gray-900 text-green-400 border-gray-600 focus:border-orange-500 font-mono text-sm" rows={8} />
                ) : (
                    <div className="bg-white rounded-lg">
                        <ReactQuill
                            ref={ref}
                            value={value || ""}
                            onChange={onChange}
                            modules={quillModules}
                            formats={quillFormats}
                            placeholder={field.placeholder}
                            style={{ minHeight: '150px' }}
                        />
                    </div>
                )}
            </div>
        );
    }
    if (field.type === "textarea") {
        return <Textarea value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} className="bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500" rows={3} />;
    }
    if (field.type === "select") {
        return (
            <Select value={value || ""} onValueChange={onChange} >
                <SelectTrigger className="bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500">
                    <SelectValue placeholder={field.placeholder} />
                </SelectTrigger>
                <SelectContent className="bg-white text-black">
                    {field.options?.map(option => (<SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>))}
                </SelectContent>
            </Select>
        );
    }
    if (field.type === "checkbox") {
        return (
            <div className="flex items-center gap-2">
                <Checkbox checked={!!value} onCheckedChange={onChange} className="border-gray-600" />
                <span className="text-sm text-gray-300">{field.checkboxLabel}</span>
            </div>
        );
    }
    return (
        <Input
            type={field.type === "number" ? "text" : (field.type || "text")}
            value={value || ""}
            onChange={(e) => {
                let inputValue = e.target.value;
                if (field.type === "number") {
                    inputValue = inputValue.replace(/[^0-9.,]/g, '');
                    inputValue = inputValue.replace(',', '.');
                    const parts = inputValue.split('.');
                    if (parts.length > 2) {
                        inputValue = parts[0] + '.' + parts.slice(1).join('');
                    }
                }
                onChange(inputValue);
            }}
            placeholder={field.placeholder}
            className="bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500"
            inputMode={field.type === "number" ? "decimal" : "text"}
        />
    );
}));

const FieldItem = React.memo(({ field, isEnabled, onToggleEnable, value, onChange, showHtmlView, onToggleHtmlView, quillModules, quillFormats, quillRef, children }) => {
    return (
        <div className="space-y-2">
            <div className="flex items-center gap-3">
                <Checkbox id={`enable_${field.key}`} checked={isEnabled} onCheckedChange={onToggleEnable} className="border-gray-600" />
                <Label htmlFor={`enable_${field.key}`} className={`text-sm font-medium ${isEnabled ? 'text-white' : 'text-gray-400'}`}>
                    {field.label}
                </Label>
            </div>
            {isEnabled && (children ? children : (
                <FieldInput
                    ref={field.type === 'rich-editor' ? quillRef : null}
                    field={field}
                    value={value}
                    onChange={onChange}
                    showHtmlView={showHtmlView}
                    onToggleHtmlView={onToggleHtmlView}
                    quillModules={quillModules}
                    quillFormats={quillFormats}
                />
            ))}
        </div>
    );
});

export default function BulkEditForm({ onSubmit, isProcessing, productCount, onImageUpload, products }) {
    const [formData, setFormData] = useState({ title: "", description: "", vendor: "", product_type: "", tags: "", status: "", price: "", compare_at_price: "", inventory_quantity: "", sku: "", weight: "", track_inventory: false, seo_title: "", seo_description: "", preserveExtraPrices: false, });
    const [enabledFields, setEnabledFields] = useState({});
    const [showHtmlView, setShowHtmlView] = useState(false);
    const [isPopupOpen, setIsPopupOpen] = useState(false);
    const [tagEditMode, setTagEditMode] = useState("keep");
    const [existingTagsForEditing, setExistingTagsForEditing] = useState([]);
    const quillRef = useRef(null);

    const existingTagsInSelection = useMemo(() => {
        if (!products || products.length === 0) return [];
        const tagsSet = new Set();
        products.forEach(product => {
            if (product.tags && typeof product.tags === 'string') {
                product.tags.split(',').forEach(tag => {
                    const trimmedTag = tag.trim();
                    if (trimmedTag) tagsSet.add(trimmedTag);
                });
            }
        });
        return Array.from(tagsSet).sort((a, b) => a.localeCompare(b));
    }, [products]);

    useEffect(() => {
        setExistingTagsForEditing(existingTagsInSelection);
    }, [existingTagsInSelection]);

    const handleDeleteTagForEditing = (tagToDelete) => {
        setFormData(prev => {
            const currentTags = prev.tags ? prev.tags.split(',').map(t => t.trim()) : [];
            const newTags = currentTags.filter(t => t !== tagToDelete);
            return { ...prev, tags: newTags.join(', ') };
        });
    };

    const imageHandler = useCallback(() => {
        const input = document.createElement('input');
        input.setAttribute('type', 'file');
        input.setAttribute('accept', 'image/*');
        input.click();
        input.onchange = async () => {
            const file = input.files[0];
            if (file && onImageUpload) {
                const quill = quillRef.current.getEditor();
                const range = quill.getSelection(true);
                quill.insertText(range.index, "\nEnviando imagem... ⏳\n", 'italic', true);
                const url = await onImageUpload(file);
                quill.deleteText(range.index, 21);
                if (url) {
                    quill.insertEmbed(range.index, 'image', url);
                    quill.setSelection(range.index + 1);
                } else {
                    alert("Falha no upload da imagem. Verifique o console para mais detalhes.");
                }
            }
        };
    }, [onImageUpload]);

    const PriceInfoPopup = ({ isOpen, onClose }) => {
        if (!isOpen) return null;
        return (
            <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
                <Card className="bg-gray-800 border-gray-700 w-full max-w-md relative">
                    <CardHeader>
                        <CardTitle className="text-lg text-white">Preservar Diferença de Preço</CardTitle>
                        <Button variant="ghost" size="icon" onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-white h-8 w-8">
                            <X className="w-5 h-5" />
                        </Button>
                    </CardHeader>
                    <CardContent className="text-gray-300 text-sm space-y-4">
                        <p>Esta opção é crucial quando seus produtos têm variantes (ex: Tamanho, Cor) com preços diferentes.</p>
                        <div className="p-3 bg-gray-900/50 border border-gray-600 rounded-md">
                            <p className="font-semibold text-white">Exemplo Prático:</p>
                            <ul className="list-disc list-inside mt-2 space-y-1 text-gray-400">
                                <li>Camiseta P: <strong>R$50,00</strong> (preço base)</li>
                                <li>Camiseta G: <strong>R$55,00</strong> (preço base + R$5,00 extra)</li>
                            </ul>
                        </div>
                        <p>Se você alterar o preço base para <strong>R$60,00</strong> e marcar esta opção, o sistema inteligentemente recalcula:</p>
                        <ul className="list-disc list-inside space-y-1 text-gray-400">
                            <li>Nova Camiseta P: <strong>R$60,00</strong></li>
                            <li>Nova Camiseta G: <strong>R$65,00</strong> (R$60,00 + R$5,00 extra)</li>
                        </ul>
                        <p className="font-semibold text-orange-300">Ao fazer isso, você preserva a diferença de R$5,00, garantindo a consistência da sua estratégia de preços.</p>
                    </CardContent>
                </Card>
            </div>
        );
    };

    const handleFieldChange = useCallback((field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    }, []);

    const handleFieldEnable = useCallback((field, enabled) => {
        setEnabledFields(prev => ({ ...prev, [field]: enabled }));
    }, []);

    const handleToggleHtmlView = useCallback(() => {
        setShowHtmlView(prev => !prev);
    }, []);

    const quillModules = useMemo(() => ({
        toolbar: {
            container: [
                ['bold', 'italic', 'underline'],
                [{ 'align': [] }],
                ['image']
            ],
            handlers: {
                image: imageHandler,
            },
        },
    }), [imageHandler]);

    const quillFormats = useMemo(() => ['bold', 'italic', 'underline', 'align', 'image'], []);

    const fieldGroups = useMemo(() => [
        { title: "Informações Básicas", icon: Edit3, fields: [ { key: "title", label: "Título", placeholder: "Novo título do produto" }, { key: "description", label: "Descrição", type: "rich-editor", placeholder: "Descrição rica do produto com formatação..." }, { key: "vendor", label: "Fornecedor", placeholder: "Nome do fornecedor" }, { key: "product_type", label: "Tipo do Produto", placeholder: "Categoria do produto" }, { key: "tags", label: "Tags", placeholder: "tag1, tag2, tag3" }, { key: "status", label: "Status", type: "select", placeholder: "Selecionar status", options: [ { value: "active", label: "Ativo" }, { value: "draft", label: "Rascunho" }, { value: "archived", label: "Arquivado" } ] } ] },
        { title: "Preços e Estoque", icon: Edit3, fields: [ { key: "price", label: "Preço", type: "number", placeholder: "0.00" }, { key: "compare_at_price", label: "Preço de Comparação", type: "number", placeholder: "0.00" }, { key: "preserveExtraPrices", label: "Preservar preços extras das variantes", type: "checkbox", checkboxLabel: "Soma o novo preço aos valores adicionais existentes nas variantes." }, { key: "inventory_quantity", label: "Quantidade em Estoque", type: "number", placeholder: "0" }, { key: "sku", label: "SKU", placeholder: "Código do produto" }, { key: "weight", label: "Peso (g)", type: "number", placeholder: "0" }, { key: "track_inventory", label: "Rastrear Estoque", type: "checkbox", checkboxLabel: "Ativar rastreamento de estoque" } ] },
        { title: "SEO", icon: Edit3, fields: [ { key: "seo_title", label: "Título SEO", placeholder: "Título para mecanismos de busca" }, { key: "seo_description", label: "Descrição SEO", type: "textarea", placeholder: "Descrição para mecanismos de busca" } ] }
    ], []);

    const handleSubmit = useCallback((e) => {
        e.preventDefault();
        const enabledData = {};
        Object.keys(enabledFields).forEach(field => {
            if (enabledFields[field]) {
                enabledData[field] = formData[field];
            }
        });

        if (enabledFields.tags) {
            enabledData.tagEditMode = tagEditMode;
        }

        if (Object.keys(enabledData).length === 0) {
            alert("Selecione pelo menos um campo para editar");
            return;
        }
        onSubmit(enabledData);
    }, [enabledFields, formData, onSubmit, tagEditMode]);

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <PriceInfoPopup isOpen={isPopupOpen} onClose={() => setIsPopupOpen(false)} />
            <style jsx>{`
                .ql-toolbar { border-top: 1px solid #d1d5db !important; border-left: 1px solid #d1d5db !important; border-right: 1px solid #d1d5db !important; background: #f9fafb !important; }
                .ql-container { border-bottom: 1px solid #d1d5db !important; border-left: 1px solid #d1d5db !important; border-right: 1px solid #d1d5db !important; background: white !important; color: black !important; }
                .ql-editor { min-height: 120px !important; color: black !important; }
                .ql-editor.ql-blank::before { color: #9ca3af !important; }
            `}</style>
            {fieldGroups.map((group) => (
                <Card key={group.title} className="bg-gray-800 border-gray-700">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg text-white flex items-center gap-2">
                            <group.icon className="w-4 h-4 text-orange-400" />
                            {group.title}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {group.fields.map((field) => (
                            <React.Fragment key={field.key}>
                                <FieldItem
                                    field={field}
                                    isEnabled={enabledFields[field.key] || false}
                                    onToggleEnable={(enabled) => handleFieldEnable(field.key, enabled)}
                                    value={formData[field.key]}
                                    onChange={(value) => handleFieldChange(field.key, value)}
                                    showHtmlView={showHtmlView}
                                    onToggleHtmlView={handleToggleHtmlView}
                                    quillModules={quillModules}
                                    quillFormats={quillFormats}
                                    quillRef={quillRef}
                                >
                                    {field.key === 'tags' && enabledFields.tags ? (
                                        <div className="p-4 border border-gray-700 rounded-md bg-gray-900/50 space-y-4">
                                            <Input
                                                placeholder="Adicionar novas tags, separadas por vírgula..."
                                                className="bg-white text-black border-gray-600"
                                                value={formData.tags}
                                                onChange={(e) => handleFieldChange('tags', e.target.value)}
                                            />
                                            
                                            {existingTagsInSelection.length > 0 && (
                                                <div>
                                                    <Label className="text-gray-300 font-semibold">Tags existentes nos produtos selecionados:</Label>
                                                    <p className="text-xs text-gray-400 mb-2">As tags abaixo serão mantidas. Clique no 'X' para removê-las de todos os produtos selecionados.</p>
                                                    <div className="flex flex-wrap gap-2 mt-2">
                                                        {existingTagsInSelection.map((tag) => (
                                                            <Badge key={tag} variant="secondary" className="text-sm bg-gray-700 text-gray-200 pr-1">
                                                                {tag}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => alert('Funcionalidade para deletar tags existentes precisa ser implementada na lógica de processamento.')}
                                                                    className="ml-2 rounded-full hover:bg-red-500/50 p-0.5"
                                                                    aria-label={`Remover tag ${tag}`}
                                                                >
                                                                    <X className="w-3 h-3" />
                                                                </button>
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <RadioGroup value={tagEditMode} onValueChange={setTagEditMode} className="space-y-2 pt-2">
                                                <div className="flex items-center space-x-2">
                                                    <RadioGroupItem value="keep" id="r-keep" className="border-gray-600 text-orange-500" />
                                                    <Label htmlFor="r-keep" className="text-gray-300">Manter tags existentes (adicionar as novas)</Label>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <RadioGroupItem value="replace" id="r-replace" className="border-gray-600 text-orange-500" />
                                                    <Label htmlFor="r-replace" className="text-gray-300">Substituir tags existentes pelas novas</Label>
                                                </div>
                                            </RadioGroup>
                                        </div>
                                    ) : null}
                                </FieldItem>
                                {field.key === 'preserveExtraPrices' && enabledFields[field.key] && (
                                    <div className="pl-8 text-xs text-gray-400 mt-2">
                                        <span className="leading-relaxed">Marque a caixa acima para manter a diferença de preço que já existe entre as variantes.</span>
                                        <button type="button" onClick={() => setIsPopupOpen(true)} className="ml-1 text-orange-400 hover:text-orange-300 underline font-semibold">(Entenda)</button>
                                    </div>
                                )}
                            </React.Fragment>
                        ))}
                    </CardContent>
                </Card>
            ))}
            <Card className="bg-gray-900 border-gray-800">
                <CardContent className="pt-6">
                    <div className="flex justify-between items-center">
                        <div>
                            <p className="text-white font-semibold">Aplicar alterações</p>
                            <p className="text-sm text-gray-400">Modificar {productCount} produtos selecionados</p>
                        </div>
                        <Button
                            type="submit"
                            disabled={isProcessing || Object.keys(enabledFields).filter(key => enabledFields[key]).length === 0}
                            className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 h-auto text-lg font-semibold"
                        >
                            {isProcessing ? (
                                <> <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processando... </>
                            ) : (
                                <> <Save className="w-5 h-5 mr-2" /> Aplicar Alterações </>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </form>
    );
}