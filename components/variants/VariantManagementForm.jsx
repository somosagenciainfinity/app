import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { 
  Tag, 
  Save, 
  Loader2, 
  DollarSign, 
  Plus, 
  GripVertical, 
  Trash2, 
  Edit3,
  ChevronDown,
  ChevronUp,
  Baby,
  Users,
  Palette,
  Package
} from "lucide-react";

export default function VariantManagementForm({ analysis, onSubmit, isLoading }) {
  const [variantSettings, setVariantSettings] = useState({});
  const [expandedOptions, setExpandedOptions] = useState({});
  const [pendingChangesCount, setPendingChangesCount] = useState(0);
  const [showSummary, setShowSummary] = useState(true);
  // const [isInitializing, setIsInitializing] = useState(false); // Removed, as initialization is now synchronous
  const valuesContainerRef = useRef({});

  const categorizeVariantValues = useCallback((values, originalOrder) => {
    const categories = {
      sizes_kids: {
        values: [],
        icon: Baby,
        title: "Tamanhos Infantis",
        color: "bg-pink-900/50 border-pink-700"
      },
      sizes_adult: {
        values: [],
        icon: Users,
        title: "Tamanhos Adultos", 
        color: "bg-blue-900/50 border-blue-700"
      },
      colors: {
        values: [],
        icon: Palette,
        title: "Cores",
        color: "bg-purple-900/50 border-purple-700"
      },
      other: {
        values: [],
        icon: Package,
        title: "Outros",
        color: "bg-gray-900/50 border-gray-700"
      }
    };

    const orderedValues = originalOrder && originalOrder.length > 0 ? originalOrder : values;

    orderedValues.forEach((value, shopifyIndex) => {
      const lowerValue = value.toLowerCase().trim();
      
      const valueData = {
        value: value,
        shopifyIndex: shopifyIndex
      };

if (lowerValue.includes('year') || lowerValue.includes('anos') || lowerValue.includes('años') || 
    lowerValue.match(/^\d+-\d+\s*(years?|anos?|años?)/i) ||
    lowerValue.match(/^(2-3|3-4|4-5|5-6|6-7|7-8|8-9|9-10|10-11|11-12|12-13|13-14|14-15|15-16)\s*(years?|anos?|años?|y)/i)) {
  categories.sizes_kids.values.push(valueData);
}
else if (
  // ✅ TAMANHOS BRASILEIROS E INTERNACIONAIS COMPLETOS
  ['xs', 'xp', 'pp', 's', 'p', 'm', 'l', 'xl', 'xxl', '2xl', 'xxxl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl',
   // Tamanhos brasileiros básicos
   'rn', 'recém-nascido', 'recém nascido', 'recem-nascido', 'recem nascido', 'rn/pp',
   'pp', 'pequeno', 'extra pequeno', 'extra-pequeno',
   'p', 'pequeno',
   'm', 'médio', 'medio', 'medium',
   'g', 'grande', 'large',
   
   // ✅ SEQUÊNCIA COMPLETA DE TAMANHOS GRANDES BRASILEIROS
   'gg', 'extra grande', 'extra-grande', 'extra large', 'extra-large',
   'xgg', 'extra extra grande', 'extra-extra-grande',
   '3gg', 'triplo g', 'triplo-g', 'triple g', 'triple-g',
   '4gg', 'quadruplo g', 'quadruplo-g', 'quadruple g', 'quadruple-g',
   '5gg', 'quintuplo g', 'quintuplo-g', 'quintuple g', 'quintuple-g',
   '6gg', 'sextuplo g', 'sextuplo-g', 'sextuple g', 'sextuple-g',
   '7gg', 'septuplo g', 'septuplo-g', 'septuple g', 'septuple-g',
   '8gg', 'octuplo g', 'octuplo-g', 'octuple g', 'octuple-g',
   
   // ✅ SEQUÊNCIA COMPLETA DE TAMANHOS ESPECIAIS BRASILEIROS
   'eg', 'especial grande', 'especial-grande',
   'xeg', 'extra especial grande', 'extra-especial-grande',
   'egg', 'especial extra grande', 'especial-extra-grande',
   'xegg', 'extra especial extra grande', 'extra-especial-extra-grande',
   '3egg', 'triplo especial extra grande', 'triplo-especial-extra-grande',
   '4egg', 'quadruplo especial extra grande', 'quadruplo-especial-extra-grande',
   '5egg', 'quintuplo especial extra grande', 'quintuplo-especial-extra-grande',
   
   // Variações adicionais de escrita para tamanhos grandes
   '2gg', 'duplo g', 'duplo-g', 'double g', 'double-g',
   'xxgg', 'extra extra gg', 'extra-extra-gg',
   'xxxgg', 'triplo extra gg', 'triplo-extra-gg',
   
   // Tamanhos numéricos brasileiros (roupas)
   '36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56', '58', '60', '62', '64', '66', '68', '70', '72', '74', '76', '78', '80',
   // Tamanhos de calçados brasileiros
   '33', '34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47', '48', '49', '50',
   
   // Tamanhos internacionais específicos
   'xs/pp', 's/p', 'm/m', 'l/g', 'xl/gg', 'xxl/xgg', 'xxxl/3gg',
   // Variações de escrita
   'extra small', 'extra-small', 'extrasmall',
   'small', 'medium', 'large', 
   'extra large', 'extra-large', 'extralarge',
   'double xl', 'double-xl', 'doublexl',
   'triple xl', 'triple-xl', 'triplexl',
   'quadruple xl', 'quadruple-xl', 'quadruplexl',
   'quintuple xl', 'quintuple-xl', 'quintuplexl',
   
   // Tamanhos específicos femininos/masculinos
   'plus size', 'plus-size', 'plussize', 'tamanho grande', 'tam grande',
   'super size', 'super-size', 'supersize', 'mega size', 'mega-size', 'megasize',
   
   // Tamanhos de lingerie/íntimos
   'pp/xs', 'p/s', 'm/m', 'g/l', 'gg/xl', 'xgg/xxl', '3gg/xxxl',
   
   // Variações com números para tamanhos grandes
   '1g', '2g', '3g', '4g', '5g', '6g', '7g', '8g', '9g', '10g',
   'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10',
   
   // Tamanhos especiais brasileiros adicionais
   'mega', 'super', 'ultra', 'hiper', 'maxi', 'max',
   'mega g', 'mega-g', 'super g', 'super-g', 'ultra g', 'ultra-g',
   'hiper g', 'hiper-g', 'maxi g', 'maxi-g', 'max g', 'max-g'
   
  ].includes(lowerValue) ||
  lowerValue.match(/^(extra\s*)?(small|medium|large|pequeno|médio|medio|grande)/i) ||
  lowerValue.match(/^\d+(cm|mm|pol|inch|polegada|polegadas)$/i) ||
  lowerValue.match(/^tam\s*(pp|p|m|g|gg|xgg|3gg|4gg|5gg|6gg|7gg|8gg|eg|egg|xs|s|l|xl|xxl|xxxl)/i) ||
  lowerValue.match(/^tamanho\s*(pp|p|m|g|gg|xgg|3gg|4gg|5gg|6gg|7gg|8gg|eg|egg|xs|s|l|xl|xxl|xxxl|pequeno|médio|medio|grande)/i) ||
  // ✅ REGEX PARA DETECTAR PADRÕES DE TAMANHOS GRANDES NUMERADOS
  lowerValue.match(/^(\d+)?g{2,}$/i) || // Detecta 3gg, 4gg, 5gg, etc.
  lowerValue.match(/^(\d+)?egg$/i) || // Detecta 3egg, 4egg, 5egg, etc.
  lowerValue.match(/^x{1,}egg$/i) || // Detecta xegg, xxegg, etc.
  lowerValue.match(/^(triplo|quadruplo|quintuplo|sextuplo|septuplo|octuplo)\s*(g|gg|egg)/i) ||
  lowerValue.match(/^(triple|quadruple|quintuple|sextuple|septuple|octuple)\s*(g|gg|xl)/i)
) {
  categories.sizes_adult.values.push(valueData);
}
else if (
  // ✅ CORES EM PORTUGUÊS, INGLÊS E ESPANHOL COMPLETAS
  [
    // Cores básicas - Português
    'vermelho', 'azul', 'verde', 'preto', 'branco', 'amarelo', 'rosa', 'roxo', 'laranja', 'marrom', 'cinza',
    'violeta', 'lilás', 'lilas', 'bege', 'creme', 'dourado', 'prateado', 'bronze', 'coral', 'salmão', 'salmao',
    'turquesa', 'ciano', 'magenta', 'bordô', 'bordo', 'vinho', 'mostarda', 'oliva', 'cáqui', 'caqui',
    'índigo', 'indigo', 'pêssego', 'pessego', 'lavanda', 'menta', 'lima', 'fúcsia', 'fucsia',
    
    // Cores básicas - Inglês
    'red', 'blue', 'green', 'black', 'white', 'yellow', 'pink', 'purple', 'orange', 'brown', 'gray', 'grey',
    'violet', 'lilac', 'beige', 'cream', 'gold', 'silver', 'bronze', 'coral', 'salmon',
    'turquoise', 'cyan', 'magenta', 'burgundy', 'wine', 'mustard', 'olive', 'khaki',
    'indigo', 'peach', 'lavender', 'mint', 'lime', 'fuchsia', 'navy', 'maroon',
    'aqua', 'teal', 'ivory', 'tan', 'plum', 'crimson', 'scarlet', 'emerald', 'sapphire',
    
    // Cores básicas - Espanhol
    'rojo', 'azul', 'verde', 'negro', 'blanco', 'amarillo', 'rosa', 'púrpura', 'purpura', 'naranja', 'marrón', 'marron', 'gris',
    'violeta', 'lila', 'beige', 'crema', 'dorado', 'plateado', 'bronce', 'coral', 'salmón', 'salmon',
    'turquesa', 'cian', 'magenta', 'burdeos', 'vino', 'mostaza', 'oliva', 'caqui',
    'índigo', 'indigo', 'melocotón', 'melocoton', 'lavanda', 'menta', 'lima', 'fucsia',
    
    // Variações e tons específicos - Português
    'azul marinho', 'azul-marinho', 'azul claro', 'azul-claro', 'azul escuro', 'azul-escuro',
    'verde claro', 'verde-claro', 'verde escuro', 'verde-escuro', 'verde militar', 'verde-militar',
    'vermelho claro', 'vermelho-claro', 'vermelho escuro', 'vermelho-escuro',
    'rosa claro', 'rosa-claro', 'rosa escuro', 'rosa-escuro', 'rosa choque', 'rosa-choque',
    'cinza claro', 'cinza-claro', 'cinza escuro', 'cinza-escuro', 'cinza chumbo', 'cinza-chumbo',
    'amarelo claro', 'amarelo-claro', 'amarelo escuro', 'amarelo-escuro',
    'roxo claro', 'roxo-claro', 'roxo escuro', 'roxo-escuro',
    'laranja claro', 'laranja-claro', 'laranja escuro', 'laranja-escuro',
    'marrom claro', 'marrom-claro', 'marrom escuro', 'marrom-escuro',
    'off white', 'off-white', 'branco gelo', 'branco-gelo', 'gelo',
    'preto fosco', 'preto-fosco', 'preto brilhante', 'preto-brilhante',
    
    // Variações e tons específicos - Inglês
    'navy blue', 'navy-blue', 'light blue', 'light-blue', 'dark blue', 'dark-blue', 'sky blue', 'sky-blue',
    'light green', 'light-green', 'dark green', 'dark-green', 'forest green', 'forest-green', 'military green', 'military-green',
    'light red', 'light-red', 'dark red', 'dark-red', 'bright red', 'bright-red',
    'light pink', 'light-pink', 'dark pink', 'dark-pink', 'hot pink', 'hot-pink', 'baby pink', 'baby-pink',
    'light gray', 'light-gray', 'light grey', 'light-grey', 'dark gray', 'dark-gray', 'dark grey', 'dark-grey',
    'light yellow', 'light-yellow', 'dark yellow', 'dark-yellow', 'bright yellow', 'bright-yellow',
    'light purple', 'light-purple', 'dark purple', 'dark-purple',
    'light orange', 'light-orange', 'dark orange', 'dark-orange', 'bright orange', 'bright-orange',
    'light brown', 'light-brown', 'dark brown', 'dark-brown',
    'off white', 'off-white', 'cream white', 'cream-white',
    'matte black', 'matte-black', 'glossy black', 'glossy-black',
    
    // Variações e tons específicos - Espanhol
    'azul marino', 'azul-marino', 'azul claro', 'azul-claro', 'azul oscuro', 'azul-oscuro',
    'verde claro', 'verde-claro', 'verde oscuro', 'verde-oscuro', 'verde militar', 'verde-militar',
    'rojo claro', 'rojo-claro', 'rojo oscuro', 'rojo-oscuro',
    'rosa claro', 'rosa-claro', 'rosa oscuro', 'rosa-oscuro', 'rosa fuerte', 'rosa-fuerte',
    'gris claro', 'gris-claro', 'gris oscuro', 'gris-oscuro',
    'amarillo claro', 'amarillo-claro', 'amarillo oscuro', 'amarillo-oscuro',
    'púrpura claro', 'purpura-claro', 'púrpura oscuro', 'purpura-oscuro',
    'naranja claro', 'naranja-claro', 'naranja oscuro', 'naranja-oscuro',
    'marrón claro', 'marron-claro', 'marrón oscuro', 'marron-oscuro',
    'blanco roto', 'blanco-roto', 'blanco hielo', 'blanco-hielo',
    'negro mate', 'negro-mate', 'negro brillante', 'negro-brillante',
    
    // Cores especiais e metálicas
    'ouro', 'prata', 'cobre', 'bronze', 'dourado', 'prateado', 'acobreado',
    'gold', 'silver', 'copper', 'bronze', 'golden', 'metallic', 'chrome',
    'oro', 'plata', 'cobre', 'bronce', 'dorado', 'plateado', 'metálico', 'metalico',
    
    // Cores neon e vibrantes
    'neon', 'neon verde', 'neon-verde', 'neon rosa', 'neon-rosa', 'neon amarelo', 'neon-amarelo',
    'neon green', 'neon-green', 'neon pink', 'neon-pink', 'neon yellow', 'neon-yellow',
    'neón verde', 'neon-verde', 'neón rosa', 'neon-rosa', 'neón amarillo', 'neon-amarillo',
    'fluorescente', 'fluo', 'highlighter', 'electric', 'elétrico', 'electrico',
    
    // Padrões que podem indicar cores
    'multicolorido', 'multicolor', 'multi-color', 'colorido', 'estampado', 'tie-dye', 'tie dye',
    'arco-íris', 'arco iris', 'rainbow', 'arcoíris', 'arcoiris'
    
  ].includes(lowerValue) ||
  lowerValue.includes('color') || lowerValue.includes('cor') || lowerValue.includes('colour') ||
  lowerValue.match(/^(cor|color|colour)\s/i) ||
  lowerValue.match(/\s(cor|color|colour)$/i) ||
  // Padrões para identificar descrições de cores
  lowerValue.match(/(claro|clara|escuro|escura|light|dark|bright|pale|deep|vivid|intenso|intensa)/i)
) {
  categories.colors.values.push(valueData);
}
      else {
        categories.other.values.push(valueData);
      }
    });

    return categories;
  }, []);

  // Removed determineOptionPosition and computeExtraPricesForOption as they are no longer needed
  // with the new analysis structure.

  // ✅ INICIALIZAÇÃO COM DIAGNÓSTICO DE DADOS
  useEffect(() => {
    if (analysis?.optionsUsed) {
      console.log('🔄 VariantManagementForm: Inicializando com análise...');
      console.log('📊 Dados da análise:', {
        optionsCount: Object.keys(analysis.optionsUsed).length,
        totalVariants: analysis.totalVariants,
        productsAnalyzed: analysis.productsAnalyzed,
        debugInfo: analysis.debugInfo
      });
      
      const initialSettings = {};
      const initialExpanded = {};
      
      Object.entries(analysis.optionsUsed).forEach(([optionName, optionData]) => {
        console.log(`\n⚙️ Processando opção: ${optionName}`);
        console.log(`   - Contagem: ${optionData.count}`);
        console.log(`   - Valores únicos: ${optionData.originalOrder?.length || 0}`);
        console.log(`   - Análise de preços: ${Object.keys(optionData.priceAnalysis || {}).length} valores`);
        
        const originalOrder = optionData.originalOrder || optionData.values || [];
        
        const categories = categorizeVariantValues(optionData.values || [], originalOrder);
        const organizedValues = {};
        
        Object.entries(categories).forEach(([categoryKey, categoryData]) => {
          if (categoryData.values.length > 0) {
            console.log(`   📂 Categoria ${categoryKey}: ${categoryData.values.length} valores`);
            
            organizedValues[categoryKey] = {
              ...categoryData,
              values: categoryData.values.map((item, categoryIndex) => {
                // ✅ USAR DADOS REAIS DA ANÁLISE DE PREÇOS
                const priceData = optionData.priceAnalysis?.[item.value] || {
                  extraPrice: 0,
                  averagePrice: 0,
                  hasSignificantExtra: false,
                  variantCount: 0,
                  minPrice: 0,
                  maxPrice: 0,
                  analysis: 'Sem dados de análise'
                };

                const realExtraPrice = priceData.extraPrice || 0;

                console.log(`     💰 Valor "${item.value}": preço extra R$ ${realExtraPrice.toFixed(2)} (${priceData.variantCount} variants) - ${priceData.analysis}`);

                return {
                  id: `${optionName}_${categoryKey}_${item.value}_${item.shopifyIndex}`,
                  originalName: item.value,
                  newName: item.value,
                  extraPrice: realExtraPrice,
                  originalExtraPrice: realExtraPrice,
                  enabled: false,
                  order: categoryIndex,
                  isNew: false,
                  category: categoryKey,
                  shopifyIndex: item.shopifyIndex,
                  priceData: priceData
                };
              })
            };
          }
        });
        
        initialSettings[optionName] = {
          titleEnabled: false,
          newTitle: optionName,
          originalTitle: optionName,
          productCount: optionData.count || 0,
          originalOrder: originalOrder,
          categorizedValues: organizedValues,
          position: optionData.position || 1,
          totalVariantsAnalyzed: Object.values(optionData.priceAnalysis || {})
            .reduce((sum, data) => sum + (data.variantCount || 0), 0)
        };
        initialExpanded[optionName] = false;
      });
      
      console.log('✅ Configurações inicializadas para', Object.keys(initialSettings).length, 'opções');
      setVariantSettings(initialSettings);
      setExpandedOptions(initialExpanded);
    }
  }, [analysis, categorizeVariantValues]); // Removed `computeExtraPricesForOption` and `window.allShopifyProducts` from dependencies

  useEffect(() => {
    const handleOperationComplete = () => {
      setShowSummary(false);
    };

    window.addEventListener('variantOperationComplete', handleOperationComplete);
    return () => {
      window.removeEventListener('variantOperationComplete', handleOperationComplete);
    };
  }, []);

  useEffect(() => {
    let count = 0;
    
    Object.values(variantSettings).forEach(option => {
      if (option.titleEnabled && option.newTitle !== option.originalTitle) {
        count++;
      }
      
      if (option.categorizedValues) {
        Object.values(option.categorizedValues).forEach(category => {
          // ✅ VERIFICAÇÃO DE SEGURANÇA: Garantir que values é um array
          const categoryValues = Array.isArray(category.values) ? category.values : [];
          
          // ✅ CONTAR CORRETAMENTE CADA VALOR INDIVIDUAL QUE FOI REORDENADO
          const reorderedValues = categoryValues.filter(v => v && v.orderChanged);
          if (reorderedValues.length > 0) {
            count += reorderedValues.length; // Somar cada valor reordenado
          }
          
          categoryValues.forEach(value => {
            if (value && value.enabled) {
              if (value.isNew) {
                if (value.newName && value.newName.trim()) count++;
              } else {
                const nameChanged = value.newName !== value.originalName;
                const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;
                if (nameChanged || priceChanged) count++;
              }
            }
          });
        });
      }
    });
    
    setPendingChangesCount(count);
    
    if (count > 0 && !showSummary) {
      setShowSummary(true);
    }
  }, [variantSettings, showSummary]);

  const handleTitleChange = useCallback((optionName, field, value) => {
    setVariantSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        [field]: value
      }
    }));
  }, []);

  const handleValueChange = useCallback((optionName, categoryKey, valueId, field, value) => {
    setVariantSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        categorizedValues: {
          ...prev[optionName].categorizedValues,
          [categoryKey]: {
            ...prev[optionName].categorizedValues[categoryKey],
            values: prev[optionName].categorizedValues[categoryKey].values.map(v => 
              v.id === valueId ? { ...v, [field]: value } : v
            )
          }
        }
      }
    }));
  }, []);

  const handleAddValue = useCallback((optionName, categoryKey) => {
    const currentValues = variantSettings[optionName]?.categorizedValues?.[categoryKey]?.values || [];
  
  // ✅ USAR A ORDEM ATUAL REAL (não o length, mas o próximo índice disponível)
  const nextOrder = currentValues.length > 0 ? Math.max(...currentValues.map(v => v.order || 0)) + 1 : 0;
  
  const newValue = {
    id: `${optionName}_${categoryKey}_new_${Date.now()}`,
    originalName: "",
    newName: "",
    extraPrice: 0,
    originalExtraPrice: 0,
    enabled: true,
    order: nextOrder, // ✅ ORDEM BASEADA NA POSIÇÃO ATUAL
    isNew: true,
    category: categoryKey,
    shopifyIndex: -1,
    priceData: {
      averagePrice: 0,
      variantCount: 0,
      hasSignificantExtra: false,
      minPrice: 0,
      maxPrice: 0,
      analysis: 'Novo valor'
    }
  };

  console.log(`🆕 Criando novo valor com ordem: ${nextOrder}`);

  setVariantSettings(prev => ({
    ...prev,
    [optionName]: {
      ...prev[optionName],
      categorizedValues: {
        ...prev[optionName].categorizedValues,
        [categoryKey]: {
          ...prev[optionName].categorizedValues[categoryKey],
          values: [...prev[optionName].categorizedValues[categoryKey].values, newValue]
        }
      }
    }
  }));

  setTimeout(() => {
    const container = valuesContainerRef.current[`${optionName}_${categoryKey}`];
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, 100);
}, [variantSettings]);

  const handleRemoveValue = useCallback((optionName, categoryKey, valueId) => {
    setVariantSettings(prev => ({
      ...prev,
      [optionName]: {
        ...prev[optionName],
        categorizedValues: {
          ...prev[optionName].categorizedValues,
          [categoryKey]: {
            ...prev[optionName].categorizedValues[categoryKey],
            values: prev[optionName].categorizedValues[categoryKey].values.filter(v => v.id !== valueId)
          }
        }
      }
    }));
  }, []);

  // ✅ FUNÇÃO CORRIGIDA COM VALIDAÇÃO ADICIONAL
  const moveValue = useCallback((optionName, categoryKey, dragIndex, dropIndex) => {
    setVariantSettings(prev => {
      // ✅ VERIFICAÇÃO DE SEGURANÇA: Garantir que a categoria e os valores existem
      const category = prev[optionName]?.categorizedValues?.[categoryKey];
      if (!category || !Array.isArray(category.values)) {
        console.error("Tentativa de mover valor em uma categoria inválida ou sem array de valores.", { optionName, categoryKey });
        return prev; // Retorna o estado anterior se a categoria/valores não existirem
      }

      const values = [...category.values];
      const draggedValue = values[dragIndex];

      if (!draggedValue) {
        console.error("Tentativa de mover um valor indefinido.", { dragIndex });
        return prev; // Retorna o estado anterior se o item arrastado for inválido
      }
      
      values.splice(dragIndex, 1);
      values.splice(dropIndex, 0, draggedValue);
      
      const updatedValues = values.map((value, index) => ({
        ...value,
        order: index,
        orderChanged: true
      }));

      return {
        ...prev,
        [optionName]: {
          ...prev[optionName],
          categorizedValues: {
            ...prev[optionName].categorizedValues,
            [categoryKey]: {
              ...category, // Usa a cópia segura da categoria
              values: updatedValues,
              orderChanged: true
            }
          }
        }
      };
    });
  }, []);

  const handleDragStart = useCallback((e, optionName, categoryKey, index) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ optionName, categoryKey, index }));
    e.dataTransfer.effectAllowed = 'move';
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback((e, optionName, categoryKey, dropIndex) => {
    e.preventDefault();
    const data = JSON.parse(e.dataTransfer.getData('text/plain'));
    
    if (data.optionName === optionName && data.categoryKey === categoryKey && data.index !== dropIndex) {
      moveValue(optionName, categoryKey, data.index, dropIndex);
    }
  }, [moveValue]);

  const toggleExpanded = useCallback((optionName) => {
    setExpandedOptions(prev => ({
      ...prev,
      [optionName]: !prev[optionName]
    }));
  }, []);

  const hasEffectiveChange = useCallback((value) => {
    if (value.isNew) return value.newName.trim().length > 0;
    
    const nameChanged = value.newName !== value.originalName;
    const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;
    const orderChanged = value.orderChanged;
    
    return nameChanged || priceChanged || orderChanged;
  }, []);

  // ✅ FUNÇÃO ATUALIZADA PARA GERAR DADOS COM VARIANT PRICE E COMPARE AT PRICE
  const buildSubmitData = useCallback(() => {
    const submitData = {
    titleChanges: {},
    valueChanges: {},
    newValues: {},
    removedValues: {},
    orderChanges: {},
    priceUpdates: {} 
  };

  Object.entries(variantSettings).forEach(([optionName, option]) => {
    if (option.titleEnabled && option.newTitle !== option.originalTitle) {
      submitData.titleChanges[optionName] = option.newTitle;
    }

    const valueChanges = {};
    const newValues = [];
    const priceUpdates = {};
    let hasOrderChanges = false;
    const allOrderedValues = [];

    if (option.categorizedValues) {
      // ✅ MANTER A ORDEM EXATA COMO ESTÁ NA INTERFACE
      const allValuesWithOrder = [];
      
      // Coletar todos os valores de todas as categorias
      Object.entries(option.categorizedValues).forEach(([categoryKey, category]) => {
        const categoryValues = Array.isArray(category.values) ? category.values : [];
        
        categoryValues.forEach(value => {
          if (!value) return;
          
          allValuesWithOrder.push({
            ...value,
            categoryKey: categoryKey,
            finalOrder: value.order || 0 // ✅ USAR A ORDEM ATUAL DO VALOR
          });
        });
      });

      // ✅ ORDENAR PELA ORDEM ATUAL (não reorganizar)
      allValuesWithOrder.sort((a, b) => (a.finalOrder || 0) - (b.finalOrder || 0));

      // Verificar se houve mudanças de ordem
      const originalOrder = option.originalOrder || [];
      const currentOrder = allValuesWithOrder.map(v => v.isNew ? v.newName : v.originalName).filter(name => name);
      
      if (JSON.stringify(originalOrder) !== JSON.stringify(currentOrder) || 
          allValuesWithOrder.some(v => v.orderChanged)) {
        hasOrderChanges = true;
        console.log(`🔄 Ordem detectada para ${optionName}:`, currentOrder);
      }

      // Processar cada valor mantendo a ordem
      allValuesWithOrder.forEach((value, finalIndex) => {
        const finalName = value.isNew ? value.newName : value.originalName;
        
        allOrderedValues.push({
          name: finalName,
          newOrder: finalIndex, // ✅ ÍNDICE FINAL BASEADO NA ORDEM ATUAL
          isNew: value.isNew,
          category: value.category,
          shopifyIndex: value.shopifyIndex,
          currentOrder: finalIndex,
          wasReordered: value.orderChanged || hasOrderChanges
        });

        if (value.enabled) {
          if (value.isNew) {
            if (value.newName && value.newName.trim()) {
              newValues.push({
                name: value.newName,
                extraPrice: value.extraPrice,
                order: finalIndex, // ✅ MANTER A POSIÇÃO EXATA
                category: value.category,
                shopifyIndex: value.shopifyIndex
              });
              console.log(`🆕 Novo valor "${value.newName}" será criado na posição ${finalIndex}`);
            }
          } else {
            const nameChanged = value.newName !== value.originalName;
            const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;
            
            if (nameChanged || priceChanged || value.orderChanged) {
              valueChanges[value.originalName] = {
                newName: value.newName,
                extraPrice: value.extraPrice,
                originalExtraPrice: value.originalExtraPrice || 0,
                order: finalIndex, // ✅ MANTER A POSIÇÃO EXATA
                category: value.category,
                shopifyIndex: value.shopifyIndex
              };

              if (priceChanged) {
                priceUpdates[value.originalName] = {
                  newExtraPrice: value.extraPrice,
                  originalExtraPrice: value.originalExtraPrice || 0,
                  updateVariantPrice: true,
                  updateCompareAtPrice: true
                };
              }
            }
          }
        }
      });
    }

    if (hasOrderChanges) {
      submitData.orderChanges[optionName] = allOrderedValues;
    }

    if (Object.keys(valueChanges).length > 0) {
      submitData.valueChanges[optionName] = valueChanges;
    }
    if (newValues.length > 0) {
      submitData.newValues[optionName] = newValues;
    }
    if (Object.keys(priceUpdates).length > 0) {
      submitData.priceUpdates[optionName] = priceUpdates;
    }
  });

  console.log('📤 Dados para processamento com ordem preservada:', submitData);
  return submitData;
}, [variantSettings]);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();

    const errors = [];
    
    Object.entries(variantSettings).forEach(([optionName, option]) => {
      if (option.titleEnabled && !option.newTitle.trim()) {
        errors.push(`Título da opção "${optionName}" não pode estar vazio`);
      }
      
      if (option.categorizedValues) {
        Object.values(option.categorizedValues).forEach(category => {
          // ✅ VERIFICAÇÃO DE SEGURANÇA: Garantir que values é um array
          const categoryValues = Array.isArray(category.values) ? category.values : [];
          categoryValues.forEach(value => {
            if (value && value.enabled) {
              if (!value.newName.trim()) {
                errors.push(`Nome do valor não pode estar vazio na opção "${optionName}"`);
              }
              if (value.extraPrice < 0) {
                errors.push(`Preço extra deve ser maior ou igual a zero na opção "${optionName}"`);
              }
            }
          });

          const enabledValues = categoryValues.filter(v => v && v.enabled);
          const names = enabledValues.map(v => v.newName.trim().toLowerCase());
          if (names.length !== [...new Set(names)].length) {
            errors.push(`Valores duplicados encontrados na opção "${optionName}"`);
          }
        });
      }
    });

    if (errors.length > 0) {
      alert("Erros encontrados:\n" + errors.join("\n"));
      return;
    }

    if (pendingChangesCount === 0) {
      alert("Selecione pelo menos uma alteração para aplicar");
      return;
    }

    const submitData = buildSubmitData();
    onSubmit(submitData);
  }, [variantSettings, pendingChangesCount, onSubmit, buildSubmitData]);

  const getChangeSummary = useMemo(() => {
    let titleChanges = 0;
    let valueChanges = 0;
    let newValues = 0;
    let orderChanges = 0;

    Object.values(variantSettings).forEach(option => {
      if (option.titleEnabled && option.newTitle !== option.originalTitle) {
        titleChanges++;
      }
      
      if (option.categorizedValues) {
        Object.values(option.categorizedValues).forEach(category => {
          // ✅ VERIFICAÇÃO DE SEGURANÇA: Garantir que values é um array
          const categoryValues = Array.isArray(category.values) ? category.values : [];
          
          // ✅ CONTAR CORRETAMENTE CADA VALOR REORDENADO
          const reorderedValues = categoryValues.filter(v => v && v.orderChanged);
          orderChanges += reorderedValues.length;
          
          categoryValues.forEach(value => {
            if (value && value.enabled) {
              if (value.isNew && value.newName && value.newName.trim()) {
                newValues++;
              } else {
                const nameChanged = value.newName !== value.originalName;
                const priceChanged = Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01;
                if (nameChanged || priceChanged) valueChanges++;
              }
            }
          });
        });
      }
    });

    return { titleChanges, valueChanges, newValues, orderChanges };
  }, [variantSettings]);

  // Removed renderPriceInfo as per instructions
  // const renderPriceInfo = useCallback((value) => {
  //   if (!value.priceData) return null;

  //   const { priceData, extraPrice, originalExtraPrice } = value;

  //   return (
  //     <div className="text-xs space-y-1 mt-2">
  //       {/* ✅ PREÇO EXTRA REAL DETECTADO */}
  //       {originalExtraPrice > 0 && (
  //         <div className="flex items-center gap-1 text-green-400">
  //           <span>🧠</span>
  //           <span>Preço extra detectado: +R$ {originalExtraPrice.toFixed(2)}</span>
  //         </div>
  //       )}
        
  //       {/* ✅ INFORMAÇÕES DE ANÁLISE */}
  //       {priceData.variantCount > 0 && (
  //         <div className="text-gray-400">
  //           📊 Baseado em {priceData.variantCount} variante{priceData.variantCount > 1 ? 's' : ''}
  //           {priceData.averagePrice > 0 && ` • Preço médio: R$ ${priceData.averagePrice.toFixed(2)}`}
  //         </div>
  //       )}

  //       {/* ✅ MOSTRAR SE PREÇO FOI ALTERADO PELO USUÁRIO */}
  //       {Math.abs(extraPrice - originalExtraPrice) > 0.01 && (
  //         <div className="text-yellow-400">
  //           🔄 Alterado de R$ {originalExtraPrice.toFixed(2)} para R$ {extraPrice.toFixed(2)}
  //         </div>
  //       )}

  //       {/* ✅ INDICAR SE NÃO FOI ENCONTRADO PREÇO EXTRA */}
  //       {originalExtraPrice === 0 && priceData.variantCount > 0 && (
  //         <div className="text-gray-500">
  //           ⚪ Sem preço extra detectado (mesmo preço que outras variantes)
  //         </div>
  //       )}
  //     </div>
  //   );
  // }, []);

  // ✅ DIAGNÓSTICO DE ANÁLISE PARA DEBUG
  if (!analysis) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Edit3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-lg mb-2">Análise não carregada</p>
        <p className="text-sm">Execute uma análise de variantes para começar</p>
        <div className="mt-4 p-4 bg-gray-800 rounded-lg text-left text-xs">
          <p className="font-bold">🔍 Debug Info:</p>
          <p>window.allShopifyProducts: {window.allShopifyProducts?.length || 0} produtos</p>
          <p>localStorage products: {!!localStorage.getItem('shopify_all_products') ? 'Sim' : 'Não'}</p>
        </div>
      </div>
    );
  }

  // ✅ MOSTRAR INFORMAÇÕES DE DEBUG SE ANÁLISE ESTÁ VAZIA
  if (analysis && Object.keys(analysis.optionsUsed || {}).length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Edit3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
        <p className="text-lg mb-2">Nenhuma opção encontrada para análise</p>
        <p className="text-sm">Os produtos selecionados não possuem variants com opções válidas</p>
        <div className="mt-4 p-4 bg-gray-800 rounded-lg text-left text-xs">
          <p className="font-bold">🔍 Debug da Análise:</p>
          <p>Produtos analisados: {analysis.productsAnalyzed || 0}</p>
          <p>Total de variants: {analysis.totalVariants || 0}</p>
          <p>Produtos com variants: {analysis.debugInfo?.productsWithVariants || 0}</p>
          <p>Produtos com options: {analysis.debugInfo?.productsWithOptions || 0}</p>
          <p>Variants processadas: {analysis.debugInfo?.totalVariantsProcessed || 0}</p>
          <p>Opções encontradas: [{analysis.debugInfo?.optionsFound?.join(', ') || 'Nenhuma'}]</p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="text-center space-y-3">
        {analysis?.totalVariants && analysis?.productsAnalyzed && (
          <Badge className="bg-blue-900 text-blue-300 text-sm px-3 py-1">
            📊 {analysis.totalVariants} variantes analisadas de {analysis.productsAnalyzed} produtos
          </Badge>
        )}
        {pendingChangesCount > 0 && (
          <Badge className="bg-orange-900 text-orange-300 text-sm px-3 py-1">
            {pendingChangesCount} alterações pendentes • Processamento Automático
          </Badge>
        )}
      </div>

      <div className="space-y-4">
        {Object.entries(variantSettings).map(([optionName, option]) => (
          <Card key={optionName} className="bg-gray-800 border-gray-700">
            <CardHeader 
              className="cursor-pointer hover:bg-gray-750 transition-colors"
              onClick={() => toggleExpanded(optionName)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Tag className="w-5 h-5 text-orange-400" />
                  <CardTitle className="text-lg text-white">
                    {option.titleEnabled ? option.newTitle : option.originalTitle}
                  </CardTitle>
                  <Badge className="bg-gray-700 text-gray-300">
                    {option.productCount} produtos
                  </Badge>
                  {option.categorizedValues && (
                    <Badge className="bg-blue-900 text-blue-300">
                      {Object.keys(option.categorizedValues).length} categorias
                    </Badge>
                  )}
                  {option.totalVariantsAnalyzed > 0 && (
                    <Badge className="bg-purple-900 text-purple-300 text-xs">
                      {option.totalVariantsAnalyzed} variantes
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(option.titleEnabled || (option.categorizedValues && Object.values(option.categorizedValues).some(cat => Array.isArray(cat.values) && cat.values.some(v => v && v.enabled && hasEffectiveChange(v))))) && (
                    <Badge className="bg-orange-900 text-orange-300">
                      Modificado
                    </Badge>
                  )}
                  {expandedOptions[optionName] ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </div>
            </CardHeader>

            {expandedOptions[optionName] && (
              <CardContent className="space-y-6">
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id={`title_${optionName}`}
                        checked={option.titleEnabled}
                        onCheckedChange={(checked) => handleTitleChange(optionName, 'titleEnabled', checked)}
                        className="border-gray-600"
                      />
                      <Label 
                        htmlFor={`title_${optionName}`} 
                        className={`text-sm font-semibold cursor-pointer ${
                          option.titleEnabled ? 'text-white' : 'text-gray-400'
                        }`}
                      >
                        Renomear título da opção
                      </Label>
                    </div>
                    
                    {option.titleEnabled && (
                      <div className="ml-6 space-y-2">
                        <Label className="text-xs text-gray-400">Novo título</Label>
                        <Input
                          value={option.newTitle}
                          onChange={(e) => handleTitleChange(optionName, 'newTitle', e.target.value)}
                          placeholder={`Ex: ${optionName === 'Cor' ? 'Color' : optionName === 'Tamanho' ? 'Size' : 'New Name'}`}
                          className="bg-white text-black border-gray-600 focus:border-orange-500"
                        />
                        <p className="text-xs text-gray-500">
                          Afetará {option.productCount} produtos • Será aplicado automaticamente
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {option.categorizedValues && Object.entries(option.categorizedValues).map(([categoryKey, categoryData]) => (
                  <div key={categoryKey} className={`rounded-lg border-2 ${categoryData.color}`}>
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <categoryData.icon className="w-5 h-5 text-white" />
                          <Label className="text-sm font-semibold text-white">
                            {categoryData.title}
                          </Label>
                          <Badge className="bg-white/20 text-white text-xs">
                            {categoryData.values.length} valores
                          </Badge>
                          {(categoryData.orderChanged || Array.isArray(categoryData.values) && categoryData.values.some(v => v && v.orderChanged)) && (
                            <Badge className="bg-yellow-900 text-yellow-300 text-xs">
                              Ordem alterada
                            </Badge>
                          )}
                        </div>
                        <Button
                          type="button"
                          onClick={() => handleAddValue(optionName, categoryKey)}
                          className="bg-green-600 hover:bg-green-700 text-xs px-3 py-1"
                        >
                          <Plus className="w-3 h-3 mr-1" />
                          Criar Valor
                        </Button>
                      </div>

                      <div 
                        ref={(el) => valuesContainerRef.current[`${optionName}_${categoryKey}`] = el}
                        className="space-y-2 max-h-64 overflow-y-auto"
                      >
                        {Array.isArray(categoryData.values) && categoryData.values.map((value, index) => (
                          <div 
                            key={value.id} 
                            className={`bg-black/20 rounded-lg p-3 transition-all ${
                              value.orderChanged ? 'ring-1 ring-yellow-500' : ''
                            }`}
                            draggable
                            onDragStart={(e) => handleDragStart(e, optionName, categoryKey, index)}
                            onDragOver={handleDragOver}
                            onDrop={(e) => handleDrop(e, optionName, categoryKey, index)}
                          >
                            <div className="grid grid-cols-12 gap-3 items-center">
                              <div className="col-span-1 flex items-center justify-center">
                                <GripVertical className="w-4 h-4 text-gray-500 cursor-move hover:text-gray-300" />
                              </div>
                              
                              <div className="col-span-1 flex items-center justify-center">
                                <Checkbox
                                  checked={value.enabled}
                                  onCheckedChange={(checked) => handleValueChange(optionName, categoryKey, value.id, 'enabled', checked)}
                                  className="border-gray-600"
                                />
                              </div>

                              <div className="col-span-4">
                                <Label className="text-xs text-gray-400 flex items-center gap-1 mb-1">
                                  Nome do valor
                                  {value.isNew && (
                                    <Badge className="bg-green-800 text-green-300 text-xs px-1">
                                      NOVO
                                    </Badge>
                                  )}
                                </Label>
                                <Input
                                  value={value.newName}
                                  onChange={(e) => handleValueChange(optionName, categoryKey, value.id, 'newName', e.target.value)}
                                  disabled={!value.enabled}
                                  placeholder={value.isNew ? "Nome do novo valor" : value.originalName}
                                  className="bg-white text-black border-gray-600 focus:border-orange-500 text-sm h-10"
                                />
                              </div>

                              <div className="col-span-3">
                                <Label className="text-xs text-gray-400 mb-1 block">
                                  Preço extra (R$)
                                </Label>
                                <div className="relative">
                                  <DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-gray-500" />
                                  <Input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={value.extraPrice}
                                    onChange={(e) => {
                                      const numericValue = parseFloat(e.target.value) || 0;
                                      handleValueChange(optionName, categoryKey, value.id, 'extraPrice', numericValue);
                                    }}
                                    onFocus={(e) => e.target.select()}
                                    disabled={!value.enabled}
                                    placeholder="0.00"
                                    className={`bg-white text-black border-gray-600 focus:border-orange-500 focus:ring-orange-500 text-sm pl-6 h-10 ${
                                      value.extraPrice > 0 ? 'ring-1 ring-green-500' : ''
                                    }`}
                                  />
                                </div>
                                
                                {/* Removed renderPriceInfo as per instructions */}
                              </div>

                              <div className="col-span-2 flex items-center justify-end">
                                <Button
                                  type="button"
                                  onClick={() => handleRemoveValue(optionName, categoryKey, value.id)}
                                  className="bg-red-600 hover:bg-red-700 text-xs px-2 py-1 h-8"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>

                            {value.enabled && (
                              <div className="mt-2 p-2 bg-black/30 rounded text-xs space-y-1">
                                {!hasEffectiveChange(value) && !value.isNew && (
                                  <span className="text-yellow-300 block">
                                    ⚠️ Nenhuma mudança detectada - altere o nome, preço ou ordem
                                  </span>
                                )}
                                {!value.isNew && value.newName !== value.originalName && (
                                  <span className="text-blue-300 block">
                                    🔄 "{value.originalName}" → "{value.newName}"
                                  </span>
                                )}
                                {Math.abs(value.extraPrice - (value.originalExtraPrice || 0)) > 0.01 && (
                                  <span className="text-green-300 block">
                                    💰 Variant Price: {value.originalExtraPrice > 0 ? 
                                      `R$ ${value.originalExtraPrice.toFixed(2)} → R$ ${value.extraPrice.toFixed(2)}` : 
                                      `+R$ ${value.extraPrice.toFixed(2)}`
                                    }
                                  </span>
                                )}
                                {value.isNew && value.newName.trim() && (
                                  <span className="text-yellow-300 block">
                                    ✨ Novo valor será criado: "{value.newName}"
                                  </span>
                                )}
                                {value.orderChanged && (
                                  <span className="text-purple-300 block">
                                    📋 Ordem será atualizada automaticamente
                                  </span>
                                )}
                                <span className="text-cyan-300 block">
                                  🚀 Baseado nos preços das suas variantes
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {showSummary && pendingChangesCount > 0 && (
        <Card className="bg-gray-900 border-orange-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-orange-400" />
              Alterações que serão aplicadas automaticamente
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center mb-4">
              <div className="bg-blue-900/50 rounded-lg p-3">
                <div className="text-2xl font-bold text-blue-300">{getChangeSummary.titleChanges}</div>
                <div className="text-sm text-blue-200">Títulos a Alterar</div>
              </div>
              <div className="bg-orange-900/50 rounded-lg p-3">
                <div className="text-2xl font-bold text-orange-300">{getChangeSummary.valueChanges}</div>
                <div className="text-sm text-orange-200">Valores a Modificar</div>
              </div>
              <div className="bg-green-900/50 rounded-lg p-3">
                <div className="text-2xl font-bold text-green-300">{getChangeSummary.newValues}</div>
                <div className="text-sm text-green-200">Valores a Criar</div>
              </div>
              <div className="bg-purple-900/50 rounded-lg p-3">
                <div className="text-2xl font-bold text-purple-300">{getChangeSummary.orderChanges}</div>
                <div className="text-sm text-purple-200">Ordens a Atualizar</div>
              </div>
            </div>
            
            <div className="bg-green-900/20 border border-green-600 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Edit3 className="w-4 h-4 text-green-400" />
                <span className="text-green-300 font-semibold">Processamento com Dados das Variantes</span>
              </div>
              <p className="text-green-200 text-sm">
                ✅ Preços extras extraídos dos dados das suas variantes<br/>
                📊 Análise de {analysis?.totalVariants || 0} variantes de {analysis?.productsAnalyzed || 0} produtos<br/>
                💰 Cálculo baseado na diferença entre preços de variantes<br/>
                🔄 Atualizará "Variant Price" + "Compare At Price" com base nos dados
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-gray-900 border-gray-800">
        <CardContent className="p-6">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-white font-semibold">Aplicar Todas as Alterações</p>
              <p className="text-gray-400 text-sm">Baseado nos preços das suas variantes</p>
            </div>
            <Button
              type="submit"
              disabled={isLoading || pendingChangesCount === 0}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 h-auto text-lg font-semibold"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Aplicando...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  Aplicar Agora
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}