import * as React from 'react';
import { useState } from 'react';
import { Package, FileText } from 'lucide-react';
import type { Laudo, Lote } from '../types';
import { createLaudo } from '../lib/api';

interface Props { laudos: Laudo[]; lotes: Lote[]; onRefresh: () => void; }

const BLANK = {
  lotId: '', umidadeImpureza: '', cor: '', sabao: '', claridade: 'cristalino' as Laudo['claridade'],
  pesoFinal: '', analista: '',
};

export function ExpedicaoModule({ laudos, lotes, onRefresh }: Props) {
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [generated, setGenerated] = useState<string | null>(null);

  const loteAtual = lotes.find((l) => l.lotId === form.lotId);
  const pesoEntrada = loteAtual?.pesoEntrada ?? 0;
  const pesoFinalNum = Number(form.pesoFinal) || 0;
  const rendimento = pesoEntrada > 0 ? (pesoFinalNum / pesoEntrada) * 100 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const now = new Date();
      const nrLaudo = `LAU-${now.getFullYear()}-${String(laudos.length + 1).padStart(3, '0')}`;
      const resultado: Laudo['resultado'] = rendimento >= 85 ? 'aprovado' : 'retrab';
      await createLaudo({
        lotId: form.lotId,
        umidadeImpureza: form.umidadeImpureza,
        cor: form.cor,
        agt: 0,
        sabao: Number(form.sabao) || 0,
        claridade: form.claridade,
        rendimento: Number(rendimento.toFixed(2)),
        pesoFinal: pesoFinalNum,
        resultado,
        analista: form.analista,
        nrLaudo,
      });
      setGenerated(nrLaudo);
      setForm(BLANK);
      onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const fieldCls = 'w-full rounded-lg border border-[#d4dbd4] bg-[#f8faf8] px-3 py-2 text-sm text-[#1a2e1a] outline-none focus:border-[#2d5a27]/40 focus:ring-1 focus:ring-[#2d5a27]/20 transition-all';
  const labelCls = 'block text-[11px] font-semibold uppercase tracking-wider text-[#6b8a6b] mb-1';

  const lotesDisponiveis = lotes.filter((l) => ['centrifuga', 'expedicao'].includes(l.status));

  return (
    <div className="space-y-6">
      {generated && (
        <div className="flex items-center gap-3 rounded-xl border border-[#2d5a27]/30 bg-[#f0faf0] px-4 py-3">
          <FileText className="h-5 w-5 text-[#2d5a27] flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[#2d5a27]">Laudo gerado com sucesso!</p>
            <p className="text-xs text-[#6b8a6b] font-mono mt-0.5">{generated}</p>
          </div>
          <button onClick={() => setGenerated(null)} className="ml-auto text-[#9ab09a] hover:text-[#2d5a27] text-xs">×</button>
        </div>
      )}

      {/* Form */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-[#1a2e1a] mb-5 flex items-center gap-2">
          <Package className="h-4 w-4 text-[#2d5a27]" />
          Análise Final de Expedição
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Lote *</label>
            <select required className={fieldCls} value={form.lotId} onChange={(e) => setForm({ ...form, lotId: e.target.value })}>
              <option value="">Selecionar lote...</option>
              {lotesDisponiveis.map((l) => (
                <option key={l.lotId} value={l.lotId}>{l.lotId} — {l.produto}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Analista</label>
            <input className={fieldCls} value={form.analista} onChange={(e) => setForm({ ...form, analista: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Umidade e Impureza %</label>
            <input type="text" className={fieldCls} value={form.umidadeImpureza} onChange={(e) => setForm({ ...form, umidadeImpureza: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Cor (Gardner)</label>
            <input type="text" className={fieldCls} value={form.cor} onChange={(e) => setForm({ ...form, cor: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Teor de Sabão (ppm)</label>
            <input type="number" step="1" className={fieldCls} value={form.sabao} onChange={(e) => setForm({ ...form, sabao: e.target.value })} />
          </div>
          <div>
            <label className={labelCls}>Claridade</label>
            <select className={fieldCls} value={form.claridade} onChange={(e) => setForm({ ...form, claridade: e.target.value as Laudo['claridade'] })}>
              <option value="cristalino">Cristalino</option>
              <option value="leveTurbidez">Leve Turbidez</option>
              <option value="turvo">Turvo</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Peso Final (kg)</label>
            <input type="number" className={fieldCls} value={form.pesoFinal} onChange={(e) => setForm({ ...form, pesoFinal: e.target.value })} />
            {form.lotId && form.pesoFinal && (
              <p className={`text-[11px] mt-1 ${rendimento >= 85 ? 'text-[#2d5a27]' : 'text-[#d97706]'}`}>
                Rendimento: {rendimento.toFixed(1)}% {rendimento < 85 ? '(abaixo do mínimo 85%)' : '✓'}
              </p>
            )}
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={saving || !form.lotId}
              className="w-full rounded-xl bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-50 px-4 py-2.5 text-sm font-bold text-white transition-all shadow-md shadow-[#2d5a27]/20 flex items-center justify-center gap-2">
              <FileText className="h-4 w-4" />
              {saving ? 'Gerando Laudo...' : 'Gerar Laudo'}
            </button>
          </div>
        </form>
      </div>

      {/* Laudos emitidos */}
      <div className="rounded-2xl border border-[#d4dbd4] bg-white p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-[#1a2e1a] mb-4 flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#2d5a27]" />
          Laudos Emitidos
        </h3>
        <div className="space-y-2">
          {laudos.filter((l) => l.nrLaudo).map((laudo) => {
            return (
              <div key={laudo.nodeId} className="flex items-center gap-4 rounded-xl border border-[#e8ece8] bg-[#f8faf8] px-4 py-3">
                <FileText className="h-4 w-4 flex-shrink-0 text-[#2d5a27]" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#1a2e1a]">{laudo.nrLaudo}</span>
                    <span className="text-xs text-[#6b8a6b]">{laudo.lotId}</span>
                  </div>
                  <div className="flex gap-3 mt-0.5 text-[10px] text-[#9ab09a]">
                    <span>AGT: {laudo.agt}%</span>
                    <span>Umid./Imp.: {laudo.umidadeImpureza || '—'}</span>
                    <span>Cor: {laudo.cor || '—'}</span>
                    {laudo.phProduto ? <span>pH: {laudo.phProduto}</span> : null}
                  </div>
                </div>
              </div>
            );
          })}
          {laudos.filter((l) => l.nrLaudo).length === 0 && (
            <p className="text-sm text-[#9ab09a] py-4 text-center">Nenhum laudo emitido ainda</p>
          )}
        </div>
      </div>
    </div>
  );
}