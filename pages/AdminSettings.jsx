import React, { useState, useEffect } from "react";
import { SystemSetting } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Settings, 
  Save, 
  Download,
  Upload,
  Mail,
  Globe,
  Palette,
  Database
} from "lucide-react";

export default function AdminSettings() {
  const [settings, setSettings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setSaving] = useState(false);

  const [generalSettings, setGeneralSettings] = useState({
    app_name: "Infinity Bulk Manager",
    app_description: "Sistema de gerenciamento em massa para Shopify",
    app_version: "2.0.0",
    maintenance_mode: false,
    default_language: "pt-BR"
  });

  const [emailSettings, setEmailSettings] = useState({
    smtp_host: "",
    smtp_port: "587",
    smtp_user: "",
    smtp_password: "",
    from_email: "noreply@infinity.com",
    from_name: "Infinity System"
  });

  const [systemSettings, setSystemSettings] = useState({
    max_operations_per_user: "10",
    operation_timeout: "3600",
    max_file_size: "10485760",
    allowed_file_types: "jpg,jpeg,png,pdf,csv,xlsx",
    backup_enabled: true
  });

  const [uiSettings, setUISettings] = useState({
    default_theme: "dark",
    primary_color: "#ff6b35",
    enable_animations: true,
    items_per_page: "20"
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const settingsData = await SystemSetting.list();
      setSettings(settingsData);
      
      settingsData.forEach(setting => {
        const value = setting.type === 'boolean' ? setting.value === 'true' : setting.value;
        
        switch (setting.category) {
          case 'general':
            setGeneralSettings(prev => ({ ...prev, [setting.key]: value }));
            break;
          case 'email':
            setEmailSettings(prev => ({ ...prev, [setting.key]: value }));
            break;
          case 'system':
            setSystemSettings(prev => ({ ...prev, [setting.key]: value }));
            break;
          case 'ui':
            setUISettings(prev => ({ ...prev, [setting.key]: value }));
            break;
        }
      });
    } catch (error) {
      console.error("Erro ao carregar configurações:", error);
    }
    setIsLoading(false);
  };

  const saveSettings = async (category, settingsData) => {
    setSaving(true);
    try {
      for (const [key, value] of Object.entries(settingsData)) {
        const existingSetting = settings.find(s => s.key === key);
        
        const settingData = {
          key,
          value: String(value),
          category,
          type: typeof value === 'boolean' ? 'boolean' : 
                typeof value === 'number' ? 'number' : 'string',
          description: getSettingDescription(key)
        };

        if (existingSetting) {
          await SystemSetting.update(existingSetting.id, settingData);
        } else {
          await SystemSetting.create(settingData);
        }
      }

      await loadSettings();
      alert("Configurações salvas com sucesso!");
    } catch (error) {
      console.error("Erro ao salvar configurações:", error);
      alert("Erro ao salvar configurações");
    }
    setSaving(false);
  };

  const getSettingDescription = (key) => {
    const descriptions = {
      app_name: "Nome da aplicação",
      app_description: "Descrição da aplicação",
      app_version: "Versão atual do sistema",
      maintenance_mode: "Modo de manutenção ativo",
      default_language: "Idioma padrão do sistema",
      
      smtp_host: "Servidor SMTP para envio de emails",
      smtp_port: "Porta do servidor SMTP",
      smtp_user: "Usuário SMTP",
      smtp_password: "Senha SMTP",
      from_email: "Email remetente padrão",
      from_name: "Nome remetente padrão",
      
      max_operations_per_user: "Máximo de operações por usuário",
      operation_timeout: "Timeout das operações (segundos)",
      max_file_size: "Tamanho máximo de arquivo (bytes)",
      allowed_file_types: "Tipos de arquivo permitidos",
      backup_enabled: "Backup automático habilitado",
      
      default_theme: "Tema padrão da interface",
      primary_color: "Cor primária do sistema",
      enable_animations: "Animações habilitadas",
      items_per_page: "Items por página nas listagens"
    };
    
    return descriptions[key] || "Configuração do sistema";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <Settings className="w-16 h-16 text-orange-500 animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">Carregando configurações...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-6xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Configurações do Sistema
          </h1>
          <p className="text-gray-400 text-lg">
            Configurações gerais e avançadas do sistema
          </p>
        </div>

        {/* Tabs de configurações */}
        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="bg-gray-800 border-gray-700 grid grid-cols-4">
            <TabsTrigger value="general" className="text-white data-[state=active]:bg-orange-600">
              <Globe className="w-4 h-4 mr-2" />
              Geral
            </TabsTrigger>
            <TabsTrigger value="email" className="text-white data-[state=active]:bg-orange-600">
              <Mail className="w-4 h-4 mr-2" />
              Email
            </TabsTrigger>
            <TabsTrigger value="system" className="text-white data-[state=active]:bg-orange-600">
              <Database className="w-4 h-4 mr-2" />
              Sistema
            </TabsTrigger>
            <TabsTrigger value="ui" className="text-white data-[state=active]:bg-orange-600">
              <Palette className="w-4 h-4 mr-2" />
              Interface
            </TabsTrigger>
          </TabsList>

          {/* Configurações Gerais */}
          <TabsContent value="general">
            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Globe className="w-5 h-5 text-blue-400" />
                  Configurações Gerais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white">Nome da Aplicação</Label>
                    <Input
                      value={generalSettings.app_name}
                      onChange={(e) => setGeneralSettings({...generalSettings, app_name: e.target.value})}
                      className="bg-gray-800 border-gray-600 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-white">Versão</Label>
                    <Input
                      value={generalSettings.app_version}
                      onChange={(e) => setGeneralSettings({...generalSettings, app_version: e.target.value})}
                      className="bg-gray-800 border-gray-600 text-white"
                    />
                  </div>
                </div>
                
                <div>
                  <Label className="text-white">Descrição da Aplicação</Label>
                  <Textarea
                    value={generalSettings.app_description}
                    onChange={(e) => setGeneralSettings({...generalSettings, app_description: e.target.value})}
                    className="bg-gray-800 border-gray-600 text-white"
                  />
                </div>

                <div className="flex justify-end">
                  <Button 
                    onClick={() => saveSettings('general', generalSettings)}
                    disabled={isSaving}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {isSaving ? "Salvando..." : "Salvar Configurações"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Outras abas seguem o mesmo padrão */}
        </Tabs>

      </div>
    </div>
  );
}