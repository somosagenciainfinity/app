
import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import { AuditLog } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { 
  Users, 
  Search, 
  Filter,
  Plus,
  Edit,
  Trash2,
  UserCheck,
  UserX,
  Calendar,
  Mail,
  Shield,
  Download
} from "lucide-react";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // Filtros
  const [filters, setFilters] = useState({
    search: "",
    role: "all",
    status: "all",
    dateFrom: "",
    dateTo: ""
  });

  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [usersPerPage] = useState(20);

  // Form data
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    role: "user",
    status: "active",
    permissions: []
  });

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [users, filters]);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const usersData = await User.list("-created_date");
      setUsers(usersData);
    } catch (error) {
      console.error("Erro ao carregar usuários:", error);
    }
    setIsLoading(false);
  };

  const applyFilters = () => {
    let filtered = [...users];

    // Busca por nome ou email
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(user => 
        (user.full_name && user.full_name.toLowerCase().includes(searchLower)) ||
        (user.email && user.email.toLowerCase().includes(searchLower))
      );
    }

    // Filtro por role
    if (filters.role !== "all") {
      filtered = filtered.filter(user => user.role === filters.role);
    }

    // Filtro por status
    if (filters.status !== "all") {
      filtered = filtered.filter(user => user.status === filters.status);
    }

    // Filtro por data
    if (filters.dateFrom) {
      filtered = filtered.filter(user => 
        new Date(user.created_date) >= new Date(filters.dateFrom)
      );
    }

    if (filters.dateTo) {
      filtered = filtered.filter(user => 
        new Date(user.created_date) <= new Date(filters.dateTo)
      );
    }

    setFilteredUsers(filtered);
    setCurrentPage(1);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await User.create(formData);
      await loadUsers();
      setShowCreateModal(false);
      resetForm();
      await logAudit("create_user", "User", null, formData);
    } catch (error) {
      console.error("Erro ao criar usuário:", error);
    }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    try {
      const oldValues = currentUser;
      await User.update(currentUser.id, formData);
      await loadUsers();
      setShowEditModal(false);
      resetForm();
      await logAudit("update_user", "User", currentUser.id, { old: oldValues, new: formData });
    } catch (error) {
      console.error("Erro ao editar usuário:", error);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm("Tem certeza que deseja deletar este usuário?")) {
      try {
        await User.delete(userId);
        await loadUsers();
        await logAudit("delete_user", "User", userId);
      } catch (error) {
        console.error("Erro ao deletar usuário:", error);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Tem certeza que deseja deletar ${selectedUsers.length} usuários?`)) {
      try {
        for (const userId of selectedUsers) {
          await User.delete(userId);
        }
        await loadUsers();
        setSelectedUsers([]);
        await logAudit("bulk_delete_users", "User", null, { count: selectedUsers.length });
      } catch (error) {
        console.error("Erro ao deletar usuários:", error);
      }
    }
  };

  const handleStatusChange = async (userId, newStatus) => {
    try {
      const user = users.find(u => u.id === userId);
      await User.update(userId, { status: newStatus });
      await loadUsers();
      await logAudit("change_user_status", "User", userId, { 
        old_status: user.status, 
        new_status: newStatus 
      });
    } catch (error) {
      console.error("Erro ao alterar status:", error);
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
        old_values: metadata.old || null,
        new_values: metadata.new || metadata,
        ip_address: "127.0.0.1", // Placeholder
        user_agent: navigator.userAgent
      });
    } catch (error) {
      console.error("Erro ao registrar auditoria:", error);
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: "",
      email: "",
      role: "user",
      status: "active",
      permissions: []
    });
    setCurrentUser(null);
  };

  const openEditModal = (user) => {
    setCurrentUser(user);
    setFormData({
      full_name: user.full_name || "",
      email: user.email || "",
      role: user.role || "user",
      status: user.status || "active",
      permissions: user.permissions || []
    });
    setShowEditModal(true);
  };

  const exportToCSV = () => {
    const csvData = filteredUsers.map(user => ({
      "Nome": user.full_name || "",
      "Email": user.email || "",
      "Role": user.role || "",
      "Status": user.status || "",
      "Data de Criação": new Date(user.created_date).toLocaleDateString('pt-BR'),
      "Último Login": user.last_login ? new Date(user.last_login).toLocaleDateString('pt-BR') : "Nunca"
    }));

    const headers = Object.keys(csvData[0]);
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => `"${row[header]}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `usuarios_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRoleBadge = (role) => {
    const colors = {
      admin: "bg-red-900 text-red-300 border-red-600",
      user: "bg-blue-900 text-blue-300 border-blue-600",
      viewer: "bg-gray-700 text-gray-300 border-gray-500"
    };

    return (
      <Badge className={`${colors[role] || colors.user} border`}>
        {role === 'admin' ? 'Administrador' : 
         role === 'user' ? 'Usuário' : 
         role === 'viewer' ? 'Visualizador' : role}
      </Badge>
    );
  };

  const getStatusBadge = (status) => {
    const colors = {
      active: "bg-green-900 text-green-300 border-green-600",
      inactive: "bg-yellow-900 text-yellow-300 border-yellow-600",
      suspended: "bg-red-900 text-red-300 border-red-600"
    };

    return (
      <Badge className={`${colors[status] || colors.active} border`}>
        {status === 'active' ? 'Ativo' : 
         status === 'inactive' ? 'Inativo' : 
         status === 'suspended' ? 'Suspenso' : status}
      </Badge>
    );
  };

  // Paginação
  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Gestão de Usuários
            </h1>
            <p className="text-gray-400 text-lg mt-1">
              {filteredUsers.length} usuários encontrados
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={exportToCSV}
              variant="outline"
              className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar CSV
            </Button>

            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button className="bg-orange-600 hover:bg-orange-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Novo Usuário
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-gray-900 border-gray-700 text-white">
                <DialogHeader>
                  <DialogTitle>Criar Novo Usuário</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div>
                    <Label className="text-white">Nome Completo</Label>
                    <Input
                      value={formData.full_name}
                      onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                      className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-white">Email</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                      required
                    />
                  </div>
                  <div>
                    <Label className="text-white">Role</Label>
                    <Select value={formData.role} onValueChange={(value) => setFormData({...formData, role: value})}>
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600 text-white">
                        <SelectItem value="user">Usuário</SelectItem>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="viewer">Visualizador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-white">Status</Label>
                    <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600 text-white">
                        <SelectItem value="active">Ativo</SelectItem>
                        <SelectItem value="inactive">Inativo</SelectItem>
                        <SelectItem value="suspended">Suspenso</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-3">
                    <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" className="bg-orange-600 hover:bg-orange-700">
                      Criar Usuário
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filtros */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar por nome ou email..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="pl-10 bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                />
              </div>

              <Select value={filters.role} onValueChange={(value) => setFilters({...filters, role: value})}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                  <SelectValue placeholder="Filtrar por role" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todos os Roles</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="user">Usuário</SelectItem>
                  <SelectItem value="viewer">Visualizador</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filters.status} onValueChange={(value) => setFilters({...filters, status: value})}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="active">Ativo</SelectItem>
                  <SelectItem value="inactive">Inativo</SelectItem>
                  <SelectItem value="suspended">Suspenso</SelectItem>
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

        {/* Ações em massa */}
        {selectedUsers.length > 0 && (
          <Card className="bg-gray-800 border-yellow-600">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-yellow-300">
                  {selectedUsers.length} usuários selecionados
                </span>
                <div className="flex gap-2">
                  <Button
                    onClick={handleBulkDelete}
                    variant="destructive"
                    size="sm"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Deletar Selecionados
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabela de usuários */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedUsers.length === currentUsers.length && currentUsers.length > 0}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedUsers(currentUsers.map(u => u.id));
                          } else {
                            setSelectedUsers(selectedUsers.filter(id => false)); // unselect all
                          }
                        }}
                      />
                    </TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Criado em</TableHead>
                    <TableHead>Último Login</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i} className="border-gray-800">
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse" /></TableCell>
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse w-32" /></TableCell>
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse w-40" /></TableCell>
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse w-20" /></TableCell>
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse w-16" /></TableCell>
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse w-24" /></TableCell>
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse w-24" /></TableCell>
                        <TableCell><div className="h-4 bg-gray-700 rounded animate-pulse w-20" /></TableCell>
                      </TableRow>
                    ))
                  ) : currentUsers.length > 0 ? (
                    currentUsers.map((user) => (
                      <TableRow key={user.id} className="border-gray-800 hover:bg-gray-800">
                        <TableCell>
                          <Checkbox
                            checked={selectedUsers.includes(user.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedUsers([...selectedUsers, user.id]);
                              } else {
                                setSelectedUsers(selectedUsers.filter(id => id !== user.id));
                              }
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-white">
                            {user.full_name || "Nome não definido"}
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-300">
                          {user.email}
                        </TableCell>
                        <TableCell>
                          {getRoleBadge(user.role)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(user.status)}
                        </TableCell>
                        <TableCell className="text-gray-400">
                          {new Date(user.created_date).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell className="text-gray-400">
                          {user.last_login ? 
                            new Date(user.last_login).toLocaleDateString('pt-BR') : 
                            "Nunca"
                          }
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => openEditModal(user)}
                              className="h-8 w-8 text-blue-400 hover:text-blue-300"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            
                            {user.status === 'active' ? (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleStatusChange(user.id, 'suspended')}
                                className="h-8 w-8 text-yellow-400 hover:text-yellow-300"
                              >
                                <UserX className="w-4 h-4" />
                              </Button>
                            ) : (
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleStatusChange(user.id, 'active')}
                                className="h-8 w-8 text-green-400 hover:text-green-300"
                              >
                                <UserCheck className="w-4 h-4" />
                              </Button>
                            )}

                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleDeleteUser(user.id)}
                              className="h-8 w-8 text-red-400 hover:text-red-300"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow className="border-gray-800">
                      <TableCell colSpan={8} className="text-center py-8 text-gray-400">
                        <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <p>Nenhum usuário encontrado</p>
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

        {/* Modal de edição */}
        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className="bg-gray-900 border-gray-700 text-white">
            <DialogHeader>
              <DialogTitle>Editar Usuário</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditUser} className="space-y-4">
              <div>
                <Label className="text-white">Nome Completo</Label>
                <Input
                  value={formData.full_name}
                  onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                  required
                />
              </div>
              <div>
                <Label className="text-white">Email</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                  required
                />
              </div>
              <div>
                <Label className="text-white">Role</Label>
                <Select value={formData.role} onValueChange={(value) => setFormData({...formData, role: value})}>
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600 text-white">
                    <SelectItem value="user">Usuário</SelectItem>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="viewer">Visualizador</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-white">Status</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600 text-white">
                    <SelectItem value="active">Ativo</SelectItem>
                    <SelectItem value="inactive">Inativo</SelectItem>
                    <SelectItem value="suspended">Suspenso</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-orange-600 hover:bg-orange-700">
                  Salvar Alterações
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

      </div>
    </div>
  );
}
