
import React, { useState, useEffect } from "react";
import { BulkOperation } from "@/api/entities";
import { User } from "@/api/entities";
import { AuditLog } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Activity, 
  Search, 
  Filter,
  Eye,
  RefreshCw,
  PlayCircle,
  StopCircle,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  Download
} from "lucide-react";

export default function AdminOperations() {
  const [operations, setOperations] = useState([]);
  const [filteredOperations, setFilteredOperations] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [currentOperation, setCurrentOperation] = useState(null);

  // Filtros
  const [filters, setFilters] = useState({
    search: "",
    status: "all",
    type: "all",
    user: "all",
    dateFrom: "",
    dateTo: ""
  });

  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [operationsPerPage] = useState(20);

  useEffect(() => {
    loadOperations();
    loadUsers();
    
    // Auto-refresh a cada 30 segundos
    const interval = setInterval(loadOperations, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    applyFilters();
  }, [operations, filters]);

  const loadOperations = async () => {
    try {
      const operationsData = await BulkOperation.list("-created_date", 500);
      setOperations(operationsData);
    } catch (error) {
      console.error("Erro ao carregar operações:", error);
    }
    setIsLoading(false);
  };

  const loadUsers = async () => {
    try {
      const usersData = await User.list();
      setUsers(usersData);
    } catch (error) {
      console.error("Erro ao carregar usuários:", error);
    }
  };

  const applyFilters = () => {
    let filtered = [...operations];

    // Busca por ID da operação
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(op => 
        (op.operation_id && op.operation_id.toLowerCase().includes(searchLower)) ||
        (op.id && op.id.toLowerCase().includes(searchLower))
      );
    }

    // Filtro por status
    if (filters.status !== "all") {
      filtered = filtered.filter(op => op.status === filters.status);
    }

    // Filtro por tipo
    if (filters.type !== "all") {
      filtered = filtered.filter(op => op.operation_type === filters.type);
    }

    // Filtro por usuário
    if (filters.user !== "all") {
      filtered = filtered.filter(op => op.created_by === filters.user);
    }

    // Filtro por data
    if (filters.dateFrom) {
      filtered = filtered.filter(op => 
        new Date(op.created_date) >= new Date(filters.dateFrom)
      );
    }

    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(op => 
        new Date(op.created_date) <= toDate
      );
    }

    setFilteredOperations(filtered);
    setCurrentPage(1);
  };

  const handleManualStatusChange = async (operationId, newStatus) => {
    if (window.confirm(`Tem certeza que deseja marcar esta operação como "${newStatus}"?`)) {
      try {
        await BulkOperation.update(operationId, { 
          status: newStatus,
          end_time: newStatus === 'completed' || newStatus === 'failed' ? new Date().toISOString() : null
        });
        await loadOperations();
        
        // Log da ação
        await logAudit("manual_status_change", "BulkOperation", operationId, { new_status: newStatus });
      } catch (error) {
        console.error("Erro ao alterar status:", error);
        alert("Erro ao alterar status da operação");
      }
    }
  };

  const handleReprocessOperation = async (operation) => {
    if (window.confirm("Tem certeza que deseja reprocessar esta operação?")) {
      try {
        const newOperationId = 'reprocess-' + Date.now() + Math.random().toString(36).substr(2, 9);
        
        await BulkOperation.create({
          operation_id: newOperationId,
          operation_type: operation.operation_type,
          status: "pending",
          progress: {
            total: operation.progress?.total || 0,
            processed: 0,
            updated: 0,
            failed: 0,
            unchanged: 0
          },
          settings: operation.settings,
          start_time: new Date().toISOString()
        });

        await loadOperations();
        await logAudit("reprocess_operation", "BulkOperation", operation.id, { 
          original_id: operation.operation_id,
          new_id: newOperationId 
        });
        
        alert("Operação criada para reprocessamento!");
      } catch (error) {
        console.error("Erro ao reprocessar operação:", error);
        alert("Erro ao criar operação de reprocessamento");
      }
    }
  };

  const logAudit = async (action, entityType, entityId, metadata = {}) => {
    try {
      const currentUser = await User.me();
      await AuditLog.create({
        user_id: currentUser.id,
        action,
        entity_type: entityType,
        entity_id: entityId,
        old_values: null,
        new_values: metadata,
        ip_address: "127.0.0.1",
        user_agent: navigator.userAgent
      });
    } catch (error) {
      console.error("Erro ao registrar auditoria:", error);
    }
  };

  const openDetailsModal = (operation) => {
    setCurrentOperation(operation);
    setShowDetailsModal(true);
  };

  const exportToCSV = () => {
    const csvData = filteredOperations.map(op => ({
      "ID da Operação": op.operation_id || op.id,
      "Tipo": getOperationTypeName(op.operation_type),
      "Status": getStatusText(op.status),
      "Usuário": getUserName(op.created_by),
      "Total de Items": op.progress?.total || 0,
      "Processados": op.progress?.processed || 0,
      "Atualizados": op.progress?.updated || 0,
      "Falharam": op.progress?.failed || 0,
      "Taxa de Sucesso": op.progress?.total ? `${((op.progress.updated / op.progress.total) * 100).toFixed(1)}%` : "0%",
      "Data de Criação": new Date(op.created_date).toLocaleString('pt-BR'),
      "Data de Início": op.start_time ? new Date(op.start_time).toLocaleString('pt-BR') : "N/A",
      "Data de Conclusão": op.end_time ? new Date(op.end_time).toLocaleString('pt-BR') : "N/A"
    }));

    const headers = Object.keys(csvData[0] || {});
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => `"${row[header]}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `operacoes_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getOperationTypeName = (type) => {
    const types = {
      "bulk_edit": "Edição em Massa",
      "variant_management": "Gerenciamento de Variantes",
      "variant_titles": "Títulos de Variantes",
      "variant_values": "Valores de Variantes",
      "variant_prices": "Preços de Variantes"
    };
    return types[type] || type;
  };

  const getStatusText = (status) => {
    const statuses = {
      "completed": "Concluída",
      "failed": "Falhou",
      "processing": "Processando",
      "pending": "Pendente"
    };
    return statuses[status] || status;
  };

  const getUserName = (userEmail) => {
    const user = users.find(u => u.email === userEmail);
    return user ? (user.full_name || user.email) : userEmail;
  };

  const getStatusBadge = (status) => {
    const colors = {
      completed: "bg-green-900 text-green-300 border-green-600",
      failed: "bg-red-900 text-red-300 border-red-600",
      processing: "bg-orange-900 text-orange-300 border-orange-600",
      pending: "bg-gray-700 text-gray-300 border-gray-500"
    };

    const icons = {
      completed: CheckCircle,
      failed: XCircle,
      processing: RefreshCw,
      pending: Clock
    };

    const Icon = icons[status] || Clock;

    return (
      <Badge className={`${colors[status]} border flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {getStatusText(status)}
      </Badge>
    );
  };

  const calculateDuration = (startTime, endTime) => {
    if (!startTime) return "N/A";
    
    const start = new Date(startTime);
    const end = endTime ? new Date(endTime) : new Date();
    const duration = Math.floor((end - start) / 1000);
    
    if (duration < 60) return `${duration}s`;
    if (duration < 3600) return `${Math.floor(duration / 60)}m ${duration % 60}s`;
    return `${Math.floor(duration / 3600)}h ${Math.floor((duration % 3600) / 60)}m`;
  };

  const getOperationTypes = () => {
    const types = new Set(operations.map(op => op.operation_type));
    return Array.from(types);
  };

  // Estatísticas rápidas
  const stats = {
    total: filteredOperations.length,
    completed: filteredOperations.filter(op => op.status === 'completed').length,
    failed: filteredOperations.filter(op => op.status === 'failed').length,
    processing: filteredOperations.filter(op => op.status === 'processing').length,
    pending: filteredOperations.filter(op => op.status === 'pending').length
  };

  // Paginação
  const indexOfLastOperation = currentPage * operationsPerPage;
  const indexOfFirstOperation = indexOfLastOperation - operationsPerPage;
  const currentOperations = filteredOperations.slice(indexOfFirstOperation, indexOfLastOperation);
  const totalPages = Math.ceil(filteredOperations.length / operationsPerPage);

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Gestão de Operações
            </h1>
            <p className="text-gray-400 text-lg mt-1">
              {filteredOperations.length} operações encontradas
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={loadOperations}
              variant="outline"
              className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Atualizar
            </Button>
            <Button
              onClick={exportToCSV}
              variant="outline"
              className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
        </div>

        {/* Estatísticas rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{stats.total}</div>
              <div className="text-sm text-gray-400">Total</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-400">{stats.completed}</div>
              <div className="text-sm text-gray-400">Concluídas</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-400">{stats.processing}</div>
              <div className="text-sm text-gray-400">Processando</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-gray-400">{stats.pending}</div>
              <div className="text-sm text-gray-400">Pendentes</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-400">{stats.failed}</div>
              <div className="text-sm text-gray-400">Falharam</div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar por ID..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="pl-10 bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                />
              </div>

              <Select value={filters.status} onValueChange={(value) => setFilters({...filters, status: value})}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="processing">Processando</SelectItem>
                  <SelectItem value="completed">Concluída</SelectItem>
                  <SelectItem value="failed">Falhou</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filters.type} onValueChange={(value) => setFilters({...filters, type: value})}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todos os Tipos</SelectItem>
                  {getOperationTypes().map(type => (
                    <SelectItem key={type} value={type}>
                      {getOperationTypeName(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filters.user} onValueChange={(value) => setFilters({...filters, user: value})}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                  <SelectValue placeholder="Usuário" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todos os Usuários</SelectItem>
                  {users.map(user => (
                    <SelectItem key={user.email} value={user.email}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                type="date"
                placeholder="Data inicial"
                value={filters.dateFrom}
                onChange={(e) => setFilters({...filters, dateFrom: e.target.value})}
                className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
              />

              <Input
                type="date"
                placeholder="Data final"
                value={filters.dateTo}
                onChange={(e) => setFilters({...filters, dateTo: e.target.value})}
                className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
              />
            </div>
          </CardContent>
        </Card>

        {/* Tabela de operações */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead>ID da Operação</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Progresso</TableHead>
                    <TableHead>Duração</TableHead>
                    <TableHead>Criado em</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 10 }).map((_, i) => (
                      <TableRow key={i} className="border-gray-800">
                        {Array.from({ length: 8 }).map((_, j) => (
                          <TableCell key={j}>
                            <div className="h-4 bg-gray-700 rounded animate-pulse" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : currentOperations.length > 0 ? (
                    currentOperations.map((operation) => {
                      const progress = operation.progress || {};
                      const progressPercentage = progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0;
                      
                      return (
                        <TableRow key={operation.id} className="border-gray-800 hover:bg-gray-800">
                          <TableCell>
                            <div className="font-mono text-sm text-white">
                              {(operation.operation_id || operation.id).substring(0, 12)}...
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="border-blue-600 text-blue-300">
                              {getOperationTypeName(operation.operation_type)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(operation.status)}
                          </TableCell>
                          <TableCell className="text-gray-300">
                            {getUserName(operation.created_by)}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-400">
                                  {progress.processed || 0}/{progress.total || 0}
                                </span>
                                <span className="text-white">{progressPercentage}%</span>
                              </div>
                              <Progress value={progressPercentage} className="h-2" />
                              <div className="flex justify-between text-xs text-gray-500">
                                <span className="text-green-400">✓{progress.updated || 0}</span>
                                <span className="text-red-400">✗{progress.failed || 0}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-400 text-sm">
                            {calculateDuration(operation.start_time, operation.end_time)}
                          </TableCell>
                          <TableCell className="text-gray-400 text-sm">
                            {new Date(operation.created_date).toLocaleDateString('pt-BR')}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => openDetailsModal(operation)}
                                className="h-8 w-8 text-blue-400 hover:text-blue-300"
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              
                              {operation.status === 'processing' && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleManualStatusChange(operation.id, 'failed')}
                                  className="h-8 w-8 text-red-400 hover:text-red-300"
                                >
                                  <StopCircle className="w-4 h-4" />
                                </Button>
                              )}

                              {operation.status === 'pending' && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleManualStatusChange(operation.id, 'processing')}
                                  className="h-8 w-8 text-green-400 hover:text-green-300"
                                >
                                  <PlayCircle className="w-4 h-4" />
                                </Button>
                              )}

                              {(operation.status === 'failed' || operation.status === 'completed') && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => handleReprocessOperation(operation)}
                                  className="h-8 w-8 text-orange-400 hover:text-orange-300"
                                >
                                  <RefreshCw className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow className="border-gray-800">
                      <TableCell colSpan={8} className="text-center py-8 text-gray-400">
                        <Activity className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <p>Nenhuma operação encontrada</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            <Button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              variant="outline"
              className="bg-gray-800 border-gray-600"
            >
              Anterior
            </Button>
            
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const page = i + 1;
              return (
                <Button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  variant={currentPage === page ? "default" : "outline"}
                  className={currentPage === page ? 
                    "bg-orange-600 hover:bg-orange-700" : 
                    "bg-gray-800 border-gray-600"
                  }
                >
                  {page}
                </Button>
              );
            })}
            
            <Button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              variant="outline"
              className="bg-gray-800 border-gray-600"
            >
              Próximo
            </Button>
          </div>
        )}

        {/* Modal de detalhes */}
        <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
          <DialogContent className="bg-gray-900 border-gray-700 text-white max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalhes da Operação</DialogTitle>
            </DialogHeader>
            
            {currentOperation && (
              <div className="space-y-6">
                {/* Informações básicas */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-gray-400">ID da Operação</label>
                    <p className="font-mono text-sm bg-gray-800 p-2 rounded">
                      {currentOperation.operation_id || currentOperation.id}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Tipo</label>
                    <p className="text-white">{getOperationTypeName(currentOperation.operation_type)}</p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Status</label>
                    <div className="mt-1">{getStatusBadge(currentOperation.status)}</div>
                  </div>
                  <div>
                    <label className="text-sm text-gray-400">Usuário</label>
                    <p className="text-white">{getUserName(currentOperation.created_by)}</p>
                  </div>
                </div>

                {/* Progresso detalhado */}
                {currentOperation.progress && (
                  <div>
                    <label className="text-sm text-gray-400 block mb-2">Progresso Detalhado</label>
                    <div className="bg-gray-800 p-4 rounded space-y-2">
                      <div className="grid grid-cols-4 gap-4 text-center">
                        <div>
                          <div className="text-2xl font-bold text-white">{currentOperation.progress.total || 0}</div>
                          <div className="text-xs text-gray-400">Total</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-blue-400">{currentOperation.progress.processed || 0}</div>
                          <div className="text-xs text-gray-400">Processados</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-green-400">{currentOperation.progress.updated || 0}</div>
                          <div className="text-xs text-gray-400">Atualizados</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-red-400">{currentOperation.progress.failed || 0}</div>
                          <div className="text-xs text-gray-400">Falharam</div>
                        </div>
                      </div>
                      <Progress 
                        value={currentOperation.progress.total > 0 ? 
                          Math.round((currentOperation.progress.processed / currentOperation.progress.total) * 100) : 0
                        } 
                        className="h-3" 
                      />
                    </div>
                  </div>
                )}

                {/* Configurações */}
                {currentOperation.settings && (
                  <div>
                    <label className="text-sm text-gray-400 block mb-2">Configurações</label>
                    <pre className="bg-gray-800 p-4 rounded text-sm overflow-x-auto">
                      {JSON.stringify(currentOperation.settings, null, 2)}
                    </pre>
                  </div>
                )}

                {/* Resultados */}
                {currentOperation.results && currentOperation.results.length > 0 && (
                  <div>
                    <label className="text-sm text-gray-400 block mb-2">
                      Resultados ({currentOperation.results.length} items)
                    </label>
                    <div className="bg-gray-800 p-4 rounded max-h-64 overflow-y-auto">
                      <div className="space-y-2">
                        {currentOperation.results.slice(0, 50).map((result, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-gray-700 rounded text-sm">
                            <span className="text-gray-300 font-mono">{result.product_id}</span>
                            <div className="flex items-center gap-2">
                              <Badge 
                                className={
                                  result.status === 'updated' ? 'bg-green-900 text-green-300' :
                                  result.status === 'failed' ? 'bg-red-900 text-red-300' :
                                  'bg-gray-600 text-gray-300'
                                }
                              >
                                {result.status}
                              </Badge>
                              <span className="text-xs text-gray-400 max-w-xs truncate">
                                {result.message}
                              </span>
                            </div>
                          </div>
                        ))}
                        {currentOperation.results.length > 50 && (
                          <p className="text-center text-gray-400 text-sm py-2">
                            ... e mais {currentOperation.results.length - 50} resultados
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </DialogContent>
        </Dialog>

      </div>
    </div>
  );
}
