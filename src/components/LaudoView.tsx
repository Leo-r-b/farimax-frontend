import * as React from 'react';
import { useState, useRef, useCallback } from 'react';
import { ArrowLeft, Printer, Download } from 'lucide-react';
import type { Lote, Analiselab, Laudo } from '../types';
import { api } from '../lib/api';

interface Props {
  lote: Lote;
  analise: Analiselab | undefined;
  laudo: Laudo;
  onBack: () => void;
}

function waitForImages(container: HTMLElement): Promise<void> {
  const imgs = container.querySelectorAll('img');
  if (imgs.length === 0) return Promise.resolve();
  return Promise.all(
    Array.from(imgs).map(img => {
      if (img.complete && img.naturalHeight > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
        setTimeout(resolve, 5000);
      });
    })
  ).then(() => {});
}

export function LaudoView({ lote, analise, laudo, onBack }: Props) {
  const [printing, setPrinting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const laudoRef = useRef<HTMLDivElement>(null);

  const s = laudo || ({} as Laudo);
  const L = lote || ({} as Lote);
  const a = analise;

  const now = new Date();
  const dataColeta = a?.dataColeta
    ? (() => { try { return new Date(a.dataColeta).toLocaleDateString('pt-BR'); } catch { return '—'; } })()
    : L.dataEntrada
      ? (() => { try { return new Date(L.dataEntrada).toLocaleDateString('pt-BR'); } catch { return '—'; } })()
      : '—';
  const analista = s.analista || a?.analista || '—';
  const nrLaudo = s.nrLaudo || `LAU-${now.getFullYear()}-000`;
  const fotoSrc = (s.foto || a?.foto || '') as string;
  const observacao = s.observacao || a?.observacao || '';
  const statusLabel = L.status === 'laboratorio' ? 'Em Análise' : 'Em Processo';
  const agt = s.agt ?? a?.agt ?? 0;
  const umid = s.umidadeImpureza || a?.umidadeImpureza || '—';
  const cor = s.cor || a?.cor || '—';
  const ph = s.phProduto ?? a?.phProduto ?? '—';

  const handlePrint = useCallback(async () => {
    setPrinting(true);
    try {
      if (laudoRef.current) await waitForImages(laudoRef.current);
      await new Promise(r => setTimeout(r, 300));
      window.print();
    } finally { setPrinting(false); }
  }, []);

  const handleDownloadPDF = useCallback(async () => {
    setDownloading(true);
    try {
      const response = await api.get(`/laudos/${s.nodeId}/pdf`, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const filename = `Laudo-${nrLaudo}-${L.lotId || 'unknown'}.pdf`;
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
    } catch (err: any) {
      console.error('Erro ao baixar PDF:', err);
      if (laudoRef.current) await waitForImages(laudoRef.current);
      await new Promise(r => setTimeout(r, 300));
      window.print();
    } finally { setDownloading(false); }
  }, [s.nodeId, nrLaudo, L.lotId]);

  const isBusy = printing || downloading;

  return (
    <div className="preview-wrapper">
      {/* ─── Toolbar (screen only) ─── */}
      <div className="no-print preview-toolbar">
        <div className="preview-toolbar-inner">
          <button onClick={onBack}
            className="flex items-center gap-1.5 rounded-lg border border-[#d4dbd4] bg-white hover:bg-[#f8faf8] px-3.5 py-2 text-sm font-semibold text-[#3d5c3d] transition-colors shadow-sm">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
          <div className="flex gap-2">
            <button onClick={handlePrint} disabled={isBusy}
              className="flex items-center gap-1.5 rounded-lg bg-[#2d5a27] hover:bg-[#3a7231] disabled:opacity-50 px-5 py-2 text-sm font-bold text-white transition-colors shadow-md shadow-[#2d5a27]/20">
              <Printer className="h-4 w-4" />
              {printing ? 'Preparando...' : 'Imprimir'}
            </button>
            <button onClick={handleDownloadPDF} disabled={isBusy}
              className="flex items-center gap-1.5 rounded-lg bg-[#0e7490] hover:bg-[#0c5f73] disabled:opacity-50 px-5 py-2 text-sm font-bold text-white transition-colors shadow-md shadow-[#0e7490]/20">
              <Download className="h-4 w-4" />
              {downloading ? 'Gerando...' : 'Baixar PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* ─── Preview area with A4 paper effect ─── */}
      <div className="preview-area">
        <div className="a4-preview">
          <div ref={laudoRef} className="a4-page">

          {/* 1. HEADER — 28mm */}
          <div className="report-header">
            <div className="rh-left">
              <div className="rh-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
              </div>
              <div className="rh-brand">
                <span className="rh-name">FARIMAX</span>
                <span className="rh-sub">Controle de Processos Industriais</span>
              </div>
            </div>
            <div className="rh-center">
              <span className="rh-title">LAUDO LABORATORIAL</span>
              <div className="rh-accent" />
            </div>
            <div className="rh-right">
              <span className="rh-label">Nº LAUDO</span>
              <span className="rh-nr">{nrLaudo}</span>
              <span className="rh-date">{now.toLocaleDateString('pt-BR')} {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>

          {/* 2. IDENTIFICAÇÃO — 48mm */}
          <div className="identification-section">
            <div className="section-title">Identificação do Lote</div>
            <div className="info-grid">
              <div className="info-card"><span className="info-label">Produto</span><span className="info-value">{L.produto || '—'}</span></div>
              <div className="info-card"><span className="info-label">Fornecedor</span><span className="info-value">{L.fornecedor || '—'}</span></div>
              <div className="info-card"><span className="info-label">Lote</span><span className="info-value info-mono">{L.lotId || '—'}</span></div>
              <div className="info-card"><span className="info-label">Placa</span><span className="info-value info-mono">{L.placa || '—'}</span></div>
              <div className="info-card"><span className="info-label">Peso</span><span className="info-value">{L.pesoEntrada?.toLocaleString('pt-BR') || '—'} kg</span></div>
              <div className="info-card"><span className="info-label">Coleta</span><span className="info-value">{dataColeta}</span></div>
              <div className="info-card"><span className="info-label">Etapa</span><span className="info-value info-orange">Laboratório</span></div>
              <div className="info-card"><span className="info-label">Status</span><span className="info-value info-green">{statusLabel}</span></div>
            </div>
          </div>

          {/* 3. ANÁLISE LAB — 20mm */}
          <div className="lab-section">
            <div className="lab-card">
              <div className="section-title" style={{ marginBottom: '1mm' }}>Análise Laboratorial</div>
              <div className="lab-row">
                <div><span className="lab-label">Analista:</span> <span className="lab-val">{analista}</span></div>
                <div><span className="lab-label">Data:</span> <span className="lab-val">{now.toLocaleDateString('pt-BR')} {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span></div>
              </div>
            </div>
          </div>

          {/* 4. RESULTADOS — 42mm */}
          <div className="results-section">
            <div className="section-title">Resultados da Análise</div>
            <div className="results-grid">
              <div className="result-card">
                <span className="result-label">AGT</span>
                <span className="result-value result-hl">{agt}%</span>
              </div>
              <div className="result-card">
                <span className="result-label">Umidade / Impureza</span>
                <span className="result-value">{umid}</span>
              </div>
              <div className="result-card">
                <span className="result-label">Cor (Gardner)</span>
                <span className="result-value">{cor}</span>
              </div>
              <div className="result-card">
                <span className="result-label">pH do Produto</span>
                <span className="result-value">{ph}</span>
              </div>
            </div>
          </div>

          {/* 5. FOTO + OBSERVAÇÃO — 78mm */}
          <div className="media-observation-section">
            <div className="photo-box">
              <div className="section-title">Foto do Produto</div>
              {fotoSrc && !imgError ? (
                <img src={fotoSrc} alt="Produto" crossOrigin="anonymous" onError={() => setImgError(true)} className="photo-img" />
              ) : (
                <div className="photo-empty">{imgError ? 'Imagem indisponível' : 'Sem foto anexada'}</div>
              )}
            </div>
            <div className="observation-box">
              <div className="section-title">Observação</div>
              <div className="observation-text">
                {observacao || <span className="obs-empty">Sem observações.</span>}
              </div>
            </div>
          </div>

          {/* 6. ASSINATURAS — 38mm */}
          <div className="signature-section">
            <div className="sig-col">
              <div className="sig-line" />
              <div className="sig-label">Assinatura do Responsável</div>
            </div>
            <div className="sig-col">
              <div className="sig-line" />
              <div className="sig-label">Visto do Supervisor</div>
            </div>
          </div>

          {/* 7. RODAPÉ — 18mm */}
          <div className="report-footer">
            <div className="footer-row">
              <span>Data: {now.toLocaleDateString('pt-BR')} — {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
              <span>Responsável: {analista}</span>
            </div>
            <div className="footer-note">Documento gerado eletronicamente pelo sistema Farimax Controle de Processos — Laudo #{nrLaudo}</div>
          </div>

        </div>
        </div>
      </div>
    </div>
  );
}