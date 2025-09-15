import React, { useState, useEffect, useCallback, useRef } from "react";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, getYear, setYear, getMonth, startOfDay, endOfDay, isWithinInterval } from "date-fns";
import { ptBR } from 'date-fns/locale';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";
import {
  CreditCard,
  Users,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  RefreshCw,
  Download,
  Settings,
  Loader2,
  Search,
  X,
  Plus,
  MoreVertical,
  Edit3,
  Copy,
  Trash2,
  Package,
  FileText,
  Activity,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { stripeSync } from "@/api/functions";
import { toast } from "sonner";

// --- COMPONENTES DE FILTRO (AJUSTADOS) ---

const calendarClassNames = {
  months: 'flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0',
  month: 'space-y-4',
  caption: 'flex justify-center pt-1 relative items-center',
  caption_label: 'text-sm font-medium text-white',
  nav: 'space-x-1 flex items-center',
  nav_button: 'h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 text-white',
  table: 'w-full border-collapse space-y-1',
  head_row: 'flex',
  head_cell: 'text-gray-400 rounded-md w-9 font-normal text-[0.8rem]',
  row: 'flex w-full mt-2',
  cell: 'h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected])]:bg-gray-700 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20 text-white',
  day: 'h-9 w-9 p-0 font-normal aria-selected:opacity-100',
  day_selected: 'bg-orange-600 text-white hover:bg-orange-700 rounded-md',
  day_today: 'bg-gray-800 text-white rounded-md',
  day_outside: 'text-gray-500 opacity-50',
  day_disabled: 'text-gray-600 opacity-50',
  day_range_middle: 'aria-selected:bg-gray-700 aria-selected:text-white',
  day_hidden: 'invisible',
};

const WeekPicker = ({ onSelect }) => {
    const [hoveredWeek, setHoveredWeek] = useState(null);

    const handleDayEnter = (day) => {
        setHoveredWeek(startOfWeek(day, { weekStartsOn: 1 }));
    };

    const modifiers = {
        hovered: (date) => {
            return hoveredWeek && isWithinInterval(date, { start: hoveredWeek, end: endOfWeek(hoveredWeek, { weekStartsOn: 1 }) });
        }
    };

    return (
        <CalendarComponent
            locale={ptBR}
            mode="single"
            onSelect={onSelect}
            onDayPointerEnter={handleDayEnter}
            onDayPointerLeave={() => setHoveredWeek(null)}
            modifiers={modifiers}
            modifiersClassNames={{ hovered: 'bg-gray-700/80 rounded-md' }}
            classNames={calendarClassNames}
        />
    );
};

const MonthPicker = ({ onSelect }) => {
  const [viewDate, setViewDate] = useState(new Date());
  const months = Array.from({ length: 12 }, (_, i) => new Date(viewDate.getFullYear(), i, 1));

  return (
    <div className="p-2 bg-gray-900 border border-gray-700 rounded-md">
      <div className="flex justify-between items-center mb-2 px-2">
        <Button variant="ghost" size="sm" onClick={() => setViewDate(prev => new Date(prev.getFullYear() - 1, prev.getMonth(), 1))}>
          <ChevronLeft className="h-4 w-4 text-white" />
        </Button>
        <div className="font-semibold text-white">{viewDate.getFullYear()}</div>
        <Button variant="ghost" size="sm" onClick={() => setViewDate(prev => new Date(prev.getFullYear() + 1, prev.getMonth(), 1))}>
          <ChevronRight className="h-4 w-4 text-white" />
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {months.map(month => (
          <Button
            key={month.getMonth()}
            variant="ghost"
            className="text-center text-sm w-full justify-center text-white hover:bg-gray-700 hover:text-white"
            onClick={() => onSelect(month)}
          >
            {format(month, 'MMM', { locale: ptBR }).toUpperCase()}
          </Button>
        ))}
      </div>
    </div>
  );
};

const YearPicker = ({ onSelect }) => {
    const [baseYear, setBaseYear] = useState(getYear(new Date()));
    const years = Array.from({ length: 6 }, (_, i) => baseYear - 3 + i);

    return (
        <div className="p-2 bg-gray-900 border border-gray-700 rounded-md">
            <div className="flex justify-between items-center mb-2 px-2">
                <Button variant="ghost" size="sm" onClick={() => setBaseYear(y => y - 6)}>
                    <ChevronLeft className="h-4 w-4 text-white" />
                </Button>
                <div className="font-semibold text-white">{baseYear - 3} - {baseYear + 2}</div>
                <Button variant="ghost" size="sm" onClick={() => setBaseYear(y => y + 6)}>
                    <ChevronRight className="h-4 w-4 text-white" />
                </Button>
            </div>
             <div className="grid grid-cols-2 gap-1">
                {years.map(year => (
                    <Button
                        key={year}
                        variant="ghost"
                        className="text-center text-sm w-full justify-center text-white hover:bg-gray-700 hover:text-white"
                        onClick={() => onSelect(year)}
                    >
                        {year}
                    </Button>
                ))}
            </div>
        </div>
    );
};


const DateRangeFilter = ({ onFilterChange, filterLabel, isDisabled }) => {
  const subTriggerClassName = "hover:text-black focus:text-black data-[state=open]:text-black [&>svg]:hover:text-black [&>svg]:focus:text-black [&>svg]:data-[state=open]:text-black";
    
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 disabled:opacity-50 w-48 justify-start"
          disabled={isDisabled}
        >
          <CalendarIcon className="w-4 h-4 mr-2" />
          <span className="truncate">{filterLabel}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="bg-gray-800 border-gray-700 w-[420px] p-0 text-white">
        <div className="grid grid-cols-2 gap-x-1">
          {/* Coluna 1: Todo o Período */}
          <div className="p-1">
            <DropdownMenuItem onSelect={() => onFilterChange({ type: 'all', label: 'Todo o Período' })}>Todo o Período</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onFilterChange({ type: 'today', label: 'Dia Atual' })}>Dia Atual</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onFilterChange({ type: 'this_week', label: 'Semana Atual' })}>Semana Atual</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onFilterChange({ type: 'this_month', label: 'Mês Atual' })}>Mês Atual</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onFilterChange({ type: 'this_year', label: 'Ano Atual' })}>Ano Atual</DropdownMenuItem>
          </div>
          {/* Coluna 2: Específico */}
          <div className="p-1 border-l border-gray-700">
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={subTriggerClassName}>
                Dia Específico
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent className="p-0 bg-gray-900 border-gray-700">
                  <CalendarComponent
                    locale={ptBR}
                    mode="single"
                    onSelect={(date) => date && onFilterChange({ type: 'specific_day', label: `Dia: ${format(date, 'dd/MM/yy')}`, payload: { date } })}
                    initialFocus
                    classNames={calendarClassNames}
                  />
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={subTriggerClassName}>
                Semana Específica
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent className="p-0 bg-gray-900 border-gray-700">
                   <WeekPicker
                    onSelect={(date) => date && onFilterChange({
                        type: 'specific_week',
                        label: `Semana de ${format(startOfWeek(date, { weekStartsOn: 1 }), 'dd/MM')}`,
                        payload: { date }
                    })}
                   />
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={subTriggerClassName}>
                Mês Específico
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                 <DropdownMenuSubContent className="p-0 bg-transparent border-none">
                    <MonthPicker onSelect={(date) => onFilterChange({
                        type: 'specific_month',
                        label: `${format(date, 'MMM/yy', { locale: ptBR })}`,
                        payload: { date }
                    })} />
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className={subTriggerClassName}>
                Ano Específico
              </DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent className="p-0 bg-transparent border-none">
                    <YearPicker onSelect={(year) => onFilterChange({
                        type: 'specific_year',
                        label: `Ano: ${year}`,
                        payload: { year }
                    })} />
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};


const ConfigErrorPanel = ({ error }) => (
  <Card className="bg-red-900/20 border-red-700 text-white mb-6">
    <CardHeader>
      <CardTitle className="flex items-center gap-3 text-xl text-red-300">
        <AlertCircle className="w-6 h-6" />
        Ação Necessária: Configurar Integração Stripe
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <p className="text-red-200">
        O painel não pôde carregar os dados porque a chave da API do Stripe não foi encontrada no servidor.
      </p>
      <p className="text-sm text-red-300 bg-red-900/30 p-3 rounded-md">
        <strong>Mensagem de Erro:</strong> {error}
      </p>
      <div className="pt-2">
        <p className="font-bold text-white">Como resolver:</p>
        <ol className="list-decimal list-inside text-red-200 space-y-1 mt-1">
          <li>Vá para as <strong>Configurações (Settings)</strong> do seu aplicativo na plataforma Base44.</li>
          <li>Encontre a seção de <strong>Variáveis de Ambiente (Environment Variables)</strong>.</li>
          <li>Verifique se a variável <code className="bg-black px-1 rounded">STRIPE_SECRET_KEY</code> existe e tem o valor correto.</li>
          <li>Salve as configurações para garantir que o ambiente seja atualizado.</li>
        </ol>
      </div>
    </CardContent>
  </Card>
);

export default function AdminSubscriptions() {
  const [metrics, setMetrics] = useState({
    totalCustomers: 0,
    activeSubscriptions: 0,
    totalSubscriptions: 0,
    mrr: 0,
    netMrr: 0,
    arr: 0,
    monthlyRevenue: 0,
    subscriptionsByStatus: {},
    churnRate: 0,
    conversionRate: 0,
    avgRevenuePerUser: 0,
    growthRate: 0
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [chartData, setChartData] = useState({
    revenue: [],
    subscriptions: [],
    churn: []
  });

  const [lastUpdate, setLastUpdate] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  const [isConfigured, setIsConfigured] = useState(true);
  const [configError, setConfigError] = useState("");

  const [dateFilter, setDateFilter] = useState({ from: null, to: null });
  const [filterLabel, setFilterLabel] = useState("Todo o Período");
  
  const lastUpdateRef = useRef(lastUpdate);
  useEffect(() => {
    lastUpdateRef.current = lastUpdate;
  }, [lastUpdate]);

  const retryWithBackoff = useCallback(async (fn, maxRetries = 3, delay = 1000) => {
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        if (i === maxRetries - 1) throw error;
        
        const isTransientError = error.message?.includes('Rate limit') || 
                                 error.response?.status === 429 ||
                                 error.message?.includes('Network Error') ||
                                 error.message?.includes('Failed to fetch') ||
                                 error.code === 'ECONNABORTED';

        const waitTime = isTransientError ? delay * (i + 1) * 2 : delay * (i + 1);
        console.log(`⏳ Tentativa ${i + 1} falhou${isTransientError ? ' (erro transitório)' : ''}, aguardando ${waitTime}ms...`, error.message);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }, []);

  const calculateConversionRate = useCallback((metricsData) => {
    if (metricsData.totalCustomers === 0) return 0;
    return ((metricsData.activeSubscriptions / metricsData.totalCustomers) * 100).toFixed(1);
  }, []);

  const calculateNetARPU = useCallback((metricsData) => {
    if (metricsData.activeSubscriptions === 0) return 0;
    return Math.round(metricsData.netMrr / metricsData.activeSubscriptions);
  }, []);

  const calculateGrowthRate = useCallback(async () => {
    try {
      return 0;
    } catch (error) {
      console.error('Erro ao calcular taxa de crescimento:', error);
      return 0;
    }
  }, []);

  const prepareChartData = useCallback(async (currentMetrics) => {
    try {
      const res = await stripeSync({ operation: 'get_historical_metrics', metrics: currentMetrics });
      const historicalResponse = res.data;
      
      if (historicalResponse.success && historicalResponse.historicalData) {
        const { historicalData } = historicalResponse;
        const revenueData = historicalData.map(d => ({ month: d.month, mrr: d.mrr, revenue: d.revenue }));
        const subscriptionData = historicalData.map(d => ({ month: d.month, active: currentMetrics.activeSubscriptions, new: d.new, canceled: d.canceled }));
        const churnData = historicalData.map(d => ({ month: d.month, churnRate: d.churnRate }));

        setChartData({ revenue: revenueData, subscriptions: subscriptionData, churn: churnData });
      } else {
        setChartData({ revenue: [], subscriptions: [], churn: [] });
        console.warn("Dados históricos não disponíveis no backend.");
      }
    } catch (error) {
      console.error('Erro ao preparar dados de gráficos:', error);
      toast.error('Erro ao carregar dados dos gráficos');
      setChartData({ revenue: [], subscriptions: [], churn: [] });
    }
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setIsConfigured(true);
    setConfigError("");

    try {
      console.log('📊 Carregando métricas principais para o período:', dateFilter);
      const payload = {
        operation: 'get_metrics',
        startDate: dateFilter.from ? dateFilter.from.toISOString() : null,
        endDate: dateFilter.to ? dateFilter.to.toISOString() : null,
      };
      const res = await retryWithBackoff(() => stripeSync(payload));
      const metricsResponse = res.data;

      if (metricsResponse?.success) {
        setIsConfigured(true);
        const fetchedMetrics = metricsResponse.metrics;
        
        const conversionRate = calculateConversionRate(fetchedMetrics);
        const avgRevenuePerUser = calculateNetARPU(fetchedMetrics);
        const growthRate = await calculateGrowthRate();

        const enhancedMetrics = {
          ...fetchedMetrics,
          conversionRate,
          avgRevenuePerUser,
          growthRate
        };
        
        setMetrics(enhancedMetrics);
        await prepareChartData(enhancedMetrics);
        setLastUpdate(new Date().toISOString());
        
        console.log('✅ Métricas atualizadas:', enhancedMetrics);
      } else {
        if (metricsResponse?.error_code === "STRIPE_KEY_NOT_CONFIGURED") {
          setIsConfigured(false);
          setConfigError(metricsResponse.error);
          toast.error("Erro de configuração do Stripe: Chave não encontrada.");
        } else {
          toast.error(metricsResponse?.error || 'Falha ao carregar métricas.');
        }
        setMetrics({
          totalCustomers: 0, activeSubscriptions: 0, totalSubscriptions: 0, mrr: 0, netMrr: 0, arr: 0,
          monthlyRevenue: 0, subscriptionsByStatus: {}, churnRate: 0, conversionRate: 0,
          avgRevenuePerUser: 0, growthRate: 0
        });
      }
    } catch (error) {
      console.error("Erro ao carregar dados das assinaturas:", error);
      const errorMessage = error.response?.data?.error || 'Erro ao conectar com o servidor.';
      if (error.response?.data?.error_code === "STRIPE_KEY_NOT_CONFIGURED") {
        setIsConfigured(false);
        setConfigError(error.response.data.error);
        toast.error("Erro de configuração do Stripe: Chave não encontrada.");
      } else {
        toast.error(errorMessage);
      }
      setMetrics({
        totalCustomers: 0, activeSubscriptions: 0, totalSubscriptions: 0, mrr: 0, netMrr: 0, arr: 0,
        monthlyRevenue: 0, subscriptionsByStatus: {}, churnRate: 0, conversionRate: 0,
        avgRevenuePerUser: 0, growthRate: 0
      });
    } finally {
        setIsLoading(false);
    }
  }, [dateFilter, calculateConversionRate, calculateNetARPU, calculateGrowthRate, retryWithBackoff, prepareChartData]);

  const handleDateFilterChange = ({ type, label, payload = {} }) => {
    const now = new Date();
    let from, to;

    switch (type) {
        case 'today':
            from = startOfDay(now);
            to = endOfDay(now);
            break;
        case 'this_week':
            from = startOfWeek(now, { weekStartsOn: 1 });
            to = endOfWeek(now, { weekStartsOn: 1 });
            break;
        case 'this_month':
            from = startOfMonth(now);
            to = endOfMonth(now);
            break;
        case 'this_year':
            from = startOfYear(now);
            to = endOfYear(now);
            break;
        case 'specific_day':
            from = startOfDay(payload.date);
            to = endOfDay(payload.date);
            break;
        case 'specific_week':
            from = startOfWeek(payload.date, { weekStartsOn: 1 });
            to = endOfWeek(payload.date, { weekStartsOn: 1 });
            break;
        case 'specific_month':
            from = startOfMonth(payload.date);
            to = endOfMonth(payload.date);
            break;
        case 'specific_year':
            from = startOfYear(new Date(payload.year, 0, 1));
            to = endOfYear(new Date(payload.year, 11, 31));
            break;
        case 'all':
        default:
            from = null;
            to = null;
    }
    setDateFilter({ from, to });
    setFilterLabel(label);
  };
  
  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSync = async (syncType = 'sync_all') => {
    setIsRefreshing(true);
    toast.info(`Iniciando sincronização: ${syncType}`);
    try {
      console.log(`🔄 Iniciando sincronização: ${syncType}`);
      const res = await retryWithBackoff(() => stripeSync({ operation: syncType }));
      const response = res.data;

      if (response?.success) {
        await loadData();
        toast.success("✅ Sincronização concluída com sucesso");
      } else {
        console.warn("⚠️ Sincronização falhou:", response);
        if (response?.error_code === "STRIPE_KEY_NOT_CONFIGURED") {
          setIsConfigured(false);
          setConfigError(response.error);
          toast.error("Erro de configuração do Stripe: Chave não encontrada.");
        } else {
          toast.error(response?.error || `⚠️ Sincronização falhou`);
        }
      }
    } catch (error) {
      console.error("❌ Erro na sincronização:", error);
      const errorMessage = error.response?.data?.error || `❌ Erro na sincronização: ${error.message}`;
      if (error.response?.data?.error_code === "STRIPE_KEY_NOT_CONFIGURED") {
        setIsConfigured(false);
        setConfigError(error.response.data.error);
        toast.error("Erro de configuração do Stripe: Chave não encontrada.");
      } else {
        toast.error(errorMessage);
      }
    }
    setIsRefreshing(false);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount / 100);
  };

  const StatCard = ({ title, value, icon: Icon, color, subtitle, trend, isRealtime = false }) => (
    <Card className="bg-gray-900 border-gray-800 hover:border-orange-500 transition-all duration-300">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="flex items-center gap-2">
          <CardTitle className="text-sm font-medium text-gray-300">{title}</CardTitle>
          {isRealtime && (
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" title="Atualização em tempo real" />
          )}
        </div>
        <Icon className={`w-5 h-5 ${color}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white mb-1">{value}</div>
        {subtitle && (
          <p className="text-xs text-gray-400 flex items-center gap-1">
            {trend && <TrendingUp className="w-3 h-3" />}
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );

  const getStatusData = () => {
    return Object.entries(metrics.subscriptionsByStatus).map(([status, count]) => {
      const colors = {
        active: '#10b981', past_due: '#f59e0b', canceled: '#ef4444',
        trialing: '#3b82f6', incomplete: '#6b7280'
      };
      return {
        name: status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '),
        value: count, color: colors[status] || '#6b7280'
      };
    });
  };

  if (isLoading && isConfigured) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <CreditCard className="w-16 h-16 text-orange-500 animate-pulse mx-auto mb-4" />
          <p className="text-white text-lg">Carregando dados das assinaturas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto p-6 space-y-8">

        {!isConfigured && <ConfigErrorPanel error={configError} />}

        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
              Assinaturas
            </h1>
            <div className="flex items-center gap-4 mt-2">
              <p className="text-gray-400 text-lg">
                Controle das assinaturas e pagamentos
              </p>
              {lastUpdate && (
                <Badge variant="outline" className="text-xs border-gray-700 text-gray-400">
                  Atualizado: {new Date(lastUpdate).toLocaleTimeString('pt-BR')}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex gap-3">
             <DateRangeFilter 
                onFilterChange={handleDateFilterChange}
                filterLabel={filterLabel}
                isDisabled={!isConfigured}
             />
            
            <Button
              onClick={() => handleSync()}
              disabled={isRefreshing || !isConfigured}
              variant="outline"
              className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Sincronizando...' : 'Sincronizar'}
            </Button>

            <Button className="bg-orange-600 hover:bg-orange-700 disabled:opacity-50" disabled={!isConfigured}>
              <Download className="w-4 h-4 mr-2" />
              Exportar Relatório
            </Button>
          </div>
        </div>

        <div className={!isConfigured ? 'opacity-30 pointer-events-none' : ''}>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6">
            <StatCard
              title="Clientes Totais" value={metrics.totalCustomers.toLocaleString()}
              icon={Users} color="text-blue-400" subtitle="Base de clientes" isRealtime={true}
            />
            <StatCard
              title="Assinaturas Ativas" value={metrics.activeSubscriptions.toLocaleString()}
              icon={CheckCircle} color="text-green-400"
              subtitle={`${((metrics.activeSubscriptions / metrics.totalSubscriptions) * 100 || 0).toFixed(1)}% do total`}
              isRealtime={true}
            />
            <StatCard
              title="MRR (Bruto)" value={formatCurrency(metrics.mrr)}
              icon={DollarSign} color="text-orange-400"
              subtitle="Receita recorrente mensal" trend={true} isRealtime={true}
            />
            <StatCard
              title="MRR (Líquido)" value={formatCurrency(metrics.netMrr)}
              icon={Activity} color="text-teal-400"
              subtitle="MRR após taxas" trend={true} isRealtime={true}
            />
            <StatCard
              title="Taxa de Conversão" value={`${metrics.conversionRate || 0}%`}
              icon={TrendingUp} color="text-purple-400"
              subtitle="Visitantes → Assinantes" isRealtime={true}
            />
            <StatCard
              title="ARPU (Líquido)" value={formatCurrency(metrics.avgRevenuePerUser || 0)}
              icon={DollarSign} color="text-cyan-400"
              subtitle="Receita líquida por usuário" isRealtime={true}
            />
          </div>

          <Tabs defaultValue="overview" className="space-y-6 mt-6" onValueChange={setActiveTab}>
            <TabsList className="bg-gray-800 border-gray-700 grid grid-cols-4">
              <TabsTrigger value="overview" className="text-white data-[state=active]:bg-orange-600">
                Visão Geral
              </TabsTrigger>
              <TabsTrigger value="customers" className="text-white data-[state=active]:bg-orange-600">
                Clientes
              </TabsTrigger>
              <TabsTrigger value="plans" className="text-white data-[state=active]:bg-orange-600">
                Planos
              </TabsTrigger>
              <TabsTrigger value="reports" className="text-white data-[state=active]:bg-orange-600">
                Relatórios
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                <Card className="bg-gray-900 border-gray-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-green-400" />
                      Receita Mensal (MRR)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={chartData.revenue}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="month" stroke="#9ca3af" />
                        <YAxis stroke="#9ca3af" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1f2937',
                            border: '1px solid #374151',
                            borderRadius: '8px'
                          }}
                          formatter={(value) => [formatCurrency(value), 'MRR']}
                        />
                        <Area
                          type="monotone"
                          dataKey="mrr"
                          stroke="#10b981"
                          fill="#10b981"
                          fillOpacity={0.3}
                          name="MRR"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900 border-gray-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <CreditCard className="w-5 h-5 text-blue-400" />
                      Status das Assinaturas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {getStatusData().length > 0 ? (
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={getStatusData()}
                            cx="50%"
                            cy="50%"
                            outerRadius={100}
                            dataKey="value"
                            label={({ name, value }) => `${name}: ${value}`}
                          >
                            {getStatusData().map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-[300px] flex items-center justify-center">
                        <div className="text-center">
                          <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-400">Nenhuma assinatura encontrada</p>
                          <p className="text-gray-500 text-sm mt-2">
                            Os dados aparecerão aqui após as primeiras assinaturas
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-gray-900 border-gray-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-purple-400" />
                      Crescimento de Assinaturas
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={chartData.subscriptions}>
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
                        <Bar dataKey="new" fill="#10b981" name="Novas" />
                        <Bar dataKey="canceled" fill="#ef4444" name="Canceladas" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900 border-gray-800">
                  <CardHeader>
                    <CardTitle className="text-white flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-red-400" />
                      Taxa de Churn
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={chartData.churn}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="month" stroke="#9ca3af" />
                        <YAxis stroke="#9ca3af" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1f2937',
                            border: '1px solid #374151',
                            borderRadius: '8px'
                          }}
                          formatter={(value) => [`${value}%`, 'Taxa de Churn']}
                        />
                        <Line
                          type="monotone"
                          dataKey="churnRate"
                          stroke="#ef4444"
                          strokeWidth={2}
                          name="Taxa de Churn (%)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="customers">
              <CustomersTab isActive={activeTab === 'customers'} isConfigured={isConfigured} />
            </TabsContent>

            <TabsContent value="plans">
              <PlansTab isActive={activeTab === 'plans'} isConfigured={isConfigured} />
            </TabsContent>

            <TabsContent value="reports">
              <ReportsTab isActive={activeTab === 'reports'} isConfigured={isConfigured} />
            </TabsContent>

          </Tabs>
        </div>

      </div>
    </div>
  );
}

function CustomersTab({ isActive, isConfigured }) {
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerMetrics, setCustomerMetrics] = useState({
    totalActive: 0,
    newThisMonth: 0,
    churnRate: 0,
    avgRevenue: 0
  });

  const calculateCustomerMetrics = useCallback(() => {
    if (customers.length === 0) {
      setCustomerMetrics({
        totalActive: 0,
        newThisMonth: 0,
        churnRate: 0,
        avgRevenue: 0
      });
      return;
    }

    const activeCustomers = customers.filter(c => c.status === 'active');
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const newCustomersThisMonth = customers.filter(c =>
      new Date(c.createdAt) >= firstDayOfMonth
    ).length;

    const totalMonthlyRevenue = activeCustomers.reduce((sum, c) => sum + (c.monthlyValue || 0), 0);
    const avgRevenue = activeCustomers.length > 0 ? totalMonthlyRevenue / activeCustomers.length : 0;

    const churnRate = customers.length > 0 ? 
      ((customers.filter(c => c.status === 'canceled').length / customers.length) * 100) : 0;

    setCustomerMetrics({
      totalActive: activeCustomers.length,
      newThisMonth: newCustomersThisMonth,
      churnRate: parseFloat(churnRate.toFixed(1)),
      avgRevenue: avgRevenue
    });
  }, [customers]);

  const loadCustomers = useCallback(async () => {
    if (!isConfigured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const syncRes = await stripeSync({ operation: 'sync_customers' });
      if (!syncRes.data.success) throw new Error(syncRes.data.error || 'Falha na sincronização de clientes');

      const listRes = await stripeSync({ operation: 'list_customers', limit: 100 });
      if (listRes.data.success) {
        setCustomers(listRes.data.customers || []);
      } else {
        throw new Error(listRes.data.error || 'Falha ao listar clientes após sincronização');
      }
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      toast.error(error.message);
      setCustomers([]);
    }
    setIsLoading(false);
  }, [isConfigured]);

  const filterCustomers = useCallback(() => {
    let filtered = customers;

    if (searchTerm) {
      filtered = filtered.filter(customer =>
        customer.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.stripe_customer_id?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(customer => customer.status === statusFilter);
    }

    setFilteredCustomers(filtered);
  }, [customers, searchTerm, statusFilter]);

  useEffect(() => {
    if (isActive && !hasLoaded) {
      loadCustomers();
      setHasLoaded(true);
    }
  }, [isActive, hasLoaded, loadCustomers]);

  useEffect(() => {
    if (customers.length > 0) {
      calculateCustomerMetrics();
    }
  }, [customers, calculateCustomerMetrics]);

  useEffect(() => {
    filterCustomers();
  }, [filterCustomers]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format((amount || 0) / 100);
  };

  const getStatusBadge = (status) => {
    const colors = {
      active: "bg-green-900/30 text-green-300 border-green-600",
      canceled: "bg-red-900/30 text-red-300 border-red-600",
      trialing: "bg-blue-900/30 text-blue-300 border-blue-600",
      past_due: "bg-yellow-900/30 text-yellow-300 border-yellow-600",
      incomplete: "bg-gray-900/30 text-gray-300 border-gray-600"
    };

    const labels = {
      active: "Ativo",
      canceled: "Cancelado",
      trialing: "Trial",
      past_due: "Em Atraso",
      incomplete: "Incompleto"
    };

    return (
      <Badge className={`${colors[status] || colors.incomplete} border text-xs`}>
        {labels[status] || status}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Carregando clientes...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Clientes Ativos</p>
                <p className="text-2xl font-bold text-white">{customerMetrics.totalActive}</p>
              </div>
              <Users className="w-8 h-8 text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Novos Este Mês</p>
                <p className="text-2xl font-bold text-white">{customerMetrics.newThisMonth}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Taxa de Churn</p>
                <p className="text-2xl font-bold text-white">{customerMetrics.churnRate.toFixed(1)}%</p>
              </div>
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">Receita Média</p>
                <p className="text-2xl font-bold text-white">{formatCurrency(customerMetrics.avgRevenue)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-purple-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Buscar por nome, email ou ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-gray-800 border-gray-700 text-white"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40 bg-gray-800 border-gray-700 text-white">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="active">Ativos</SelectItem>
              <SelectItem value="canceled">Cancelados</SelectItem>
              <SelectItem value="trialing">Em Trial</SelectItem>
              <SelectItem value="past_due">Em Atraso</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={loadCustomers} variant="outline" className="bg-gray-800 border-gray-700" disabled={!isConfigured}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Sincronizar
          </Button>

          <Button className="bg-orange-600 hover:bg-orange-700" disabled={!isConfigured}>
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {customers.length === 0 && !isLoading && (
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-8">
            <div className="text-center">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Nenhum cliente encontrado</h3>
              <p className="text-gray-400 mb-4">
                Os clientes aparecerão aqui assim que alguém assinar um dos planos.
              </p>
              <div className="flex justify-center gap-4 text-sm text-gray-500">
                <span>• BASIC: R$ 37,00/mês</span>
                <span>• PRO: R$ 57,00/mês</span>
                <span>• MASTER: R$ 97,00/mês</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {filteredCustomers.length > 0 && (
        <Card className="bg-gray-900 border-gray-800">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-700">
              <thead className="bg-gray-800">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Cliente
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Plano
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Valor Mensal
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Próxima Cobrança
                  </th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.stripe_customer_id} className="hover:bg-gray-800">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div>
                          <div className="text-sm font-medium text-white">{customer.name}</div>
                          <div className="text-sm text-gray-400">{customer.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {customer.plan || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {formatCurrency(customer.monthlyValue)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {getStatusBadge(customer.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {customer.nextBilling ? new Date(customer.nextBilling).toLocaleDateString('pt-BR') : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Button variant="ghost" size="sm" onClick={() => { setSelectedCustomer(customer); setShowCustomerModal(true); }}>
                        <Edit3 className="w-4 h-4 text-gray-400 hover:text-orange-500" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {showCustomerModal && selectedCustomer && (
        <CustomerDetailsModal
          customer={selectedCustomer}
          onClose={() => setShowCustomerModal(false)}
          getStatusBadge={getStatusBadge}
        />
      )}
    </div>
  );
}

function PlansTab({ isActive, isConfigured }) {
  const [plans, setPlans] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const loadPlans = useCallback(async () => {
    if (!isConfigured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const syncRes = await stripeSync({ operation: 'sync_plans' });
      if (!syncRes.data.success) throw new Error(syncRes.data.error || 'Falha no sync de planos');
      
      const listRes = await stripeSync({ operation: 'list_plans', limit: 100 });
      if (listRes.data.success) {
        setPlans(listRes.data.plans || []);
      } else {
        throw new Error(listRes.data.error || 'Falha ao listar planos');
      }
    } catch (error) {
      console.error('Erro ao carregar planos:', error);
      toast.error(error.message);
    }
    setIsLoading(false);
  }, [isConfigured]);

  useEffect(() => {
    if (isActive && !hasLoaded) {
      loadPlans();
      setHasLoaded(true);
    }
  }, [isActive, hasLoaded, loadPlans]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(amount / 100);
  };

  const getPlanIcon = (planName) => {
    const icons = {
      GRATUITO: <Package className="w-6 h-6 text-white" />,
      BASIC: <Package className="w-6 h-6 text-white" />,
      PRO: <Package className="w-6 h-6 text-white" />,
      MASTER: <Package className="w-6 h-6 text-white" />
    };
    return icons[planName] || <Package className="w-6 h-6 text-white" />;
  };

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <Loader2 className="w-8 h-8 text-orange-500 animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Carregando planos...</p>
      </div>
    );
  }
  
  if (plans.length === 0 && hasLoaded) {
      return (
        <Card className="bg-gray-900 border-gray-800">
            <CardContent className="p-8 text-center">
                 <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                 <h3 className="text-xl font-semibold text-white mb-2">Nenhum plano encontrado</h3>
                 <p className="text-gray-400 mb-4">
                    Os planos de assinatura do seu Stripe aparecerão aqui.
                 </p>
            </CardContent>
        </Card>
      )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Gestão de Planos</h2>
          <p className="text-gray-400">{plans.length} planos disponíveis</p>
        </div>

        <div className="flex gap-3">
          <Button onClick={loadPlans} variant="outline" className="bg-gray-800 border-gray-700" disabled={!isConfigured}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Sincronizar
          </Button>

          <Button onClick={() => setShowCreateModal(true)} className="bg-orange-600 hover:bg-orange-700" disabled={!isConfigured}>
            <Plus className="w-4 h-4 mr-2" />
            Criar Novo Plano
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => (
          <Card key={plan.id} className="bg-gray-900 border-gray-800 relative hover:border-orange-500 transition-all flex flex-col">
            {plan.isPopular && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-orange-600 text-white px-4 py-1">
                  Mais Popular
                </Badge>
              </div>
            )}

            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-white text-xl flex items-center gap-2">
                    {getPlanIcon(plan.name)}
                    {plan.name}
                  </CardTitle>
                  <p className="text-gray-400 text-sm mt-1">{plan.description}</p>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-gray-400" disabled={!isConfigured}>
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-gray-800 border-gray-700">
                    <DropdownMenuItem onClick={() => setSelectedPlan(plan)}>
                      <Edit3 className="w-4 h-4 mr-2" />
                      Ver Detalhes
                    </DropdownMenuItem>
                    {plan.stripeLink && (
                      <DropdownMenuItem onClick={() => window.open(plan.stripeLink, '_blank')}>
                        <Copy className="w-4 h-4 mr-2" />
                        Abrir Link Stripe
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 flex-grow flex flex-col">
              <div className="text-center">
                <div className="text-3xl font-bold text-white">
                  {formatCurrency(plan.amount)}
                </div>
                <div className="text-gray-400 text-sm">
                  {plan.interval ? `por ${plan.interval === 'month' ? 'mês' : plan.interval}` : 'grátis para sempre'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-lg font-semibold text-white">{plan.subscribers || 0}</div>
                  <div className="text-xs text-gray-400">Assinantes</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-white">{formatCurrency(plan.monthlyRevenue || 0)}</div>
                  <div className="text-xs text-gray-400">Receita/Mês</div>
                </div>
              </div>

              <div className="flex-grow"></div>
              
              <div className="pt-4 border-t border-gray-800">
                <Badge
                  className={plan.active ?
                    "bg-green-900/30 text-green-300 border-green-600" :
                    "bg-gray-900/30 text-gray-300 border-gray-600"
                  }
                >
                  {plan.active ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ReportsTab({ isActive, isConfigured }) {
    const [metrics, setMetrics] = useState({
        mrr: 0, netMrr: 0, arr: 0, netArr: 0,
        totalSubscribers: 0, churnRate: 0, ltv: 0,
    });
    const [isLoading, setIsLoading] = useState(false);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [dateFilter, setDateFilter] = useState({ from: null, to: null });
    const [filterLabel, setFilterLabel] = useState("Todo o Período");

    const loadReportData = useCallback(async () => {
        if (!isConfigured) return;
        setIsLoading(true);
        try {
            const payload = {
                operation: 'get_metrics',
                startDate: dateFilter.from ? dateFilter.from.toISOString() : null,
                endDate: dateFilter.to ? dateFilter.to.toISOString() : null,
            };
            const res = await stripeSync(payload);
            if (res.data?.success) {
                const fetchedMetrics = res.data.metrics;
                setMetrics({
                    mrr: fetchedMetrics.mrr || 0,
                    netMrr: fetchedMetrics.netMrr || 0,
                    arr: fetchedMetrics.arr || 0,
                    netArr: (fetchedMetrics.netMrr || 0) * 12,
                    totalSubscribers: fetchedMetrics.activeSubscriptions || 0,
                    churnRate: 0, // Churn rate calculation would need historical data
                    ltv: 0, // LTV calculation is complex and not implemented
                });
            } else {
                toast.error(res.data?.error || "Falha ao carregar dados do relatório.");
            }
        } catch (error) {
            toast.error("Erro ao conectar com o servidor para buscar dados do relatório.");
            console.error("Erro em ReportsTab:", error);
        } finally {
            setIsLoading(false);
        }
    }, [isConfigured, dateFilter]);

    useEffect(() => {
        if (isActive && !hasLoaded) {
            loadReportData();
            setHasLoaded(true);
        }
    }, [isActive, hasLoaded, loadReportData]);

    useEffect(() => {
        if (isActive) {
            loadReportData();
        }
    }, [isActive, dateFilter, loadReportData]);
    
    const handleDateFilterChange = ({ type, label, payload = {} }) => {
        const now = new Date();
        let from, to;

        switch (type) {
            case 'today': from = startOfDay(now); to = endOfDay(now); break;
            case 'this_week': from = startOfWeek(now, { weekStartsOn: 1 }); to = endOfWeek(now, { weekStartsOn: 1 }); break;
            case 'this_month': from = startOfMonth(now); to = endOfMonth(now); break;
            case 'this_year': from = startOfYear(now); to = endOfYear(now); break;
            case 'specific_day': from = startOfDay(payload.date); to = endOfDay(payload.date); break;
            case 'specific_week': from = startOfWeek(payload.date, { weekStartsOn: 1 }); to = endOfWeek(payload.date, { weekStartsOn: 1 }); break;
            case 'specific_month': from = startOfMonth(payload.date); to = endOfMonth(payload.date); break;
            case 'specific_year': from = startOfYear(new Date(payload.year, 0, 1)); to = endOfYear(new Date(payload.year, 11, 31)); break;
            case 'all': default: from = null; to = null;
        }
        setDateFilter({ from, to });
        setFilterLabel(label);
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount / 100);
    };

    const exportReport = (format) => {
        if (!isConfigured) return;
        toast.info(`Exportando relatório em ${format}...`);
    };

    if (isLoading) {
        return (
            <div className="text-center py-12">
                <Loader2 className="w-8 h-8 text-orange-500 animate-spin mx-auto mb-4" />
                <p className="text-gray-400">Carregando relatórios...</p>
            </div>
        );
    }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Relatórios e Analytics</h2>
          <p className="text-gray-400">Insights detalhados do seu negócio</p>
        </div>

        <div className="flex gap-3">
          <DateRangeFilter
            onFilterChange={handleDateFilterChange}
            filterLabel={filterLabel}
            isDisabled={!isConfigured || isLoading}
          />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="bg-orange-600 hover:bg-orange-700" disabled={!isConfigured}>
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-gray-800 border-gray-700 text-white">
              <DropdownMenuItem onClick={() => exportReport('csv')}>
                <FileText className="w-4 h-4 mr-2" />
                CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportReport('xlsx')}>
                <FileText className="w-4 h-4 mr-2" />
                Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportReport('pdf')}>
                <FileText className="w-4 h-4 mr-2" />
                PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-gray-400">MRR (Bruto)</p>
              <p className="text-xl font-bold text-white">{formatCurrency(metrics.mrr)}</p>
              <p className="text-xs text-gray-500">Receita recorrente mensal</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-gray-400">MRR (Líquido)</p>
              <p className="text-xl font-bold text-white">{formatCurrency(metrics.netMrr)}</p>
              <p className="text-xs text-gray-500">Após taxas da Stripe</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-gray-400">ARR (Bruto)</p>
              <p className="text-xl font-bold text-white">{formatCurrency(metrics.arr)}</p>
              <p className="text-xs text-gray-500">Receita anual bruta</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-gray-400">ARR (Líquido)</p>
              <p className="text-xl font-bold text-white">{formatCurrency(metrics.netArr)}</p>
              <p className="text-xs text-gray-500">Receita anual líquida</p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-gray-400">Taxa Churn</p>
              <p className="text-xl font-bold text-white">{metrics.churnRate.toFixed(1)}%</p>
              <p className="text-xs text-gray-500">Cancelamentos</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardContent className="p-4">
            <div className="text-center">
              <p className="text-sm text-gray-400">LTV</p>
              <p className="text-xl font-bold text-white">{formatCurrency(metrics.ltv)}</p>
              <p className="text-xs text-gray-500">Valor do tempo de vida</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-400" />
              Receita
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              <div className="text-center">
                <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-400">Gráfico de receita aparecerá aqui</p>
                <p className="text-gray-500 text-sm mt-2">Dados preenchidos após as primeiras assinaturas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-400" />
              Assinantes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              <div className="text-center">
                <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-400">Gráfico de crescimento aparecerá aqui</p>
                <p className="text-gray-500 text-sm mt-2">Dados preenchidos após as primeiras assinaturas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-gray-900 border-gray-800">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-orange-400" />
            Taxa de Churn Mensal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[250px] flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">Análise de churn aparecerá aqui</p>
              <p className="text-gray-500 text-sm mt-2">Dados preenchidos após as primeiras assinaturas</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CustomerDetailsModal({ customer, onClose, getStatusBadge }) {
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format((amount || 0) / 100);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-800">
          <h2 className="text-2xl font-bold text-white">Detalhes do Cliente</h2>
          <Button variant="ghost" onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Informações Pessoais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-sm text-gray-400">Nome</label>
                <p className="text-white">{customer.name}</p>
              </div>
              <div>
                <label className="text-sm text-gray-400">Email</label>
                <p className="text-white">{customer.email}</p>
              </div>
              <div>
                <label className="text-sm text-gray-400">ID Stripe</label>
                <p className="text-white font-mono text-sm">{customer.stripe_customer_id}</p>
              </div>
              <div>
                <label className="text-sm text-gray-400">Cadastrado em</label>
                <p className="text-white">{new Date(customer.createdAt).toLocaleDateString('pt-BR')}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Assinatura Atual</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-sm text-gray-400">Plano</label>
                <p className="text-white">{customer.plan}</p>
              </div>
              <div>
                <label className="text-sm text-gray-400">Status</label>
                <div className="mt-1">
                  {getStatusBadge(customer.status)}
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400">Próxima Cobrança</label>
                <p className="text-white">{customer.nextBilling ? new Date(customer.nextBilling).toLocaleDateString('pt-BR') : 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm text-gray-400">Valor Mensal</label>
                <p className="text-white font-semibold">
                  {formatCurrency(customer.monthlyValue)}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="p-6 border-t border-gray-800 flex gap-3 flex-wrap">
          <Button className="bg-blue-600 hover:bg-blue-700">
            Alterar Plano
          </Button>
          <Button variant="outline" className="border-yellow-600 text-yellow-400 hover:bg-yellow-600 hover:text-white">
            Pausar Assinatura
          </Button>
          <Button variant="outline" className="border-green-600 text-green-400 hover:bg-green-600 hover:text-white">
            Aplicar Desconto
          </Button>
          <Button variant="outline" className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white">
            Cancelar Assinatura
          </Button>
        </div>
      </div>
    </div>
  );
}