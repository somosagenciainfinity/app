
import React, { useState, useEffect } from "react";
import { EmailTemplate } from "@/api/entities";
import { EmailHistory } from "@/api/entities";
import { User } from "@/api/entities";
import { SendEmail } from "@/api/integrations";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Mail, 
  Send, 
  LayoutTemplate, // Changed from Template to LayoutTemplate
  History,
  Search,
  Edit,
  Trash2
} from "lucide-react";

export default function AdminCommunication() {
  const [templates, setTemplates] = useState([]);
  const [emailHistory, setEmailHistory] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const [templateForm, setTemplateForm] = useState({
    name: "",
    subject: "",
    body: "",
    category: "transacional",
    is_active: true
  });

  const [emailForm, setEmailForm] = useState({
    to_users: "all",
    specific_emails: "",
    subject: "",
    body: ""
  });

  const [filters, setFilters] = useState({
    search: "",
    category: "all",
    status: "all"
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [templatesData, historyData, usersData] = await Promise.all([
        EmailTemplate.list("-created_date"),
        EmailHistory.list("-created_date", 100),
        User.list()
      ]);
      
      setTemplates(templatesData);
      setEmailHistory(historyData);
      setUsers(usersData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
    setIsLoading(false);
  };

  const handleCreateTemplate = async (e) => {
    e.preventDefault();
    try {
      if (editingTemplate) {
        await EmailTemplate.update(editingTemplate.id, templateForm);
      } else {
        await EmailTemplate.create(templateForm);
      }
      
      await loadData();
      setShowTemplateModal(false);
      resetTemplateForm();
    } catch (error) {
      console.error("Erro ao salvar template:", error);
      alert("Erro ao salvar template");
    }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    setIsSending(true);

    try {
      let recipients = [];

      if (emailForm.to_users === "all") {
        recipients = users.map(u => ({ email: u.email, name: u.full_name || u.email }));
      } else if (emailForm.to_users === "active") {
        recipients = users.filter(u => u.status === 'active')
          .map(u => ({ email: u.email, name: u.full_name || u.email }));
      } else if (emailForm.to_users === "specific") {
        const emails = emailForm.specific_emails.split(',').map(e => e.trim());
        recipients = emails.map(email => ({ email, name: email }));
      }

      for (const recipient of recipients) {
        try {
          let emailBody = emailForm.body;
          emailBody = emailBody.replace(/{{nome}}/g, recipient.name);
          emailBody = emailBody.replace(/{{email}}/g, recipient.email);

          await SendEmail({
            to: recipient.email,
            subject: emailForm.subject,
            body: emailBody
          });

          await EmailHistory.create({
            to_email: recipient.email,
            to_name: recipient.name,
            subject: emailForm.subject,
            body: emailBody,
            status: "sent",
            sent_date: new Date().toISOString(),
            category: "marketing"
          });

        } catch (error) {
          console.error(`Erro ao enviar para ${recipient.email}:`, error);
          
          await EmailHistory.create({
            to_email: recipient.email,
            to_name: recipient.name,
            subject: emailForm.subject,
            body: emailForm.body,
            status: "failed",
            sent_date: new Date().toISOString(),
            error_message: error.message,
            category: "marketing"
          });
        }
      }

      await loadData();
      setShowSendModal(false);
      resetEmailForm();
      alert(`Emails enviados para ${recipients.length} destinatários`);

    } catch (error) {
      console.error("Erro ao enviar emails:", error);
      alert("Erro ao enviar emails");
    }
    setIsSending(false);
  };

  const resetTemplateForm = () => {
    setTemplateForm({
      name: "",
      subject: "",
      body: "",
      category: "transacional",
      is_active: true
    });
    setEditingTemplate(null);
  };

  const resetEmailForm = () => {
    setEmailForm({
      to_users: "all",
      specific_emails: "",
      subject: "",
      body: ""
    });
  };

  const getCategoryBadge = (category) => {
    const colors = {
      marketing: "bg-blue-900 text-blue-300 border-blue-600",
      transacional: "bg-green-900 text-green-300 border-green-600",
      suporte: "bg-yellow-900 text-yellow-300 border-yellow-600"
    };

    return (
      <Badge className={`${colors[category]} border`}>
        {category === 'marketing' ? 'Marketing' : 
         category === 'transacional' ? 'Transacional' : 
         'Suporte'}
      </Badge>
    );
  };

  const getStatusBadge = (status) => {
    const colors = {
      sent: "bg-green-900 text-green-300 border-green-600",
      failed: "bg-red-900 text-red-300 border-red-600",
      pending: "bg-yellow-900 text-yellow-300 border-yellow-600"
    };

    return (
      <Badge className={`${colors[status]} border`}>
        {status === 'sent' ? 'Enviado' : 
         status === 'failed' ? 'Falhou' : 
         'Pendente'}
      </Badge>
    );
  };

  const filteredTemplates = templates.filter(template => {
    const matchesSearch = !filters.search || 
      template.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      template.subject.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesCategory = filters.category === "all" || template.category === filters.category;
    
    return matchesSearch && matchesCategory;
  });

  const filteredHistory = emailHistory.filter(email => {
    const matchesSearch = !filters.search || 
      email.to_email.toLowerCase().includes(filters.search.toLowerCase()) ||
      email.subject.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesStatus = filters.status === "all" || email.status === filters.status;
    
    return matchesSearch && matchesStatus;
  });

  const stats = {
    totalTemplates: templates.length,
    totalEmails: emailHistory.length,
    sentEmails: emailHistory.filter(e => e.status === 'sent').length,
    failedEmails: emailHistory.filter(e => e.status === 'failed').length
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Sistema de Comunicação
            </h1>
            <p className="text-gray-400 text-lg mt-1">
              Gestão de templates e envio de emails
            </p>
          </div>

          <div className="flex gap-3">
            <Dialog open={showTemplateModal} onOpenChange={setShowTemplateModal}>
              <DialogTrigger asChild>
                <Button variant="outline" className="bg-gray-800 border-gray-600 text-white hover:bg-gray-700">
                  <LayoutTemplate className="w-4 h-4 mr-2" /> {/* Changed from Template to LayoutTemplate */}
                  Novo Template
                </Button>
              </DialogTrigger>
            </Dialog>

            <Dialog open={showSendModal} onOpenChange={setShowSendModal}>
              <DialogTrigger asChild>
                <Button className="bg-orange-600 hover:bg-orange-700">
                  <Send className="w-4 h-4 mr-2" />
                  Enviar Email
                </Button>
              </DialogTrigger>
            </Dialog>
          </div>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-white">{stats.totalTemplates}</div>
              <div className="text-gray-400">Templates</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-blue-400">{stats.totalEmails}</div>
              <div className="text-gray-400">Emails Enviados</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-green-400">{stats.sentEmails}</div>
              <div className="text-gray-400">Sucesso</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-6 text-center">
              <div className="text-2xl font-bold text-red-400">{stats.failedEmails}</div>
              <div className="text-gray-400">Falhas</div>
            </CardContent>
          </Card>
        </div>

        {/* Abas principais */}
        <Tabs defaultValue="templates" className="space-y-6">
          <TabsList className="bg-gray-800 border-gray-700">
            <TabsTrigger value="templates" className="text-white data-[state=active]:bg-orange-600">
              <LayoutTemplate className="w-4 h-4 mr-2" /> {/* Changed from Template to LayoutTemplate */}
              Templates
            </TabsTrigger>
            <TabsTrigger value="history" className="text-white data-[state=active]:bg-orange-600">
              <History className="w-4 h-4 mr-2" />
              Histórico
            </TabsTrigger>
          </TabsList>

          <TabsContent value="templates" className="space-y-6">
            {/* Lista de Templates */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map((template) => (
                <Card key={template.id} className="bg-gray-900 border-gray-800 hover:border-orange-500 transition-colors">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-white text-lg">{template.name}</CardTitle>
                        <p className="text-gray-400 text-sm mt-1">{template.subject}</p>
                      </div>
                      {getCategoryBadge(template.category)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <p className="text-white text-sm line-clamp-3">
                        {template.body.substring(0, 150)}...
                      </p>
                      
                      <div className="flex flex-wrap gap-2">
                        <Button 
                          size="sm" 
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Send className="w-3 h-3 mr-1" />
                          Usar
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="border-gray-600 text-white hover:bg-gray-700"
                        >
                          <Edit className="w-3 h-3 mr-1" />
                          Editar
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="border-red-600 text-red-300 hover:bg-red-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            {/* Tabela de Histórico */}
            <Card className="bg-gray-900 border-gray-800">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-800">
                        <TableHead className="text-gray-300">Destinatário</TableHead>
                        <TableHead className="text-gray-300">Assunto</TableHead>
                        <TableHead className="text-gray-300">Status</TableHead>
                        <TableHead className="text-gray-300">Data</TableHead>
                        <TableHead className="text-gray-300">Categoria</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredHistory.map((email) => (
                        <TableRow key={email.id} className="border-gray-800 hover:bg-gray-800">
                          <TableCell>
                            <div>
                              <div className="text-white font-medium">{email.to_name}</div>
                              <div className="text-gray-400 text-sm">{email.to_email}</div>
                            </div>
                          </TableCell>
                          <TableCell className="text-white max-w-xs truncate">
                            {email.subject}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(email.status)}
                          </TableCell>
                          <TableCell className="text-white">
                            {new Date(email.sent_date).toLocaleString('pt-BR')}
                          </TableCell>
                          <TableCell>
                            {getCategoryBadge(email.category)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

      </div>
    </div>
  );
}
