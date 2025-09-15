
import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import { BulkOperation } from "@/api/entities";
import { EmailHistory } from "@/api/entities";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Search, 
  Users,
  Activity,
  Mail,
  Download
} from "lucide-react";

export default function AdminSearch() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState({
    users: [],
    operations: [],
    emails: []
  });
  const [isLoading, setIsLoading] = useState(false);

  const performSearch = async (query = searchQuery) => {
    if (!query.trim()) return;
    
    setIsLoading(true);
    
    try {
      const searchLower = query.toLowerCase();
      
      const [users, operations, emails] = await Promise.all([
        User.list(),
        BulkOperation.list("-created_date", 200),
        EmailHistory.list("-created_date", 200)
      ]);

      const userResults = users.filter(user => 
        (user.full_name && user.full_name.toLowerCase().includes(searchLower)) ||
        (user.email && user.email.toLowerCase().includes(searchLower)) ||
        (user.role && user.role.toLowerCase().includes(searchLower))
      );

      const operationResults = operations.filter(op => 
        (op.operation_id && op.operation_id.toLowerCase().includes(searchLower)) ||
        (op.operation_type && op.operation_type.toLowerCase().includes(searchLower)) ||
        (op.created_by && op.created_by.toLowerCase().includes(searchLower))
      );

      const emailResults = emails.filter(email => 
        (email.to_email && email.to_email.toLowerCase().includes(searchLower)) ||
        (email.to_name && email.to_name.toLowerCase().includes(searchLower)) ||
        (email.subject && email.subject.toLowerCase().includes(searchLower))
      );

      setSearchResults({
        users: userResults,
        operations: operationResults,
        emails: emailResults
      });

    } catch (error) {
      console.error("Erro na busca:", error);
    }
    
    setIsLoading(false);
  };

  const totalResults = Object.values(searchResults).reduce((sum, arr) => sum + arr.length, 0);

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Busca Global
          </h1>
          <p className="text-gray-400 text-lg">
            Pesquise em todas as entidades do sistema
          </p>
        </div>

        {/* Barra de busca principal */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  placeholder="Buscar em usuários, operações, emails..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && performSearch()}
                  className="pl-12 bg-gray-800 border-gray-600 text-white text-lg h-12 placeholder:text-gray-400"
                />
              </div>
              <Button 
                onClick={() => performSearch()}
                disabled={isLoading || !searchQuery.trim()}
                className="bg-orange-600 hover:bg-orange-700 h-12 px-8"
              >
                <Search className="w-5 h-5 mr-2" />
                {isLoading ? "Buscando..." : "Buscar"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Resultados */}
        {totalResults > 0 && (
          <>
            <div className="flex justify-between items-center">
              <Badge className="bg-blue-900 text-blue-300 border-blue-600">
                {totalResults} resultados encontrados
              </Badge>
            </div>

            {/* Resultados consolidados */}
            <Card className="bg-gray-900 border-gray-800">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-800">
                        <TableHead className="text-gray-300">Tipo</TableHead>
                        <TableHead className="text-gray-300">Item</TableHead>
                        <TableHead className="text-gray-300">Detalhes</TableHead>
                        <TableHead className="text-gray-300">Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* Usuários */}
                      {searchResults.users.map((user) => (
                        <TableRow key={`user-${user.id}`} className="border-gray-800 hover:bg-gray-800">
                          <TableCell>
                            <Badge className="bg-blue-900 text-blue-300 border-blue-600">
                              <Users className="w-3 h-3 mr-1" />
                              Usuário
                            </Badge>
                          </TableCell>
                          <TableCell className="text-white font-medium">
                            {user.full_name || user.email}
                          </TableCell>
                          <TableCell className="text-white">
                            {user.email} • {user.role}
                          </TableCell>
                          <TableCell className="text-white">
                            {new Date(user.created_date).toLocaleDateString('pt-BR')}
                          </TableCell>
                        </TableRow>
                      ))}

                      {/* Operações */}
                      {searchResults.operations.map((operation) => (
                        <TableRow key={`operation-${operation.id}`} className="border-gray-800 hover:bg-gray-800">
                          <TableCell>
                            <Badge className="bg-purple-900 text-purple-300 border-purple-600">
                              <Activity className="w-3 h-3 mr-1" />
                              Operação
                            </Badge>
                          </TableCell>
                          <TableCell className="text-white font-medium">
                            {operation.operation_id?.substring(0, 12)}...
                          </TableCell>
                          <TableCell className="text-white">
                            {operation.operation_type} • {operation.status}
                          </TableCell>
                          <TableCell className="text-white">
                            {new Date(operation.created_date).toLocaleDateString('pt-BR')}
                          </TableCell>
                        </TableRow>
                      ))}

                      {/* Emails */}
                      {searchResults.emails.map((email) => (
                        <TableRow key={`email-${email.id}`} className="border-gray-800 hover:bg-gray-800">
                          <TableCell>
                            <Badge className="bg-green-900 text-green-300 border-green-600">
                              <Mail className="w-3 h-3 mr-1" />
                              Email
                            </Badge>
                          </TableCell>
                          <TableCell className="text-white font-medium">
                            {email.subject}
                          </TableCell>
                          <TableCell className="text-white">
                            Para: {email.to_email} • {email.status}
                          </TableCell>
                          <TableCell className="text-white">
                            {new Date(email.sent_date).toLocaleDateString('pt-BR')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Estado vazio */}
        {totalResults === 0 && searchQuery && !isLoading && (
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="py-12 text-center">
              <Search className="w-16 h-16 mx-auto mb-4 text-gray-400 opacity-50" />
              <h3 className="text-xl font-semibold text-white mb-2">
                Nenhum resultado encontrado
              </h3>
              <p className="text-gray-400">
                Tente ajustar os termos de busca
              </p>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}
