import React, { useState, useEffect } from "react";
import { User } from "@/api/entities";
import { BulkOperation } from "@/api/entities";
import { SystemMetric } from "@/api/entities";
import { AuditLog } from "@/api/entities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import { 
  BarChart3, 
  Download, 
  TrendingUp,
  Users,
  Activity,
  Calendar,
  Filter
} from "lucide-react";

export default function AdminReports() {
  const [dateRange, setDateRange] = useState({
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });
  
  const [reportType, setReportType] = useState("overview");
  const [isLoading, setIsLoading] = useState(true);
  const [reportData, setReportData] = useState({
    userGrowth: [],
    operationPerformance: [],
    usersByRole: [],
    activityHeatmap: [],
    monthlyComparison: []
  });

  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    newUsers: 0,
    activeUsers: 0,
    totalOperations: 0,
    successRate: 0,
    churnRate: 0
  });

  useEffect(() => {
    loadReportData();
  }, [dateRange, reportType]);

  const loadReportData = async () => {
    setIsLoading(true);
    try {
      const users = await User.list();
      const operations = await BulkOperation.list("-created_date", 500);
      const auditLogs = await AuditLog.list("-created_date", 1000);

      // Filtrar por período
      const fromDate = new Date(dateRange.from);
      const toDate = new Date(dateRange.to);

      const filteredUsers = users.filter(u => {
        const createdDate = new Date(u.created_date);
        return createdDate >= fromDate && createdDate <= toDate;
      });

      const filteredOperations = operations.filter(op => {
        const createdDate = new Date(op.created_date);
        return createdDate >= fromDate && createdDate <= toDate;
      });

      // Calcular métricas
      calculateMetrics(users, operations, filteredUsers, filteredOperations);
      
      // Preparar dados dos gráficos
      prepareChartData(users, operations, filteredUsers, filteredOperations, auditLogs);

    } catch (error) {
      console.error("Erro ao carregar relatórios:", error);
    }
    setIsLoading(false);
  };

  const calculateMetrics = (allUsers, allOperations, filteredUsers, filteredOperations) => {
    const totalUsers = allUsers.length;
    const newUsers = filteredUsers.length;
    const activeUsers = allUsers.filter(u => u.status === 'active').length;
    const totalOperations = filteredOperations.length;
    const successfulOps = filteredOperations.filter(op => op.status === 'completed').length;
    const successRate = totalOperations > 0 ? (successfulOps / totalOperations) * 100 : 0;
    
    // Simular churn rate (usuários inativos/suspensos)
    const inactiveUsers = allUsers.filter(u => u.status !== 'active').length;
    const churnRate = totalUsers > 0 ? (inactiveUsers / totalUsers) * 100 : 0;

    setMetrics({
      totalUsers,
      newUsers,
      activeUsers,
      totalOperations,
      successRate,
      churnRate
    });
  };

  const prepareChartData = (allUsers, allOperations, filteredUsers, filteredOperations, auditLogs) => {
    // Crescimento de usuários por dia
    const userGrowthData = [];
    const daysDiff = Math.ceil((new Date(dateRange.to) - new Date(dateRange.from)) / (1000 * 60 * 60 * 24));
    
    for (let i = 0; i <= daysDiff; i++) {
      const date = new Date(dateRange.from);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayUsers = filteredUsers.filter(u => 
        u.created_date && u.created_date.startsWith(dateStr)
      ).length;

      userGrowthData.push({
        date: date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        users: dayUsers,
        cumulative: filteredUsers.filter(u => 
          new Date(u.created_date) <= date
        ).length
      });
    }

    // Performance de operações
    const operationPerformanceData = [];
    const statusCounts = {
      completed: filteredOperations.filter(op => op.status === 'completed').length,
      failed: filteredOperations.filter(op => op.status === 'failed').length,
      processing: filteredOperations.filter(op => op.status === 'processing').length,
      pending: filteredOperations.filter(op => op.status === 'pending').length
    };

    Object.entries(statusCounts).forEach(([status, count]) => {
      operationPerformanceData.push({
        status: status.charAt(0).toUpperCase() + status.slice(1),
        count,
        percentage: filteredOperations.length > 0 ? (count / filteredOperations.length) * 100 : 0
      });
    });

    // Usuários por role
    const roleData = {};
    allUsers.forEach(user => {
      const role = user.role || 'user';
      roleData[role] = (roleData[role] || 0) + 1;
    });

    const usersByRoleData = Object.entries(roleData).map(([role, count]) => ({
      role: role.charAt(0).toUpperCase() + role.slice(1),
      count,
      percentage: (count / allUsers.length) * 100
    }));

    // Heatmap de atividade (por dia da semana e hora)
    const activityHeatmapData = [];
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        const activity = auditLogs.filter(log => {
          const logDate = new Date(log.created_date);
          return logDate.getDay() === day && logDate.getHours() === hour;
        }).length;

        activityHeatmapData.push({
          day: days[day],
          hour,
          activity,
          dayHour: `${days[day]} ${hour}h`
        });
      }
    }

    // Comparação mensal
    const monthlyComparisonData = [];
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    for (let i = 5; i >= 0; i--) {
      const month = currentMonth - i;
      const year = month < 0 ? currentYear - 1 : currentYear;
      const adjustedMonth = month < 0 ? 12 + month : month;
      
      const monthStart = new Date(year, adjustedMonth, 1);
      const monthEnd = new Date(year, adjustedMonth + 1, 0);
      
      const monthUsers = allUsers.filter(u => {
        const userDate = new Date(u.created_date);
        return userDate >= monthStart && userDate <= monthEnd;
      }).length;

      const monthOps = allOperations.filter(op => {
        const opDate = new Date(op.created_date);
        return opDate >= monthStart && opDate <= monthEnd;
      }).length;

      monthlyComparisonData.push({
        month: monthStart.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
        users: monthUsers,
        operations: monthOps
      });
    }

    setReportData({
      userGrowth: userGrowthData,
      operationPerformance: operationPerformanceData,
      usersByRole: usersByRoleData,
      activityHeatmap: activityHeatmapData,
      monthlyComparison: monthlyComparisonData
    });
  };

  const exportReport = () => {
    const reportData = {
      periodo: `${dateRange.from} a ${dateRange.to}`,
      metricas: metrics,
      dados: reportData
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { 
      type: 'application/json' 
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio_${reportType}_${dateRange.from}_${dateRange.to}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    let csvData = [];
    
    switch (reportType) {
      case 'users':
        csvData = reportData.userGrowth.map(item => ({
          Data: item.date,
          "Novos Usuários": item.users,
          "Total Acumulado": item.cumulative
        }));
        break;
      case 'operations':
        csvData = reportData.operationPerformance.map(item => ({
          Status: item.status,
          Quantidade: item.count,
          Porcentagem: `${item.percentage.toFixed(1)}%`
        }));
        break;
      default:
        csvData = reportData.monthlyComparison.map(item => ({
          Mês: item.month,
          Usuários: item.users,
          Operações: item.operations
        }));
    }

    const headers = Object.keys(csvData[0] || {});
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => `"${row[header]}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportType}_${dateRange.from}_${dateRange.to}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Relatórios Administrativos
            </h1>
            <p className="text-gray-400 text-lg mt-1">
              Análises detalhadas e métricas do sistema
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={exportCSV}
              variant="outline"
              className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar CSV
            </Button>
            <Button
              onClick={exportReport}
              className="bg-orange-600 hover:bg-orange-700"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar Relatório
            </Button>
          </div>
        </div>

        {/* Filtros */}
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Tipo de Relatório</label>
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger className="bg-gray-800 border-gray-600">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600">
                    <SelectItem value="overview">Visão Geral</SelectItem>
                    <SelectItem value="users">Usuários</SelectItem>
                    <SelectItem value="operations">Operações</SelectItem>
                    <SelectItem value="activity">Atividade</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Data Inicial</label>
                <Input
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => setDateRange({...dateRange, from: e.target.value})}
                  className="bg-gray-800 border-gray-600"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Data Final</label>
                <Input
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => setDateRange({...dateRange, to: e.target.value})}
                  className="bg-gray-800 border-gray-600"
                />
              </div>

              <div className="flex items-end">
                <Button
                  onClick={loadReportData}
                  className="bg-blue-600 hover:bg-blue-700 w-full"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Aplicar Filtros
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Métricas principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" />
                Usuários
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total:</span>
                  <span className="text-white font-bold">{metrics.totalUsers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Novos:</span>
                  <span className="text-green-400 font-bold">+{metrics.newUsers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Ativos:</span>
                  <span className="text-blue-400 font-bold">{metrics.activeUsers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Churn:</span>
                  <span className="text-red-400 font-bold">{metrics.churnRate.toFixed(1)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-purple-400" />
                Operações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total:</span>
                  <span className="text-white font-bold">{metrics.totalOperations}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Taxa de Sucesso:</span>
                  <span className="text-green-400 font-bold">{metrics.successRate.toFixed(1)}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-orange-400" />
                Período
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">De:</span>
                  <span className="text-white">{new Date(dateRange.from).toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Até:</span>
                  <span className="text-white">{new Date(dateRange.to).toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Dias:</span>
                  <span className="text-orange-400 font-bold">
                    {Math.ceil((new Date(dateRange.to) - new Date(dateRange.from)) / (1000 * 60 * 60 * 24))}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Gráficos baseados no tipo de relatório */}
        {reportType === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-white">Comparação Mensal</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={reportData.monthlyComparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis dataKey="month" stroke="#9ca3af" />
                    <YAxis stroke="#9ca3af" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1f2937', 
                        border: '1px solid #374151',
                        borderRadius: '8px'
                      }}
                    />
                    <Bar dataKey="users" fill="#3b82f6" name="Usuários" />
                    <Bar dataKey="operations" fill="#f59e0b" name="Operações" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-gray-900 border-gray-800">
              <CardHeader>
                <CardTitle className="text-white">Usuários por Role</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={reportData.usersByRole}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="count"
                      label={({ role, percentage }) => `${role} ${percentage.toFixed(1)}%`}
                    >
                      {reportData.usersByRole.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={['#3b82f6', '#f59e0b', '#10b981'][index % 3]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {reportType === 'users' && (
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Crescimento de Usuários</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={reportData.userGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1f2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="users" 
                    stroke="#10b981" 
                    fill="#10b981" 
                    fillOpacity={0.3}
                    name="Novos Usuários"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cumulative" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    name="Total Acumulado"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {reportType === 'operations' && (
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Performance de Operações</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={reportData.operationPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="status" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1f2937', 
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="count" fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}