
import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Shield, 
  Users, 
  Search,
  Crown,
  Settings
} from "lucide-react";

const ROLE_TEMPLATES = {
  super_admin: {
    name: 'Super Administrador',
    color: 'bg-red-900 text-red-300 border-red-600'
  },
  admin: {
    name: 'Administrador',
    color: 'bg-orange-900 text-orange-300 border-orange-600'
  },
  manager: {
    name: 'Gerente',
    color: 'bg-blue-900 text-blue-300 border-blue-600'
  },
  operator: {
    name: 'Operador',
    color: 'bg-green-900 text-green-300 border-green-600'
  },
  viewer: {
    name: 'Visualizador',
    color: 'bg-gray-700 text-gray-300 border-gray-500'
  }
};

export default function AdminPermissions() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState("all");

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [users, searchTerm, selectedRole]);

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

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(user => 
        (user.full_name && user.full_name.toLowerCase().includes(searchLower)) ||
        (user.email && user.email.toLowerCase().includes(searchLower))
      );
    }

    if (selectedRole !== "all") {
      filtered = filtered.filter(user => user.role === selectedRole);
    }

    setFilteredUsers(filtered);
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await User.update(userId, { role: newRole });
      await loadUsers();
    } catch (error) {
      console.error("Erro ao alterar role:", error);
      alert("Erro ao alterar role");
    }
  };

  const getRoleBadge = (role) => {
    const roleTemplate = ROLE_TEMPLATES[role];
    if (roleTemplate) {
      return (
        <Badge className={`${roleTemplate.color} border flex items-center gap-1`}>
          {role === 'super_admin' && <Crown className="w-3 h-3" />}
          {role === 'admin' && <Shield className="w-3 h-3" />}
          {role === 'manager' && <Users className="w-3 h-3" />}
          {role === 'operator' && <Settings className="w-3 h-3" />}
          {roleTemplate.name}
        </Badge>
      );
    }

    return (
      <Badge className="bg-gray-700 text-gray-300 border-gray-500">
        {role || 'Indefinido'}
      </Badge>
    );
  };

  const stats = {
    totalUsers: users.length,
    admins: users.filter(u => u.role === 'admin' || u.role === 'super_admin').length,
    managers: users.filter(u => u.role === 'manager').length,
    operators: users.filter(u => u.role === 'operator').length,
    viewers: users.filter(u => u.role === 'viewer').length
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Controle de Permissões
          </h1>
          <p className="text-gray-400 text-lg">
            Gerenciamento de roles e permissões de usuários
          </p>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{stats.totalUsers}</div>
              <div className="text-sm text-gray-400">Total</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-400">{stats.admins}</div>
              <div className="text-sm text-gray-400">Admins</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-400">{stats.managers}</div>
              <div className="text-sm text-gray-400">Gerentes</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-400">{stats.operators}</div>
              <div className="text-sm text-gray-400">Operadores</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-gray-400">{stats.viewers}</div>
              <div className="text-sm text-gray-400">Visualizadores</div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar usuários..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                />
              </div>

              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                  <SelectValue placeholder="Filtrar por role" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todos os Roles</SelectItem>
                  {Object.entries(ROLE_TEMPLATES).map(([key, role]) => (
                    <SelectItem key={key} value={key}>{role.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de usuários */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-300">Usuário</TableHead>
                    <TableHead className="text-gray-300">Email</TableHead>
                    <TableHead className="text-gray-300">Role Atual</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id} className="border-gray-800 hover:bg-gray-800">
                      <TableCell>
                        <div className="font-medium text-white">
                          {user.full_name || "Nome não definido"}
                        </div>
                      </TableCell>
                      <TableCell className="text-white">
                        {user.email}
                      </TableCell>
                      <TableCell>
                        {getRoleBadge(user.role)}
                      </TableCell>
                      <TableCell>
                        <Badge className={user.status === 'active' ? 
                          'bg-green-900 text-green-300 border-green-600' : 
                          'bg-red-900 text-red-300 border-red-600'
                        }>
                          {user.status === 'active' ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Select 
                          value={user.role || "viewer"} 
                          onValueChange={(value) => handleRoleChange(user.id, value)}
                        >
                          <SelectTrigger className="bg-gray-800 border-gray-600 text-white w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-gray-800 border-gray-600 text-white">
                            {Object.entries(ROLE_TEMPLATES).map(([key, role]) => (
                              <SelectItem key={key} value={key}>{role.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
