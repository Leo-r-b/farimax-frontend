import * as React from 'react';
import { ShoppingBag, CheckCircle, XCircle, AlertCircle, MessageSquare } from 'lucide-react';
import type { Lote, Analiselab } from '../types';
import { updateLote } from '../lib/api';
import { toast } from 'sonner';

interface Props { lotes: Lote[]; analises: Analiselab[]; onRefresh: () => void; }

function LabField({ label, value, unit }: { label: string; value: string | number; unit: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-[#6b8a6b]">{label}</span>
      <span className="font-mono font-semibold text-[#1a2e1a]">{value}{unit ? ` ${unit}` : ''}</span>
    </div>
  );
}

export function ComercialModule({ lotes, analises, onRefresh }: Props) {
  const [deciding, setDeciding] = React.useState<string | null>(null);
  const pendentes = lotes.filter(l => l.status === 'comercial' && l.decisaoComercial === 'pendente');
  const getAnalise = (lotId: string) => analises.find(a => a.lotId === lotId);

  const decide = async (lote: Lote, decision: 'aprovado' | 'recusado') => {
    setDeciding(lote.nodeId);
    try {
      const newStatus = decision === 'aprovado' ? 'producao' : 'reprovado';
      await updateLote(lote.nodeId, { status: newStatus, decisaoComercial: decision, _changedBy: 'comercial' });
      toast.success(decision === 'aprovado' ? 'Carga aprovada!' : 'Carga recusada');
      onRefresh();
    } catch (err: any) {
      toast.error('Falha ao decidir', { description: err?.message || 'Erro desconhecido' });
    } finally { setDeciding(null); }
  };

  return (
    <div className="space-y-5">
      {pendentes.length === 0 ? (
        <div className="rounded-2xl border border-[#d4dbd4] bg-white p-8 text-center shadow-sm">
          <CheckCircle className="h-10 w-10 text-[#2d5a27] mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#1a2e1a]">Nenhum lote aguardando decisão comercial</p>
          <p className="text-xs text-[#6b8a6b] mt-1">Lotes aprovados no laboratório aparecerão aqui</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#2d5a27]" />
            <h3 className="text-sm font-bold text-[#1a2e1a]">Decisão Comercial</h3>
            <span className="rounded-full bg-[#f0faf0] border border-[#4a8a42]/30 px-2 py-0.5 text-[10px] font-bold text-[#2d5a27]">{pendentes.length} pendente(s)</span>
          </div>

          {pendentes.map(lote => {
            const analise = getAnalise(lote.lotId);
            const hasData = !!analise && !!(analise.umidadeImpureza || analise.cor || analise.phProduto || analise.agt > 0 || analise.observacao);
            const isDeciding = deciding === lote.nodeId;

            return (
              <div key={lote.lotId} className="rounded-2xl border border-[#d4dbd4] bg-white shadow-sm overflow-hidden animate-fade-in">
                {/* Header */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-[#e8ece8] bg-[#f8faf8]">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2d5a27]/10">
                    <ShoppingBag className="h-4 w-4 text-[#2d5a27]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#1a2e1a]">{lote.lotId}</span>
                    </div>
                    <p className="text-xs text-[#6b8a6b] truncate">{lote.produto} · {lote.fornecedor} · {lote.placa}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-[#1a2e1a]">{lote.pesoEntrada?.toLocaleString('pt-BR') || '—'} kg</p>
                    <p className="text-[10px] text-[#9ab09a]">entrada</p>
                  </div>
                </div>

                {/* 1st weighing */}
                {lote.pesoBruto && (
                  <div className="px-4 pt-3">
                    <div className="rounded-lg border border-[#e8ece8] bg-[#f8faf8] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9ab09a] mb-2">1ª Pesagem (Balança)</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#6b8a6b]">Peso Bruto</span>
                        <span className="font-mono font-semibold text-[#1a2e1a]">{lote.pesoBruto.toLocaleString('pt-BR')} kg</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Lab data — reference only, no judgment */}
                {hasData ? (
                  <div className="px-4 pt-3">
                    <div className="rounded-lg border border-[#e8ece8] bg-[#f8faf8] p-3 space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#9ab09a] mb-2">Dados Laboratoriais (referência)</p>
                      <LabField label="AGT" value={analise!.agt} unit="%" />
                      <LabField label="Umidade/Impureza" value={analise!.umidadeImpureza || '—'} unit="" />
                      <LabField label="Cor (Gardner)" value={analise!.cor} unit="" />
                      {analise!.phProduto && <LabField label="pH do Produto" value={analise!.phProduto} unit="" />}
                    </div>
                    {analise!.observacao && (
                      <div className="rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 mt-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6b8a6b] mb-0.5 flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" /> Observação do Lab
                        </p>
                        <p className="text-xs text-[#1a2e1a]">{analise!.observacao}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="px-4 pt-3">
                    <div className="flex items-center gap-2 rounded-lg bg-[#fff7ed] border border-[#f59e0b]/20 px-3 py-2 text-xs text-[#d97706]">
                      <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                      Dados laboratoriais pendentes — aguardando análise
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex gap-3 px-4 py-3">
                  <button disabled={isDeciding} onClick={() => decide(lote, 'aprovado')}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20">
                    <CheckCircle className="h-4 w-4" />
                    {isDeciding ? 'Decidindo...' : 'Aprovar Carga'}
                  </button>
                  <button disabled={isDeciding} onClick={() => decide(lote, 'recusado')}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-40 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#ef4444]/20">
                    <XCircle className="h-4 w-4" />
                    Recusar Carga
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
