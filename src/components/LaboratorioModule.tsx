import * as React from 'react';
import { useState } from 'react';
import { FlaskConical, Play, Clock, Camera, X, FileText, Save, MessageSquare, Send } from 'lucide-react';
import type { Lote, Analiselab, Laudo } from '../types';
import { updateAnalise, updateLote, createLaudo } from '../lib/api';
import { compressImage, isFileSizeOk, formatFileSize, MAX_FOTO_SIZE } from '../lib/imageUtils';
import { toast } from 'sonner';

interface Props { lotes: Lote[]; analises: Analiselab[]; laudos: Laudo[]; onRefresh: () => void; onViewLaudo: (lote: Lote, analise: Analiselab, laudo: Laudo) => void; }

type ResultadoColor = { bg: string; border: string; text: string; badge: string };

function getResultadoStyle(resultado: string): ResultadoColor {
  switch (resultado) {
    case 'aprovado': return { bg: '#052e1622', border: '#10b98133', text: '#10b981', badge: '#dcfce7' };
    case 'reprovado': return { bg: '#450a0a22', border: '#ef444433', text: '#ef4444', badge: '#fee2e2' };
    case 'em_coleta': return { bg: '#fff7ed', border: '#f59e0b33', text: '#d97706', badge: '#fef3c7' };
    default: return { bg: '#1e1b4b11', border: '#6366f133', text: '#6366f1', badge: '#eef2ff' };
  }
}

function formatResultLabel(resultado: string): string {
  switch (resultado) {
    case 'aprovado': return 'Aprovado';
    case 'reprovado': return 'Reprovado';
    case 'em_coleta': return 'Em Coleta';
    case 'condicional': return 'Condicional';
    default: return 'Aguardando';
  }
}

function sortPriority(a: Analiselab): number {
  switch (a.resultado) {
    case 'em_coleta': return 0;
    case 'aguardando': return 1;
    case 'aprovado': return 2;
    case 'condicional': return 3;
    case 'reprovado': return 4;
    default: return 5;
  }
}

export function LaboratorioModule({ lotes, analises, laudos, onRefresh, onViewLaudo }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [analista, setAnalista] = useState('');
  const [observacao, setObservacao] = useState('');
  const [saving, setSaving] = useState(false);
  const [fotoDataUrl, setFotoDataUrl] = useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const labLotes = lotes.filter(l => l.status === 'laboratorio');

  const labQueue = labLotes
    .map(lote => {
      const analise = analises.find(a => a.lotId === lote.lotId);
      return { lote, analise };
    })
    .concat(
      analises
        .filter(a => !labLotes.find(l => l.lotId === a.lotId))
        .map(a => {
          const lote = lotes.find(l => l.lotId === a.lotId);
          return lote ? { lote, analise: a } : null;
        })
        .filter((x): x is { lote: Lote; analise: Analiselab } => x !== null)
    )
    .filter((item, idx, arr) => arr.findIndex(x => x.lote.lotId === item.lote.lotId) === idx)
    .sort((a, b) => {
      const pa = a.analise ? sortPriority(a.analise) : 1;
      const pb = b.analise ? sortPriority(b.analise) : 1;
      return pa - pb;
    });

  const aguardando = labQueue.filter(x => !x.analise || x.analise.resultado === 'aguardando').length;
  const emColeta = labQueue.filter(x => x.analise?.resultado === 'em_coleta').length;
  const aprovados = labQueue.filter(x => x.analise?.resultado === 'aprovado').length;
  const reprovados = labQueue.filter(x => x.analise?.resultado === 'reprovado').length;

  const startEdit = (a: Analiselab) => {
    setExpandedId(a.nodeId);
    setAnalista(a.analista ?? '');
    setObservacao(a.observacao ?? '');
    setForm({
      agt: a.agt ? String(a.agt) : '',
      umidadeImpureza: a.umidadeImpureza ?? '',
      cor: a.cor ?? '',
      phProduto: a.phProduto ? String(a.phProduto) : '',
    });
    setFotoDataUrl(a.foto ?? null);
  };

  const startNewEdit = (a: Analiselab) => {
    setExpandedId(a.nodeId);
    setAnalista('');
    setObservacao('');
    setForm({ agt: '', umidadeImpureza: '', cor: '', phProduto: '' });
    setFotoDataUrl(null);
  };

  const handleSendToComercial = async (a: Analiselab) => {
    setSaving(true);
    try {
      await updateAnalise(a.nodeId, {
        resultado: 'aguardando',
        agt: Number(form.agt) || a.agt,
        umidadeImpureza: form.umidadeImpureza ?? a.umidadeImpureza,
        cor: form.cor ?? a.cor,
        phProduto: form.phProduto ? Number(form.phProduto) : a.phProduto,
        analista: analista || a.analista || undefined,
        observacao: observacao || a.observacao || undefined,
        foto: fotoDataUrl ?? a.foto ?? undefined,
        _changedBy: 'laboratorio',
      });
      const lote = lotes.find(l => l.lotId === a.lotId);
      if (lote) {
        await updateLote(lote.nodeId, { status: 'comercial', _changedBy: 'laboratorio' });
      }
      toast.success('Enviado para Comercial', { description: `Análise ${a.lotId} enviada para decisão comercial` });
      setExpandedId(null);
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao enviar', { description: err?.message || 'Erro desconhecido' });
    } finally { setSaving(false); }
  };

  const handleGenerateLaudo = async (a: Analiselab) => {
    setSaving(true);
    try {
      const laudoData = await createLaudo({
        lotId: a.lotId,
        umidadeImpureza: form.umidadeImpureza || a.umidadeImpureza || '',
        cor: form.cor || a.cor || '',
        agt: Number(form.agt) || a.agt || 0,
        phProduto: form.phProduto ? Number(form.phProduto) : a.phProduto,
        sabao: 0,
        claridade: 'cristalino',
        rendimento: 0,
        pesoFinal: 0,
        resultado: 'pendente',
        analista: analista || a.analista || undefined,
        observacao: observacao || a.observacao || undefined,
        foto: fotoDataUrl ?? a.foto ?? undefined,
      });
      toast.success('Laudo gerado', { description: `Laudo criado para ${a.lotId}` });
      onRefresh();
      const lote = lotes.find(l => l.lotId === a.lotId);
      if (lote) {
        onViewLaudo(lote, a, laudoData);
      } else {
        toast.error('Lote não encontrado', { description: 'Não foi possível localizar o lote para exibir o laudo.' });
      }
    } catch (err: any) {
      toast.error('Falha ao gerar laudo', { description: err?.message || 'Erro desconhecido' });
    } finally { setSaving(false); }
  };

  const handleSaveData = async (a: Analiselab) => {
    setSaving(true);
    try {
      await updateAnalise(a.nodeId, {
        umidadeImpureza: form.umidadeImpureza ?? a.umidadeImpureza,
        cor: form.cor ?? a.cor,
        agt: Number(form.agt) || a.agt,
        phProduto: form.phProduto ? Number(form.phProduto) : a.phProduto,
        analista: analista || a.analista || undefined,
        observacao: observacao || a.observacao || undefined,
        resultado: 'aguardando',
        foto: fotoDataUrl ?? a.foto ?? undefined,
        _changedBy: 'laboratorio',
      });
      toast.success('Dados salvos');
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao salvar', { description: err?.message || 'Erro desconhecido' });
    } finally { setSaving(false); }
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (!isFileSizeOk(file)) {
      toast.error('Arquivo muito grande', { description: `Tamanho máximo: ${formatFileSize(MAX_FOTO_SIZE)}. Seu arquivo: ${formatFileSize(file.size)}` });
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      setFotoDataUrl(dataUrl);
    } catch (err: any) {
      toast.error('Erro ao processar imagem', { description: err?.message || 'Falha na compressão' });
    }
  };

  return (
    <div className="space-y-5">
      {/* Stats Bar */}
      <div className="grid grid-cols-4 gap-3">
        <div className="rounded-xl border-2 border-[#6366f1]/30 bg-[#1e1b4b]/10 p-3 text-center">
          <p className="text-2xl font-bold text-[#6366f1]">{aguardando}</p>
          <p className="text-[10px] uppercase tracking-wider text-[#6366f1]/70 font-semibold mt-0.5">Aguardando</p>
        </div>
        <div className="rounded-xl border-2 border-[#d97706]/30 bg-[#fff7ed] p-3 text-center">
          <p className="text-2xl font-bold text-[#d97706]">{emColeta}</p>
          <p className="text-[10px] uppercase tracking-wider text-[#d97706]/70 font-semibold mt-0.5">Em Coleta</p>
        </div>
        <div className="rounded-xl border-2 border-[#2d5a27]/30 bg-[#f0faf0] p-3 text-center">
          <p className="text-2xl font-bold text-[#2d5a27]">{aprovados}</p>
          <p className="text-[10px] uppercase tracking-wider text-[#2d5a27]/70 font-semibold mt-0.5">Aprovados</p>
        </div>
        <div className="rounded-xl border-2 border-[#ef4444]/30 bg-[#fef2f2] p-3 text-center">
          <p className="text-2xl font-bold text-[#ef4444]">{reprovados}</p>
          <p className="text-[10px] uppercase tracking-wider text-[#ef4444]/70 font-semibold mt-0.5">Reprovados</p>
        </div>
      </div>

      {/* Queue */}
      <div className="space-y-4">
        {labQueue.map(({ lote, analise }) => {
          const resultado = analise?.resultado || 'aguardando';
          const style = getResultadoStyle(resultado);
          const isExpanded = expandedId === analise?.nodeId;

          return (
            <div key={lote.nodeId} className="rounded-2xl border-2 overflow-hidden shadow-sm transition-all" style={{ borderColor: style.border }}>
              {/* Card Header */}
              <div className="flex items-center gap-3 px-4 py-3" style={{ background: style.bg }}>
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: style.text + '18' }}>
                  <FlaskConical className="h-5 w-5" style={{ color: style.text }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold" style={{ color: style.text }}>{lote.lotId}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ color: style.text, background: style.badge, border: `1px solid ${style.text}44` }}>
                      {formatResultLabel(resultado)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b8a6b] truncate mt-0.5">{lote.produto} · {lote.fornecedor} · {lote.placa}</p>
                  {analise?.dataColeta && (
                    <p className="text-[10px] text-[#9ab09a] mt-0.5">
                      <Clock className="h-3 w-3 inline mr-1" />
                      Coleta: {new Date(analise.dataColeta).toLocaleString('pt-BR')}
                    </p>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-[#6b8a6b]">{lote.pesoEntrada?.toLocaleString('pt-BR') || '—'} kg</p>
                  <p className="text-[10px] text-[#9ab09a]">entrada</p>
                </div>
              </div>

              {/* Card Body */}
              <div className="bg-white">
                {!analise && (
                  <div className="p-4 text-center">
                    <p className="text-sm text-[#6b8a6b] mb-3">Análise não criada para este lote</p>
                    <p className="text-xs text-[#9ab09a]">A análise será criada automaticamente quando o lote chegar ao laboratório.</p>
                  </div>
                )}

                {analise && resultado === 'aguardando' && !isExpanded && (
                  <div className="p-4 flex items-center justify-between">
                    <p className="text-sm text-[#6b8a6b] flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-[#6366f1]" />
                      Aguardando início da coleta
                    </p>
                    <button onClick={() => startNewEdit(analise)} className="flex items-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] px-4 py-2 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20">
                      <Play className="h-4 w-4" />
                      Registrar Dados
                    </button>
                  </div>
                )}

                {analise && resultado === 'em_coleta' && !isExpanded && (
                  <div className="p-4 flex items-center justify-between">
                    <p className="text-sm text-[#d97706] flex items-center gap-1.5">
                      <FlaskConical className="h-4 w-4" />
                      Em coleta — clique para registrar dados
                    </p>
                    <button onClick={() => startNewEdit(analise)} className="flex items-center gap-2 rounded-xl border border-[#d97706] bg-[#fff7ed] hover:bg-[#fef3c7] px-4 py-2 text-sm font-bold text-[#d97706] transition-all">
                      <FlaskConical className="h-4 w-4" />
                      Registrar Dados
                    </button>
                  </div>
                )}

                {/* Edit form */}
                {analise && isExpanded && (
                  <div className="p-4 space-y-4">
                    {/* Line 1: Analista — full width */}
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] block mb-1">Analista</label>
                      <input value={analista} onChange={e => setAnalista(e.target.value)}
                        className="w-full rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27]/40 focus:ring-1 focus:ring-[#2d5a27]/20 transition-all" />
                    </div>

                    {/* Line 2: AGT % + Umidade e Impureza % */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] block mb-1">AGT %</label>
                        <input type="number" step="0.01" value={form.agt ?? ''} onChange={e => setForm(f => ({ ...f, agt: e.target.value }))}
                          className="w-full rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 text-sm font-mono text-[#1a2e1a] outline-none focus:border-[#2d5a27]/40 focus:ring-1 focus:ring-[#2d5a27]/20 transition-all" />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] block mb-1">Umidade e Impureza %</label>
                        <input type="text" value={form.umidadeImpureza ?? ''} onChange={e => setForm(f => ({ ...f, umidadeImpureza: e.target.value }))}
                          className="w-full rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27]/40 focus:ring-1 focus:ring-[#2d5a27]/20 transition-all" />
                      </div>
                    </div>

                    {/* Line 3: Cor (Gardner) + pH do Produto */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] block mb-1">Cor (Gardner)</label>
                        <input type="text" value={form.cor ?? ''} onChange={e => setForm(f => ({ ...f, cor: e.target.value }))}
                          className="w-full rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27]/40 focus:ring-1 focus:ring-[#2d5a27]/20 transition-all" />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] block mb-1">pH do Produto</label>
                        <input type="number" step="0.01" value={form.phProduto ?? ''} onChange={e => setForm(f => ({ ...f, phProduto: e.target.value }))}
                          className="w-full rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 text-sm font-mono text-[#1a2e1a] outline-none focus:border-[#2d5a27]/40 focus:ring-1 focus:ring-[#2d5a27]/20 transition-all" />
                      </div>
                    </div>

                    {/* Line 4: Foto — full width */}
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] block mb-2">Foto do Produto</label>
                      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
                      {fotoDataUrl ? (
                        <div className="relative rounded-lg overflow-hidden border border-[#d4dbd4]">
                          <img src={fotoDataUrl} alt="Produto" className="w-full h-32 object-cover" />
                          <button onClick={() => { setFotoDataUrl(null); if (fileRef.current) fileRef.current.value = ''; }}
                            className="absolute top-2 right-2 h-6 w-6 rounded-full bg-black/70 flex items-center justify-center text-white hover:bg-[#ef4444]/80 transition-all">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button onClick={() => fileRef.current?.click()}
                          className="w-full rounded-lg border border-dashed border-[#d4dbd4] hover:border-[#2d5a27]/40 bg-[#f8faf8] hover:bg-[#f0faf0] py-4 flex flex-col items-center gap-2 text-[#9ab09a] hover:text-[#2d5a27] transition-all">
                          <Camera className="h-6 w-6" />
                          <span className="text-xs">Clique para anexar foto</span>
                        </button>
                      )}
                    </div>

                    {/* Line 5: Observação — full width */}
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] block mb-1 flex items-center gap-1.5">
                        <MessageSquare className="h-3 w-3" />
                        Observação
                      </label>
                      <textarea value={observacao} onChange={e => setObservacao(e.target.value)} rows={2}
                        className="w-full rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27]/40 focus:ring-1 focus:ring-[#2d5a27]/20 transition-all resize-none" />
                    </div>

                    {/* Line 6: Buttons */}
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button onClick={() => handleGenerateLaudo(analise)} disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-[#0e7490] hover:bg-[#0c5f73] disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#0e7490]/20">
                        <FileText className="h-4 w-4" />
                        {saving ? 'Gerando...' : 'Gerar Laudo'}
                      </button>
                      <button onClick={() => handleSendToComercial(analise)} disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20">
                        <Send className="h-4 w-4" />
                        {saving ? 'Enviando...' : 'Enviar para Comercial'}
                      </button>
                      <button onClick={() => handleSaveData(analise)} disabled={saving}
                        className="flex items-center gap-2 rounded-xl border border-[#d4dbd4] bg-white hover:bg-[#f4f6f4] px-4 py-2.5 text-xs font-semibold text-[#6b8a6b] transition-all">
                        <Save className="h-3.5 w-3.5" />
                        Salvar
                      </button>
                      <button onClick={() => setExpandedId(null)}
                        className="rounded-xl border border-[#d4dbd4] bg-white hover:bg-[#f4f6f4] px-3 py-2.5 text-[#9ab09a] transition-all">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Read-only view for approved/reproved */}
                {analise && (resultado === 'aprovado' || resultado === 'reprovado' || resultado === 'condicional') && !isExpanded && (
                  <div className="p-4">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#6b8a6b]">AGT</span>
                        <span className="font-mono text-xs font-semibold text-[#1a2e1a]">{analise.agt}%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#6b8a6b]">Umidade/Impureza</span>
                        <span className="font-mono text-xs font-semibold text-[#1a2e1a]">{analise.umidadeImpureza || '—'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#6b8a6b]">Cor</span>
                        <span className="font-mono text-xs font-semibold text-[#1a2e1a]">{analise.cor || '—'}</span>
                      </div>
                      {analise.phProduto && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-[#6b8a6b]">pH Produto</span>
                          <span className="font-mono text-xs font-semibold text-[#1a2e1a]">{analise.phProduto}</span>
                        </div>
                      )}
                    </div>

                    {analise.observacao && (
                      <div className="rounded-lg bg-[#f8faf8] border border-[#d4dbd4] px-3 py-2 mb-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6b8a6b] mb-0.5 flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" /> Observação
                        </p>
                        <p className="text-xs text-[#1a2e1a]">{analise.observacao}</p>
                      </div>
                    )}

                    {resultado === 'reprovado' && analise.motivoReprovacao && (
                      <div className="rounded-lg bg-[#fef2f2] border border-[#ef4444]/30 px-3 py-2 mb-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#ef4444] mb-0.5">Motivo da Reprovação</p>
                        <p className="text-xs text-[#991b1b]">{analise.motivoReprovacao}</p>
                      </div>
                    )}

                    {analise.analista && (
                      <p className="text-[10px] text-[#9ab09a] mb-3">Analista: {analise.analista}</p>
                    )}

                    <button onClick={() => startEdit(analise)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#d4dbd4] bg-[#f8faf8] hover:bg-[#f0faf0] py-2 text-xs font-semibold text-[#6b8a6b] hover:text-[#2d5a27] transition-all">
                      <FlaskConical className="h-3.5 w-3.5" />
                      Editar Análise
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {labQueue.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-12">
            <FlaskConical className="h-12 w-12 text-[#d4dbd4]" />
            <p className="text-sm text-[#6b8a6b]">Nenhum lote no laboratório</p>
            <p className="text-xs text-[#9ab09a]">Lotes enviados da Balança aparecerão aqui</p>
          </div>
        )}
      </div>
    </div>
  );
}
