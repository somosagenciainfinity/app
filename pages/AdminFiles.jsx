
import React, { useState, useEffect } from "react";
import { FileUpload } from "@/api/entities";
import { User } from "@/api/entities";
import { UploadFile } from "@/api/integrations";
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
  FileText, 
  Upload, 
  Search, 
  Download,
  Trash2,
  Image,
  Video,
  File,
  Grid,
  List
} from "lucide-react";

export default function AdminFiles() {
  const [files, setFiles] = useState([]);
  const [filteredFiles, setFilteredFiles] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [viewMode, setViewMode] = useState("list");

  // Filtros
  const [filters, setFilters] = useState({
    search: "",
    category: "all",
    uploader: "all"
  });

  useEffect(() => {
    loadFiles();
    loadUsers();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [files, filters]);

  const loadFiles = async () => {
    setIsLoading(true);
    try {
      const filesData = await FileUpload.list("-created_date");
      setFiles(filesData);
    } catch (error) {
      console.error("Erro ao carregar arquivos:", error);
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
    let filtered = [...files];

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(file => 
        file.original_name.toLowerCase().includes(searchLower)
      );
    }

    if (filters.category !== "all") {
      filtered = filtered.filter(file => file.category === filters.category);
    }

    if (filters.uploader !== "all") {
      filtered = filtered.filter(file => file.uploaded_by === filters.uploader);
    }

    setFilteredFiles(filtered);
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const uploadResult = await UploadFile({ file });
      
      let category = "other";
      if (file.type.startsWith("image/")) category = "image";
      else if (file.type.startsWith("video/")) category = "video";
      else if (file.type.includes("pdf") || file.type.includes("document")) category = "document";

      const currentUser = await User.me();
      await FileUpload.create({
        original_name: file.name,
        file_url: uploadResult.file_url,
        file_size: file.size,
        file_type: file.type,
        category: category,
        uploaded_by: currentUser.id,
        is_public: false
      });

      await loadFiles();
      
    } catch (error) {
      console.error("Erro ao fazer upload:", error);
      alert("Erro ao fazer upload do arquivo");
    }
    setUploading(false);
  };

  const handleDeleteFile = async (fileId) => {
    if (window.confirm("Tem certeza que deseja deletar este arquivo?")) {
      try {
        await FileUpload.delete(fileId);
        await loadFiles();
      } catch (error) {
        console.error("Erro ao deletar arquivo:", error);
      }
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getFileIcon = (category) => {
    switch (category) {
      case "image":
        return <Image className="w-5 h-5 text-blue-400" />;
      case "video":
        return <Video className="w-5 h-5 text-purple-400" />;
      case "document":
        return <FileText className="w-5 h-5 text-green-400" />;
      default:
        return <File className="w-5 h-5 text-gray-400" />;
    }
  };

  const getCategoryBadge = (category) => {
    const colors = {
      image: "bg-blue-900 text-blue-300 border-blue-600",
      video: "bg-purple-900 text-purple-300 border-purple-600",
      document: "bg-green-900 text-green-300 border-green-600",
      other: "bg-gray-700 text-gray-300 border-gray-500"
    };

    return (
      <Badge className={`${colors[category]} border`}>
        {category === 'image' ? 'Imagem' : 
         category === 'video' ? 'Vídeo' : 
         category === 'document' ? 'Documento' : 'Outro'}
      </Badge>
    );
  };

  const getUserName = (userId) => {
    const user = users.find(u => u.id === userId);
    return user ? (user.full_name || user.email) : userId;
  };

  const stats = {
    total: files.length,
    images: files.filter(f => f.category === 'image').length,
    documents: files.filter(f => f.category === 'document').length,
    videos: files.filter(f => f.category === 'video').length,
    totalSize: files.reduce((sum, f) => sum + (f.file_size || 0), 0)
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Gestão de Arquivos
            </h1>
            <p className="text-gray-400 text-lg mt-1">
              {filteredFiles.length} arquivos • {formatFileSize(stats.totalSize)} total
            </p>
          </div>

          <div className="flex gap-3">
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === "grid" ? "default" : "outline"}
                size="icon"
                onClick={() => setViewMode("grid")}
                className={viewMode === "grid" ? "bg-orange-600" : "bg-gray-800 border-gray-600 text-white"}
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "outline"}
                size="icon"
                onClick={() => setViewMode("list")}
                className={viewMode === "list" ? "bg-orange-600" : "bg-gray-800 border-gray-600 text-white"}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>

            <Button className="bg-orange-600 hover:bg-orange-700 relative" disabled={uploading}>
              <Upload className="w-4 h-4 mr-2" />
              {uploading ? "Enviando..." : "Upload Arquivo"}
              <input
                type="file"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={uploading}
              />
            </Button>
          </div>
        </div>

        {/* Estatísticas */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-white">{stats.total}</div>
              <div className="text-sm text-gray-400">Total</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-400">{stats.images}</div>
              <div className="text-sm text-gray-400">Imagens</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-400">{stats.documents}</div>
              <div className="text-sm text-gray-400">Documentos</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-400">{stats.videos}</div>
              <div className="text-sm text-gray-400">Vídeos</div>
            </CardContent>
          </Card>
          <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-4 text-center">
              <div className="text-lg font-bold text-orange-400">{formatFileSize(stats.totalSize)}</div>
              <div className="text-sm text-gray-400">Espaço Usado</div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Buscar arquivos..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="pl-10 bg-gray-800 border-gray-600 text-white placeholder:text-gray-400"
                />
              </div>

              <Select value={filters.category} onValueChange={(value) => setFilters({...filters, category: value})}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todas as Categorias</SelectItem>
                  <SelectItem value="image">Imagens</SelectItem>
                  <SelectItem value="document">Documentos</SelectItem>
                  <SelectItem value="video">Vídeos</SelectItem>
                  <SelectItem value="other">Outros</SelectItem>
                </SelectContent>
              </Select>

              <Select value={filters.uploader} onValueChange={(value) => setFilters({...filters, uploader: value})}>
                <SelectTrigger className="bg-gray-800 border-gray-600 text-white placeholder:text-gray-400">
                  <SelectValue placeholder="Uploader" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600 text-white">
                  <SelectItem value="all">Todos os Usuários</SelectItem>
                  {users.map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Lista de arquivos */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-800">
                    <TableHead className="text-gray-300">Arquivo</TableHead>
                    <TableHead className="text-gray-300">Tipo</TableHead>
                    <TableHead className="text-gray-300">Tamanho</TableHead>
                    <TableHead className="text-gray-300">Uploader</TableHead>
                    <TableHead className="text-gray-300">Data</TableHead>
                    <TableHead className="text-gray-300">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredFiles.map((file) => (
                    <TableRow key={file.id} className="border-gray-800 hover:bg-gray-800">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {getFileIcon(file.category)}
                          <span className="text-white font-medium">{file.original_name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getCategoryBadge(file.category)}
                      </TableCell>
                      <TableCell className="text-white">
                        {formatFileSize(file.file_size)}
                      </TableCell>
                      <TableCell className="text-white">
                        {getUserName(file.uploaded_by)}
                      </TableCell>
                      <TableCell className="text-white">
                        {new Date(file.created_date).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button size="icon" variant="ghost" asChild className="h-8 w-8 text-green-400 hover:text-green-300">
                            <a href={file.file_url} download={file.original_name}>
                              <Download className="w-4 h-4" />
                            </a>
                          </Button>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => handleDeleteFile(file.id)}
                            className="h-8 w-8 text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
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
