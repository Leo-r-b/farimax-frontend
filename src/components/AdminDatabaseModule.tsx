import * as React from 'react';
import { Database, Trash2, Download, RefreshCw, AlertTriangle, ChevronDown, ChevronRight, Copy, Check, Search, Pencil, Sprout, Users } from 'lucide-react';
import {
  adminGetStats, adminGetTables, adminResetDb, adminClearDb, adminSeedDb,
  adminExportDb, adminDeleteRow,
  updateLote, updateReator, updateAnalise, updateLaudo,
} from '../lib/api';
import { AdminUsersPanel } from './AdminUsersPanel';

interface Props {
  onRefresh: () => void;
}

interface DbStats {
  lotes: number;
  reatores: number;
  analises: number;
  laudos: number;
}

const STATUS_LABELS: Record<string, string> = {
  portaria: 'Portaria', balanca: 'Balança', laboratorio: 'Laboratório',
  comercial: 'Comercial', pesagem_final: 'Pesagem Final', producao: 'Produção', descanso: 'Descanso',
  tridecanter: 'Tridecanter', estoque: 'Estoque', concluido: 'Concluído', reprovado: 'Reprovado',
};

const STATUS_COLORS: Record<string, string> = {
  portaria: '#a78bfa', balanca: '#6ee7b7', laboratorio: '#fbbf24',
  comercial: '#60a5fa', pesagem_final: '#22d3ee', producao: '#fb923c', descanso: '#22d3ee',
  tridecanter: '#818cf8', estoque: '#34d399', concluido: '#4ade80', reprovado: '#f87171',
};

const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([v, l]) => ({ value: v, label: l }));

const DECISAO_OPTIONS = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'recusado', label: 'Recusado' },
];

const FASE_OPTIONS = [
  { value: 'inicio', label: 'Início' },
  { value: 'autorizacao', label: 'Autorização' },
  { value: 'aquecimento', label: 'Aquecimento' },
  { value: 'acidificacao', label: 'Acidificação' },
  { value: 'ph_check', label: 'Verif. pH' },
  { value: 'cozimento', label: 'Cozimento' },
  { value: 'transferencia', label: 'Transferência' },
];

const RESULTADO_OPTIONS = [
  { value: 'aguardando', label: 'Aguardando' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'reprovado', label: 'Reprovado' },
];

const LAUDO_RESULTADO_OPTIONS = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'aprovado', label: 'Aprovado' },
  { value: 'retrab', label: 'Retrabalho' },
  { value: 'descarte', label: 'Descarte' },
];

const SNAKE_TO_CAMEL: Record<string, string> = {
  placa: 'placa', placa_carreta: 'placaCarreta', motorista: 'motorista',
  fornecedor: 'fornecedor', produto: 'produto', peso_entrada: 'pesoEntrada',
  peso_bruto: 'pesoBruto', peso_tara: 'pesoTara', peso_liquido: 'pesoLiquido',
  decisao_comercial: 'decisaoComercial', reator: 'reator', obs_geral: 'obsGeral',
  min_acido: 'minAcido', lot_id: 'lotId', ph_final: 'phFinal', ph_produto: 'phProduto', cor_text: 'corText', temp_reator: 'tempReator', umidade_impureza: 'umidadeImpureza',
  nr_laudo: 'nrLaudo', data_laudo: 'dataLaudo', status: 'status',
  fase: 'fase', temp: 'temp', ph: 'ph', tentativas: 'tentativas',
  operador: 'operador', acidez: 'acidez', umidade: 'umidade', impureza: 'impureza', cor: 'cor', agt: 'agt',
  resultado: 'resultado', analista: 'analista',
  sabao: 'sabao', claridade: 'claridade', rendimento: 'rendimento',
  peso_final: 'pesoFinal', data_pesagem1: 'dataPesagem1', data_pesagem2: 'dataPesagem2',
  hora_saida: 'horaSaida', peso_saida: 'pesoSaida', carga_concluida: 'cargaConcluida',
  data_fim_descanso: 'dataFimDescanso', data_inicio_descanso: 'dataInicioDescanso',
  agt_estimado: 'agtEstimado', agt_real: 'agtReal', eficiencia: 'eficiencia',
  volume_tanque_limpo: 'volumeTanqueLimpo',
  data_fim_acidificacao: 'dataFimAcidificacao', data_fim_cozimento: 'dataFimCozimento',
  data_inicio_fase: 'dataInicioFase', tempo_acidificacao_min: 'tempoAcidificacaoMin',
  tentativas_ph: 'tentativasPh', volume_transferido: 'volumeTransferido',
  agt_reator: 'agtReator', observacoes_processo: 'observacoesProcesso',
  reator_num: 'reatorNum', agt_entrada: 'agtEntrada', ph_saida: 'phSaida',
  data_entrada: 'dataEntrada', data_saida: 'dataSaida', observacoes: 'observacoes',
  valor_anterior: 'valorAnterior', valor_novo: 'valorNovo',
};

const NUMERIC_FIELDS = new Set([
  'peso_entrada', 'peso_bruto', 'peso_tara', 'peso_liquido', 'rendimento',
  'temp', 'ph', 'min_acido', 'tentativas', 'agt',
  'sabao', 'peso_final', 'ph_produto',
  'peso_saida', 'volume', 'agt_entrada', 'temperatura', 'ph_saida',
  'volume_transferido', 'agt_reator', 'tempo_acidificacao_min', 'tentativas_ph',
  'agt_estimado', 'agt_real', 'eficiencia', 'volume_tanque_limpo',
]);

interface FieldConfig {
  key: string;
  label: string;
  format?: (v: any) => string;
  editable?: boolean;
  options?: { value: string; label: string }[];
  type?: 'text' | 'number' | 'date';
}

interface TableConfig {
  key: string;
  label: string;
  icon: string;
  fields: FieldConfig[];
}

const TABLE_CONFIG: TableConfig[] = [
  {
    key: 'lotes', label: 'Lotes (Caminhões)', icon: '🚛',
    fields: [
      { key: 'lot_id', label: 'Lote' },
      { key: 'status', label: 'Status', editable: true, options: STATUS_OPTIONS },
      { key: 'placa', label: 'Placa', editable: true },
      { key: 'placa_carreta', label: 'Placa Carreta', editable: true },
      { key: 'motorista', label: 'Motorista', editable: true },
      { key: 'fornecedor', label: 'Fornecedor', editable: true },
      { key: 'produto', label: 'Produto', editable: true },
      { key: 'peso_entrada', label: 'Peso Entrada', editable: true, type: 'number' },
      { key: 'peso_bruto', label: 'Peso Bruto', editable: true, type: 'number' },
      { key: 'peso_tara', label: 'Peso Tara', editable: true, type: 'number' },
      { key: 'peso_liquido', label: 'Peso Líquido' },
      { key: 'decisao_comercial', label: 'Decisão', editable: true, options: DECISAO_OPTIONS },
      { key: 'data_entrada', label: 'Data Entrada' },
      { key: 'node_id', label: 'Node ID' },
    ],
  },
  {
    key: 'reatores', label: 'Reatores', icon: '⚙️',
    fields: [
      { key: 'num', label: 'Reator' },
      { key: 'lot_id', label: 'Lote', editable: true },
      { key: 'fase', label: 'Fase', editable: true, options: FASE_OPTIONS },
      { key: 'temp', label: 'Temp (°C)', editable: true, type: 'number' },
      { key: 'ph', label: 'pH', editable: true, type: 'number' },
      { key: 'min_acido', label: 'Min. Ácido', editable: true, type: 'number' },
      { key: 'tentativas', label: 'Tentativas', editable: true, type: 'number' },
      { key: 'operador', label: 'Operador', editable: true },
      { key: 'tempo_acidificacao_min', label: 'Tempo Acid. (min)', editable: true, type: 'number' },
      { key: 'tentativas_ph', label: 'Tentativas pH', editable: true, type: 'number' },
      { key: 'volume_transferido', label: 'Volume (L)', editable: true, type: 'number' },
      { key: 'agt_reator', label: 'AGT Reator', editable: true, type: 'number' },
      { key: 'data_fim_acidificacao', label: 'Fim Acidificação' },
      { key: 'data_fim_cozimento', label: 'Fim Cozimento' },
      { key: 'data_inicio_fase', label: 'Início Fase' },
      { key: 'node_id', label: 'Node ID' },
    ],
  },
  {
    key: 'analises', label: 'Análises de Laboratório', icon: '🧪',
    fields: [
      { key: 'lot_id', label: 'Lote', editable: true },
      { key: 'resultado', label: 'Resultado', editable: true, options: RESULTADO_OPTIONS },
      { key: 'umidade_impureza', label: 'Umid./Impureza', editable: true },
      { key: 'cor_text', label: 'Cor (Gardner)', editable: true },
      { key: 'agt', label: 'AGT (%)', editable: true, type: 'number' },
      { key: 'analista', label: 'Analista', editable: true },
      { key: 'ph_produto', label: 'pH do Produto', editable: true, type: 'number' },
      { key: 'observacao', label: 'Observação', editable: true },
      { key: 'data_coleta', label: 'Data Coleta' },
      { key: 'node_id', label: 'Node ID' },
    ],
  },
  {
    key: 'laudos', label: 'Laudos', icon: '📋',
    fields: [
      { key: 'lot_id', label: 'Lote', editable: true },
      { key: 'nr_laudo', label: 'Nr Laudo', editable: true },
      { key: 'resultado', label: 'Resultado', editable: true, options: LAUDO_RESULTADO_OPTIONS },
      { key: 'umidade_impureza', label: 'Umid./Impureza', editable: true },
      { key: 'cor', label: 'Cor', editable: true },
      { key: 'agt', label: 'AGT', editable: true, type: 'number' },
      { key: 'ph_produto', label: 'pH Produto', editable: true, type: 'number' },
      { key: 'sabao', label: 'Sabão', editable: true, type: 'number' },
      { key: 'claridade', label: 'Claridade', editable: true },
      { key: 'rendimento', label: 'Rendimento (%)', editable: true, type: 'number' },
      { key: 'peso_final', label: 'Peso Final', editable: true, type: 'number' },
      { key: 'data_laudo', label: 'Data Laudo', editable: true, type: 'date' },
      { key: 'analista', label: 'Analista', editable: true },
      { key: 'node_id', label: 'Node ID' },
    ],
  },
  { key: 'auditLog', label: 'Log de Auditoria', icon: '📝', fields: [
    { key: 'lot_id', label: 'Lote' },
    { key: 'field', label: 'Campo' },
    { key: 'old_value', label: 'Valor Anterior' },
    { key: 'new_value', label: 'Valor Novo' },
    { key: 'changed_by', label: 'Alterado por' },
    { key: 'changed_at', label: 'Data/Hora' },
  ]},
  { key: 'tanquePulmao', label: 'Tanque Pulmão', icon: '🫙', fields: [
    { key: 'reator_num', label: 'Reator' },
    { key: 'lot_id', label: 'Lote' },
    { key: 'volume', label: 'Volume (L)', editable: true, type: 'number' },
    { key: 'agt_entrada', label: 'AGT Entrada', editable: true, type: 'number' },
    { key: 'temperatura', label: 'Temp.', editable: true, type: 'number' },
    { key: 'ph_saida', label: 'pH Saída', editable: true, type: 'number' },
    { key: 'data_entrada', label: 'Data Entrada' },
    { key: 'status', label: 'Status', editable: true },
    { key: 'node_id', label: 'Node ID' },
  ]},
  { key: 'processoLog', label: 'Log de Processo', icon: '📊', fields: [
    { key: 'reator_num', label: 'Reator' },
    { key: 'lot_id', label: 'Lote' },
    { key: 'fase', label: 'Fase' },
    { key: 'acao', label: 'Ação' },
    { key: 'valor_anterior', label: 'Valor Anterior' },
    { key: 'valor_novo', label: 'Valor Novo' },
    { key: 'operador', label: 'Operador' },
    { key: 'timestamp', label: 'Timestamp' },
  ]},
];

const DELETABLE_TABLES = ['lotes', 'reatores', 'analises', 'laudos'];

// ─── EditableCell Component ──────────────────────────────────────────────────

function EditableCell({ table, nodeId, field, value, options, type, onSave }: {
  table: string;
  nodeId: string;
  field: string;
  value: any;
  options?: { value: string; label: string }[];
  type?: 'text' | 'number' | 'date';
  onSave: (table: string, nodeId: string, field: string, value: any) => void;
}) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(String(value ?? ''));
  const inputRef = React.useRef<HTMLInputElement | HTMLSelectElement>(null);
  const isEditable = options !== undefined || type !== undefined || true; // all cells with onSave are editable

  React.useEffect(() => {
    if (isEditing) {
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isEditing]);

  function startEdit() {
    setDraft(String(value ?? ''));
    setIsEditing(true);
  }

  function save() {
    setIsEditing(false);
    const newVal = draft.trim();
    if (newVal === String(value ?? '')) return;
    const parsedVal = type === 'number' ? (Number(newVal) || 0) : newVal;
    onSave(table, nodeId, field, parsedVal);
  }

  function cancel() {
    setIsEditing(false);
    setDraft(String(value ?? ''));
  }

  if (isEditing && options) {
    return (
      <select
        ref={inputRef as any}
        value={draft}
        onChange={(e) => { setDraft(e.target.value); }}
        onBlur={() => { save(); }}
        onKeyDown={(e) => { if (e.key === 'Escape') cancel(); if (e.key === 'Enter') save(); }}
        className="w-full min-w-[80px] rounded border border-[#2d5a27] bg-white px-1 py-0.5 text-xs text-[#1a2e1a] outline-none"
      >
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    );
  }

  if (isEditing) {
    return (
      <input
        ref={inputRef as any}
        type={type || 'text'}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') cancel(); }}
        className="w-full min-w-[60px] rounded border border-[#2d5a27] bg-white px-1 py-0.5 text-xs text-[#1a2e1a] outline-none focus:ring-2 focus:ring-[#2d5a27]/30"
        step={type === 'number' ? 'any' : undefined}
      />
    );
  }

  const display = value ?? '—';

  if (field === 'status' && value) {
    const color = STATUS_COLORS[value] || '#9ab09a';
    const label = STATUS_LABELS[value] || value;
    return (
      <button onClick={startEdit} className="group relative inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold transition-all hover:opacity-80"
        style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}>
        {label}
        <Pencil className="ml-1 h-2.5 w-2.5 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
    );
  }

  return (
    <button onClick={startEdit}
      className="group relative w-full text-left rounded px-1 py-0.5 hover:bg-[#f0f7f0] transition-colors cursor-text"
      title="Clique para editar">
      <span className="text-[#3d5c3d] group-hover:text-[#2d5a27]">{display}</span>
      <Pencil className="absolute right-0.5 top-0.5 h-3 w-3 text-[#9ab09a] opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function AdminDatabaseModule({ onRefresh }: Props) {
  const [stats, setStats] = React.useState<DbStats | null>(null);
  const [tables, setTables] = React.useState<any>(null);
  const [expandedTable, setExpandedTable] = React.useState<string | null>('lotes');
  const [loading, setLoading] = React.useState(false);
  const [confirmAction, setConfirmAction] = React.useState<'reset' | 'clear' | 'seed' | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<{ table: string; nodeId: string; label: string } | null>(null);
  const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [dateFilter, setDateFilter] = React.useState('');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [view, setView] = React.useState<'database' | 'users'>('database');

  async function loadStats() {
    try {
      const data = await adminGetStats();
      setStats(data);
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    }
  }

  async function loadTables() {
    setLoading(true);
    try {
      const data = await adminGetTables({
        search: searchQuery || undefined,
        date: dateFilter || undefined,
      });
      setTables(data);
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro ao carregar dados: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    setLoading(true);
    try {
      await adminResetDb();
      setMessage({ type: 'success', text: 'Banco limpo e restaurado com dados de exemplo!' });
      setConfirmAction(null);
      loadStats();
      loadTables();
      onRefresh();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleClear() {
    setLoading(true);
    try {
      await adminClearDb();
      setMessage({ type: 'success', text: 'Dados limpos! Estrutura e logins preservados.' });
      setConfirmAction(null);
      loadStats();
      loadTables();
      onRefresh();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleSeed() {
    setLoading(true);
    try {
      await adminSeedDb();
      setMessage({ type: 'success', text: 'Dados de exemplo adicionados!' });
      setConfirmAction(null);
      loadStats();
      loadTables();
      onRefresh();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteRow(table: string, nodeId: string) {
    setLoading(true);
    try {
      await adminDeleteRow(table as any, nodeId);
      setMessage({ type: 'success', text: 'Registro excluído!' });
      setConfirmDelete(null);
      loadStats();
      loadTables();
      onRefresh();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro: ${e.response?.data?.error || e.message}` });
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    try {
      const blob = await adminExportDb();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `farimax_backup_${new Date().toISOString().split('T')[0]}.db`;
      a.click();
      URL.revokeObjectURL(a.href);
      setMessage({ type: 'success', text: 'Backup baixado com sucesso!' });
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro ao baixar backup: ${e.message}` });
    }
  }

  async function handleCellEdit(table: string, nodeId: string, field: string, value: any) {
    const camelKey = SNAKE_TO_CAMEL[field] || field;
    try {
      switch (table) {
        case 'lotes': await updateLote(nodeId, { [camelKey]: value }); break;
        case 'reatores': await updateReator(nodeId, { [camelKey]: value }); break;
        case 'analises': await updateAnalise(nodeId, { [camelKey]: value }); break;
        case 'laudos': await updateLaudo(nodeId, { [camelKey]: value }); break;
        default: return;
      }
      setMessage({ type: 'success', text: 'Campo atualizado!' });
      loadTables();
      onRefresh();
    } catch (e: any) {
      setMessage({ type: 'error', text: `Erro ao atualizar: ${e.response?.data?.error || e.message}` });
    }
  }

  function copyToClipboard(text: string, id: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  }

  React.useEffect(() => { loadStats(); loadTables(); }, []);

  React.useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Message toast */}
      {message && (
        <div className={`fixed top-4 right-4 z-50 max-w-md rounded-xl border px-4 py-3 shadow-2xl flex items-center gap-3 animate-fade-in ${
          message.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          <span className="text-sm font-medium">{message.text}</span>
          <button onClick={() => setMessage(null)} className="text-current opacity-50 hover:opacity-100">&times;</button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-[#1a2e1a] flex items-center justify-center shadow-lg">
            <Database className="h-6 w-6 text-[#6bb862]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#1a2e1a]">{view === 'users' ? 'Gerenciamento de Usuários' : 'Gerenciamento do Banco de Dados'}</h2>
            <p className="text-xs text-[#6b8a6b]">{view === 'users' ? 'Criar, editar, resetar senhas e controlar permissões' : 'Visualize, edite, filtre e gerencie todos os dados'}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setView(view === 'database' ? 'users' : 'database')}
            className="flex items-center gap-2 rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm font-medium text-[#3d5c3d] hover:bg-[#f0f2f0] transition-all shadow-sm"
          >
            <Users className="h-4 w-4" />
            {view === 'database' ? 'Usuários & Permissões' : 'Voltar ao Banco'}
          </button>
          {view === 'database' && (
            <>
              <button onClick={loadTables} disabled={loading}
                className="flex items-center gap-2 rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm font-medium text-[#3d5c3d] hover:bg-[#f0f2f0] transition-all shadow-sm disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </button>
              <button onClick={handleExport}
                className="flex items-center gap-2 rounded-xl bg-[#2d5a27] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3a7231] transition-all shadow-lg shadow-[#2d5a27]/30"
              >
                <Download className="h-4 w-4" />
                Baixar Backup
              </button>
            </>
          )}
        </div>
      </div>

      {view === 'users' && <AdminUsersPanel onBack={() => setView('database')} />}

      {view === 'database' && (
        <>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { key: 'lotes' as const, label: 'Lotes', icon: '🚛' },
            { key: 'reatores' as const, label: 'Reatores', icon: '⚙️' },
            { key: 'analises' as const, label: 'Análises', icon: '🧪' },
            { key: 'laudos' as const, label: 'Laudos', icon: '📋' },
          ].map(item => (
            <div key={item.key} className="rounded-xl border border-[#d4dbd4] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">{item.icon}</span>
                <span className="text-xs font-medium text-[#6b8a6b]">{item.label}</span>
              </div>
              <p className="text-2xl font-bold text-[#1a2e1a]">{stats[item.key]}</p>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9ab09a]" />
          <input
            type="text"
            placeholder="Buscar por Placa, Lote, Motorista, Fornecedor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') loadTables(); }}
            className="w-full rounded-xl border border-[#d4dbd4] bg-white pl-10 pr-4 py-2.5 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-xl border border-[#d4dbd4] bg-white px-4 py-2.5 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27] focus:ring-2 focus:ring-[#2d5a27]/15 transition-all"
        />
        <button onClick={loadTables} disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-[#2d5a27] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#3a7231] transition-all shadow-sm disabled:opacity-50">
          <Search className="h-4 w-4" />
          Buscar
        </button>
        {(searchQuery || dateFilter) && (
          <button onClick={() => { setSearchQuery(''); setDateFilter(''); setTimeout(() => loadTables(), 50); }}
            className="rounded-xl border border-[#d4dbd4] px-4 py-2.5 text-sm font-medium text-[#6b8a6b] hover:bg-[#f0f2f0] transition-all">
            Limpar Filtros
          </button>
        )}
      </div>

      {/* Danger zone */}
      <div className="rounded-xl border-2 border-red-200 bg-red-50/50 p-5">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <h3 className="text-sm font-bold text-red-800">Zona de Perigo</h3>
        </div>
        <p className="text-xs text-red-600 mb-4 leading-relaxed">
          Estas ações afetam os dados permanentemente. A estrutura do banco e os logins são sempre preservados.
        </p>
        {confirmAction ? (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold text-red-700">
              {confirmAction === 'reset'
                ? '⚠️ Apagar todos os dados e restaurar exemplos?'
                : confirmAction === 'clear'
                ? '⚠️ Apagar TODOS os dados? O banco ficará vazio.'
                : '⚠️ Adicionar dados de exemplo ao banco atual?'}
            </p>
            <div className="flex gap-2">
              <button onClick={confirmAction === 'reset' ? handleReset : confirmAction === 'clear' ? handleClear : handleSeed}
                disabled={loading}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 transition-all disabled:opacity-50">
                <Trash2 className="h-4 w-4" />
                Confirmar
              </button>
              <button onClick={() => setConfirmAction(null)}
                className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 transition-all">
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <button onClick={() => setConfirmAction('clear')}
                className="flex items-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800 transition-all shadow-sm">
                <Trash2 className="h-4 w-4" />
                Limpar Dados (Banco Vazio)
              </button>
              <button onClick={() => setConfirmAction('reset')}
                className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-600 transition-all shadow-sm">
                <RefreshCw className="h-4 w-4" />
                Limpar e Restaurar Exemplos
              </button>
            </div>
            <button onClick={() => setConfirmAction('seed')}
              className="flex items-center gap-2 rounded-xl border border-[#2d5a27] px-4 py-2.5 text-sm font-bold text-[#2d5a27] hover:bg-[#e8f2e8] transition-all shadow-sm w-fit">
              <Sprout className="h-4 w-4" />
              Adicionar Dados de Exemplo
            </button>
            <p className="text-[10px] text-red-400 mt-1">Dica: Faça um backup antes de limpar dados.</p>
          </div>
        )}
      </div>

      {/* Data tables */}
      {tables && (
        <div className="space-y-3">
          {TABLE_CONFIG.map(({ key, label, icon, fields }) => {
            const rows = (tables as any)[key] || [];
            const isExpanded = expandedTable === key;

            return (
              <div key={key} className="rounded-xl border border-[#d4dbd4] bg-white shadow-sm overflow-hidden">
                <button
                  onClick={() => setExpandedTable(isExpanded ? null : key)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#f8faf8] transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{icon}</span>
                    <span className="text-sm font-bold text-[#1a2e1a]">{label}</span>
                    <span className="text-xs font-medium text-[#6b8a6b] bg-[#f0f2f0] px-2 py-0.5 rounded-full">
                      {rows.length} registros
                    </span>
                  </div>
                  {isExpanded ? <ChevronDown className="h-4 w-4 text-[#6b8a6b]" /> : <ChevronRight className="h-4 w-4 text-[#6b8a6b]" />}
                </button>

                {isExpanded && (
                  <div className="border-t border-[#d4dbd4] overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-[#f0f2f0]">
                          {fields.map(f => (
                            <th key={f.key} className="px-3 py-2 text-left font-semibold text-[#3d5c3d] whitespace-nowrap">
                              {f.label}
                              {f.editable !== false && f.key !== 'node_id' && f.key !== 'lot_id' && f.key !== 'num' && f.key !== 'id' && key !== 'credentials' && key !== 'auditLog' && (
                                <Pencil className="inline ml-1 h-2.5 w-2.5 text-[#9ab09a]" />
                              )}
                            </th>
                          ))}
                          {DELETABLE_TABLES.includes(key) && (
                            <th className="px-3 py-2 text-left font-semibold text-red-600">Ações</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.length === 0 ? (
                          <tr>
                            <td colSpan={fields.length + (DELETABLE_TABLES.includes(key) ? 1 : 0)}
                              className="px-3 py-6 text-center text-[#9ab09a]">
                              Nenhum registro encontrado
                            </td>
                          </tr>
                        ) : (
                          rows.map((row: any, i: number) => (
                            <tr key={row.id || i} className="border-t border-[#e8ece8] hover:bg-[#f8faf8]">
                              {fields.map(f => {
                                const val = row[f.key];
                                const isEditable = f.editable !== false
                                  && f.key !== 'node_id'
                                  && f.key !== 'id'
                                  && f.key !== 'created_at'
                                  && f.key !== 'updated_at'
                                  && key !== 'credentials'
                                  && key !== 'auditLog'
                                  && f.key !== 'lot_id'
                                  && f.key !== 'num'
                                  && f.key !== 'peso_liquido';

                                if (f.key === 'node_id') {
                                  return (
                                    <td key={f.key} className="px-3 py-2">
                                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#9ab09a]">
                                        {val}
                                        <button onClick={() => copyToClipboard(val, `${key}-${i}`)} className="hover:text-[#6b8a6b]">
                                          {copiedId === `${key}-${i}` ? <Check className="h-3 w-3 text-[#6bb862]" /> : <Copy className="h-3 w-3" />}
                                        </button>
                                      </span>
                                    </td>
                                  );
                                }

                                if (!isEditable) {
                                  const display = f.format ? f.format(val) : (val ?? '—');
                                  return (
                                    <td key={f.key} className="px-3 py-2 whitespace-nowrap">
                                      <span className="text-[#9ab09a]">{display}</span>
                                    </td>
                                  );
                                }

                                return (
                                  <td key={f.key} className="px-3 py-2 whitespace-nowrap">
                                    <EditableCell
                                      table={key}
                                      nodeId={row.node_id}
                                      field={f.key}
                                      value={val}
                                      options={f.options}
                                      type={f.type}
                                      onSave={handleCellEdit}
                                    />
                                  </td>
                                );
                              })}
                              {DELETABLE_TABLES.includes(key) && (
                                <td className="px-3 py-2">
                                  <button
                                    onClick={() => setConfirmDelete({ table: key, nodeId: row.node_id, label: row.lot_id || row.num || row.node_id })}
                                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50 border border-red-200 transition-all"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Excluir
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete confirmation dialog */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#d4dbd4] shadow-2xl p-6 animate-fade-in">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-red-100 flex items-center justify-center">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#1a2e1a]">Confirmar Exclusão</h3>
                <p className="text-xs text-[#6b8a6b]">Esta ação não pode ser desfeita</p>
              </div>
            </div>
            <p className="text-sm text-[#3d5c3d] mb-4">
              Excluir o registro <strong>{confirmDelete.label}</strong> permanentemente?
            </p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-[#d4dbd4] px-4 py-2 text-sm font-medium text-[#3d5c3d] hover:bg-[#f0f2f0] transition-all">
                Cancelar
              </button>
              <button onClick={() => handleDeleteRow(confirmDelete.table, confirmDelete.nodeId)} disabled={loading}
                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white hover:bg-red-600 transition-all disabled:opacity-50">
                Sim, excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info card */}
      <div className="rounded-xl border border-[#d4dbd4] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-[#1a2e1a] mb-3 flex items-center gap-2">
          <Database className="h-4 w-4 text-[#6bb862]" />
          Sobre o Banco de Dados
        </h3>
        <div className="grid sm:grid-cols-2 gap-4 text-xs text-[#3d5c3d]">
          <div>
            <p className="font-semibold text-[#1a2e1a] mb-1">Tecnologia</p>
            <p>SQLite (via sql.js / WebAssembly)</p>
            <p className="text-[#9ab09a] mt-0.5">Arquivo único, sem servidor separado</p>
          </div>
          <div>
            <p className="font-semibold text-[#1a2e1a] mb-1">Edição</p>
            <p>Clique em qualquer célula com o ícone <Pencil className="inline h-2.5 w-2.5" /> para editar</p>
            <p className="text-[#9ab09a] mt-0.5">Enter salva, Escape cancela</p>
          </div>
          <div>
            <p className="font-semibold text-[#1a2e1a] mb-1">Proteção</p>
            <p>A estrutura do banco e os logins <strong>nunca</strong> são removidos</p>
            <p className="text-[#9ab09a] mt-0.5">"Limpar Dados" apaga apenas registros, preserva tabelas</p>
          </div>
          <div>
            <p className="font-semibold text-[#1a2e1a] mb-1">Backup</p>
            <p>Clique em <strong>"Baixar Backup"</strong> para baixar o arquivo .db</p>
            <p className="text-[#9ab09a] mt-0.5">Abra com DB Browser for SQLite (sqlitebrowser.org)</p>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
