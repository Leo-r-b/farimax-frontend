/**
 * Mock API for local development.
 * Replaces the real Taskade API with in-memory data so the app runs standalone.
 * To use the real API instead, set VITE_USE_MOCK=false in .env
 */

import type { Lote, Reator, Analiselab, Laudo } from '../types';

// ─── Seed Data ──────────────────────────────────────────────────────────────

let lotCounter = 100;
const mkId = () => `LOT-2026-${++lotCounter}`;

const mockLotes: Lote[] = [
  { id: 'l1', nodeId: 'n1', lotId: 'LOT-2026-101', status: 'portaria', placa: 'ABC-1D23', motorista: 'João Silva', fornecedor: 'Farinha Sul LTDA', produto: 'Farinha de Trigo', pesoEntrada: 28000, decisaoComercial: 'pendente' },
  { id: 'l2', nodeId: 'n2', lotId: 'LOT-2026-102', status: 'balanca', placa: 'DEF-4G56', motorista: 'Pedro Souza', fornecedor: 'Grãos do Brasil', produto: 'Farinha de Milho', pesoEntrada: 25000, decisaoComercial: 'pendente' },
  { id: 'l3', nodeId: 'n3', lotId: 'LOT-2026-103', status: 'laboratorio', placa: 'GHI-7H89', motorista: 'Maria Oliveira', fornecedor: 'Cereal Premium', produto: 'Farinha de Arroz', pesoEntrada: 22000, decisaoComercial: 'pendente' },
  { id: 'l4', nodeId: 'n4', lotId: 'LOT-2026-104', status: 'comercial', placa: 'JKL-0J12', motorista: 'Carlos Lima', fornecedor: 'Agro Indaiá', produto: 'Farinha de Soja', pesoEntrada: 30000, decisaoComercial: 'pendente' },
  { id: 'l5', nodeId: 'n5', lotId: 'LOT-2026-105', status: 'producao', placa: 'MNO-3K45', motorista: 'Ana Costa', fornecedor: 'Moinho Central', produto: 'Farinha Integral', pesoEntrada: 26000, decisaoComercial: 'aprovado' },
  { id: 'l6', nodeId: 'n6', lotId: 'LOT-2026-106', status: 'tridecanter', placa: 'PQR-6L78', motorista: 'Roberto Santos', fornecedor: 'Farimax Filial SP', produto: 'Farinha de Trigo Especial', pesoEntrada: 32000, decisaoComercial: 'aprovado' },
  { id: 'l7', nodeId: 'n7', lotId: 'LOT-2026-107', status: 'estoque', placa: 'STU-9M01', motorista: 'Fernanda Dias', fornecedor: 'Grãos Paranaense', produto: 'Farinha de Trigo', pesoEntrada: 27500, decisaoComercial: 'aprovado' },
  { id: 'l8', nodeId: 'n8', lotId: 'LOT-2026-108', status: 'concluido', placa: 'VWX-2N34', motorista: 'Lucas Ferreira', fornecedor: 'Cereal Premium', produto: 'Farinha de Milho', pesoEntrada: 24000, pesoSaida: 20400, rendimento: 85.0, decisaoComercial: 'aprovado' },
  { id: 'l9', nodeId: 'n9', lotId: 'LOT-2026-109', status: 'reprovado', placa: 'YZA-5O67', motorista: 'Mariana Alves', fornecedor: 'Farinha Sul LTDA', produto: 'Farinha de Arroz', pesoEntrada: 18000, decisaoComercial: 'recusado' },
];

const mockReatores: Reator[] = [
  { id: 'r1', nodeId: 'nr1', lotId: 'LOT-2026-105', num: 'r1', fase: 'aquecimento', temp: 78, ph: 1.75, minAcido: 15, tentativas: 1, operador: 'Operador A' },
  { id: 'r2', nodeId: 'nr2', lotId: 'LOT-2026-106', num: 'r2', fase: 'ph_check', temp: 82, ph: 1.85, minAcido: 22, tentativas: 0, operador: 'Operador B' },
  { id: 'r3', nodeId: 'nr3', num: 'r3', fase: 'inicio', temp: 25, ph: 7.0 },
  { id: 'r4', nodeId: 'nr4', lotId: 'LOT-2026-105', num: 'r4', fase: 'acidificacao', temp: 80, ph: 1.60, minAcido: 5, tentativas: 2, operador: 'Operador A' },
];

const mockAnalises: Analiselab[] = [
  { id: 'a1', nodeId: 'na1', lotId: 'LOT-2026-103', umidadeImpureza: '10 / 0,8', cor: '5', agt: 99, resultado: 'aprovado', analista: 'Dr. Ribeiro', phProduto: 1.8 },
  { id: 'a2', nodeId: 'na2', lotId: 'LOT-2026-104', umidadeImpureza: '15 / 2,5', cor: 'Escuro', agt: 92, resultado: 'reprovado', analista: 'Dra. Santos', observacao: 'Amostra com odor alterado' },
  { id: 'a3', nodeId: 'na3', lotId: 'LOT-2026-102', umidadeImpureza: '', cor: '', agt: 0, resultado: 'aguardando' },
  { id: 'a4', nodeId: 'na4', lotId: 'LOT-2026-105', umidadeImpureza: '11 / 0,6', cor: '4', agt: 99.5, resultado: 'aprovado', analista: 'Dr. Ribeiro', phProduto: 1.9 },
];

const mockLaudos: Laudo[] = [
  { id: 'ld1', nodeId: 'nld1', lotId: 'LOT-2026-108', umidadeImpureza: '12 / 1,2', cor: '3', agt: 98, phProduto: 1.85, sabao: 1.2, claridade: 'cristalino', rendimento: 85.0, pesoFinal: 20400, resultado: 'aprovado', dataLaudo: '2026-05-10', analista: 'Dra. Costa', nrLaudo: 'LAU-2026-001' },
];

// ─── API Functions ────────────────────────────────────────────────────────────

export async function fetchLotes(): Promise<Lote[]> {
  return [...mockLotes];
}

export async function fetchReatores(): Promise<Reator[]> {
  return [...mockReatores];
}

export async function fetchAnalises(): Promise<Analiselab[]> {
  return [...mockAnalises];
}

export async function fetchLaudos(): Promise<Laudo[]> {
  return [...mockLaudos];
}

export async function createLote(data: Partial<Lote>): Promise<void> {
  const newLote: Lote = {
    id: `l${Date.now()}`,
    nodeId: `n${Date.now()}`,
    lotId: data.lotId ?? mkId(),
    status: data.status ?? 'portaria',
    placa: data.placa ?? '',
    motorista: data.motorista ?? '',
    fornecedor: data.fornecedor ?? '',
    produto: data.produto ?? '',
    pesoEntrada: data.pesoEntrada ?? 0,
    decisaoComercial: data.decisaoComercial ?? 'pendente',
  };
  mockLotes.push(newLote);
}

export async function updateLoteStatus(nodeId: string, status: string): Promise<void> {
  const idx = mockLotes.findIndex(l => l.nodeId === nodeId);
  if (idx !== -1) mockLotes[idx].status = status as Lote['status'];
}

export async function deleteLote(nodeId: string): Promise<void> {
  const idx = mockLotes.findIndex(l => l.nodeId === nodeId);
  if (idx !== -1) mockLotes.splice(idx, 1);
}

export async function updateLote(nodeId: string, fields: Partial<Lote>): Promise<void> {
  const idx = mockLotes.findIndex(l => l.nodeId === nodeId);
  if (idx !== -1) Object.assign(mockLotes[idx], fields);
}

export async function updateReator(nodeId: string, fields: Record<string, any>): Promise<void> {
  const idx = mockReatores.findIndex(r => r.nodeId === nodeId);
  if (idx !== -1) Object.assign(mockReatores[idx], fields);
}

export async function updateAnalise(nodeId: string, fields: Partial<Analiselab>): Promise<void> {
  const idx = mockAnalises.findIndex(a => a.nodeId === nodeId);
  if (idx !== -1) Object.assign(mockAnalises[idx], fields);
}

export async function createLaudo(laudo: Partial<Laudo>): Promise<void> {
  const newLaudo: Laudo = {
    id: `ld${Date.now()}`,
    nodeId: `nld${Date.now()}`,
    lotId: laudo.lotId ?? '',
    umidadeImpureza: laudo.umidadeImpureza ?? '',
    cor: laudo.cor ?? '',
    agt: laudo.agt ?? 0,
    phProduto: laudo.phProduto,
    sabao: laudo.sabao ?? 0,
    claridade: laudo.claridade ?? 'cristalino',
    rendimento: laudo.rendimento ?? 0,
    pesoFinal: laudo.pesoFinal ?? 0,
    resultado: laudo.resultado ?? 'pendente',
    observacao: laudo.observacao,
    foto: laudo.foto,
    dataLaudo: new Date().toISOString().split('T')[0],
    analista: laudo.analista,
    nrLaudo: laudo.nrLaudo,
  };
  mockLaudos.push(newLaudo);
}