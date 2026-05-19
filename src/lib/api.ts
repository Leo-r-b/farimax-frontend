// API module — connects to the Farimax backend server
// Real-time updates are handled via Socket.IO (see socket.ts)

import axios from 'axios';
import type { Lote, Reator, Analiselab, Laudo, TanquePulmao, TanqueResumo, ProcessoLog, ReactorBatch, AcidificationCycle, RestTankBatch, ReanalysisRequest, TankPulmaoEntry, TankPulmaoMovement, TankPulmaoComposition, ProducaoData } from '../types';

// Dynamic API URL — works with localhost, LAN IPs, tunnels, and production
// Priority: VITE_API_URL env var → same-origin detection → fallback
function getApiUrl(): string {
  // 1. Explicit env var (for production, tunnels, etc.)
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // 2. If accessing from Vite dev server on port 3000, the proxy handles /api
  const { hostname } = window.location;
  if (window.location.port === '3000' && (hostname === 'localhost' || hostname === '127.0.0.1')) {
    // Vite dev server with proxy — use empty string for same-origin
    return '';
  }
  // 3. LAN/remote access — connect directly to backend port 3001
  const { protocol } = window.location;
  return `${protocol}//${hostname}:3001`;
}

const API_BASE = getApiUrl();
export const api = axios.create({
  baseURL: API_BASE ? `${API_BASE}/api` : '/api',
  timeout: 15000,
});

// Request interceptor — attach auth token from session store
api.interceptors.request.use((config) => {
  try {
    const raw = sessionStorage.getItem('farimax-session');
    if (raw) {
      const parsed = JSON.parse(raw);
      const state = parsed?.state || parsed;
      const token = state?.sessionToken;
      if (token) {
        config.headers = config.headers || {};
        (config.headers as any)['Authorization'] = `Bearer ${token}`;
      }
    }
  } catch {}
  return config;
});

// Response interceptor — auto-logout on 401 + error logging
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Session expired — clear session and redirect to login
      sessionStorage.removeItem('farimax-session');
      sessionStorage.removeItem('farimax-chat');
      localStorage.removeItem('farimax-notifications');
      window.location.reload();
    } else if (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED') {
      console.error('[API] Network error — server unreachable:', error.config?.url);
    } else if (error.response) {
      console.error(`[API] Error ${error.response.status}:`, error.config?.url, error.response.data);
    }
    return Promise.reject(error);
  }
);

// ─── Lotes ──────────────────────────────────────────────────────────────────────

export async function fetchLotes(): Promise<Lote[]> {
  const { data } = await api.get('/lotes');
  return data;
}

export async function fetchLotesByDate(date: string): Promise<Lote[]> {
  const { data } = await api.get('/lotes', { params: { date } });
  return data;
}

export async function createLote(lote: Partial<Lote>): Promise<Lote> {
  const { data } = await api.post('/lotes', lote);
  return data;
}

export async function updateLoteStatus(nodeId: string, status: string): Promise<Lote> {
  const { data } = await api.patch(`/lotes/${nodeId}`, { status });
  return data;
}

export async function deleteLote(nodeId: string): Promise<void> {
  await api.delete(`/lotes/${nodeId}`);
}

export async function updateLote(nodeId: string, fields: Partial<Lote>): Promise<Lote> {
  const { data } = await api.patch(`/lotes/${nodeId}`, fields);
  return data;
}

export async function fetchLoteAudit(nodeId: string): Promise<any[]> {
  const { data } = await api.get(`/lotes/${nodeId}/audit`);
  return data;
}

// ─── Reatores ──────────────────────────────────────────────────────────────────────

export async function fetchReatores(): Promise<Reator[]> {
  const { data } = await api.get('/reatores');
  return data;
}

export async function updateReator(nodeId: string, fields: Record<string, any>): Promise<Reator> {
  const { data } = await api.patch(`/reatores/${nodeId}`, fields);
  return data;
}

// ─── Análises ─────────────────────────────────────────────────────────────────────

export async function fetchAnalises(): Promise<Analiselab[]> {
  const { data } = await api.get('/analises');
  return data;
}

export async function createAnalise(analise: Partial<Analiselab>): Promise<Analiselab> {
  const { data } = await api.post('/analises', analise);
  return data;
}

export async function updateAnalise(nodeId: string, fields: Partial<Analiselab>): Promise<Analiselab> {
  const { data } = await api.patch(`/analises/${nodeId}`, fields);
  return data;
}

// ─── Laudos ──────────────────────────────────────────────────────────────────────

export async function fetchLaudos(): Promise<Laudo[]> {
  const { data } = await api.get('/laudos');
  return data;
}

export async function createLaudo(laudo: Partial<Laudo>): Promise<Laudo> {
  const { data } = await api.post('/laudos', laudo);
  return data;
}

export async function updateLaudo(nodeId: string, fields: Partial<Laudo>): Promise<Laudo> {
  const { data } = await api.patch(`/laudos/${nodeId}`, fields);
  return data;
}

export async function fetchLaudo(nodeId: string): Promise<Laudo> {
  const { data } = await api.get(`/laudos/${nodeId}`);
  return data;
}

// ─── Admin ─────────────────────────────────────────────────────────────────────────

export interface AdminStats {
  lotes: number;
  reatores: number;
  analises: number;
  laudos: number;
}

export interface AdminTables {
  lotes: any[];
  reatores: any[];
  analises: any[];
  laudos: any[];
  auditLog: any[];
}

export async function adminGetStats(): Promise<AdminStats> {
  const { data } = await api.get('/admin/stats');
  return data;
}

export async function adminGetTables(params?: { search?: string; date?: string }): Promise<AdminTables> {
  const { data } = await api.get('/admin/tables', { params });
  return data;
}

export async function adminResetDb(): Promise<{ success: boolean; message: string }> {
  const { data } = await api.delete('/admin/reset');
  return data;
}

export async function adminClearDb(): Promise<{ success: boolean; message: string }> {
  const { data } = await api.delete('/admin/clear');
  return data;
}

export async function adminSeedDb(): Promise<{ success: boolean; message: string }> {
  const { data } = await api.post('/admin/seed');
  return data;
}

export async function adminExportDb(): Promise<Blob> {
  const { data } = await api.get('/admin/export', { responseType: 'blob' });
  return data;
}

export async function adminDeleteRow(table: 'lotes' | 'reatores' | 'analises' | 'laudos', nodeId: string): Promise<{ success: boolean; deleted: string }> {
  const { data } = await api.delete(`/admin/${table}/${nodeId}`);
  return data;
}

// ─── Tanque Pulmão ──────────────────────────────────────────────────────────────────

export async function fetchTanquePulmao(): Promise<TanquePulmao[]> {
  const { data } = await api.get('/tanque-pulmao');
  return data;
}

export async function fetchTanqueResumo(): Promise<TanqueResumo> {
  const { data } = await api.get('/tanque-pulmao/resumo');
  return data;
}

export async function createTanquePulmao(entry: Partial<TanquePulmao>): Promise<TanquePulmao> {
  const { data } = await api.post('/tanque-pulmao', entry);
  return data;
}

export async function updateTanquePulmao(nodeId: string, fields: Partial<TanquePulmao>): Promise<TanquePulmao> {
  const { data } = await api.patch(`/tanque-pulmao/${nodeId}`, fields);
  return data;
}

export async function consumirTanquePulmao(volume: number): Promise<{ consumed: number; volumeRequested: number; volumeRemaining: number }> {
  const { data } = await api.post('/tanque-pulmao/consumir', { volume });
  return data;
}

// ─── Processo Log ───────────────────────────────────────────────────────────────────

export async function fetchProcessoLog(params?: { reatorNum?: string; lotId?: string }): Promise<ProcessoLog[]> {
  const p: any = {};
  if (params?.reatorNum) p.reator_num = params.reatorNum;
  if (params?.lotId) p.lot_id = params.lotId;
  const { data } = await api.get('/processo-log', { params: p });
  return data;
}

export async function createProcessoLog(entry: Partial<ProcessoLog>): Promise<ProcessoLog> {
  const { data } = await api.post('/processo-log', entry);
  return data;
}

// ─── Auth ──────────────────────────────────────────────────────────────────────────

export async function login(username: string, password: string) {
  const { data } = await api.post('/auth/login', { username, password });
  return data as { token: string; sectorId: string; label: string; displayName: string; username: string; mustChangePassword: boolean; isAdmin: boolean; allowedModules: string[] | null; permissions: Record<string, string[]> | null };
}

export async function logout(token: string) {
  await api.post('/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } });
}

// ─── Notifications ──────────────────────────────────────────────────────────────────

export async function fetchNotifications(sector: string, limit = 50, offset = 0) {
  const { data } = await api.get('/notifications', { params: { sector, limit, offset } });
  return data;
}

export async function markNotificationRead(id: string) {
  await api.patch(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(sector: string) {
  await api.post('/notifications/read-all', null, { params: { sector } });
}

export async function getUnreadCount(sector: string): Promise<number> {
  const { data } = await api.get('/notifications/unread-count', { params: { sector } });
  return data.count;
}

export async function fetchLoteHistory(lotId: string) {
  const { data } = await api.get(`/lotes/${lotId}/history`);
  return data;
}

// ─── Admin Users ──────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  sectorId: string;
  username: string;
  label: string;
  displayName: string;
  createdAt: string;
  active: boolean;
  mustChangePassword: boolean;
  isAdmin: boolean;
  allowedModules: string[] | null;
  permissions: Record<string, string[]> | null;
}

export interface UserAuditEntry {
  id: string;
  action: string;
  targetUser: string;
  performedBy: string;
  details: any;
  createdAt: string;
}

export async function adminGetUsers(): Promise<AdminUser[]> {
  const { data } = await api.get('/admin/users');
  return data;
}

export async function adminCreateUser(payload: { sectorId: string; username: string; password: string; label?: string }) {
  const { data } = await api.post('/admin/users', payload);
  return data as AdminUser;
}

export async function adminUpdateUser(id: string, payload: Partial<{ sectorId: string; label: string; displayName: string; active: number; isAdmin: boolean; allowedModules: string[] | null; permissions: Record<string, string[]> | null }>) {
  const { data } = await api.patch(`/admin/users/${id}`, payload);
  return data;
}

export async function adminDeleteUser(id: string) {
  const { data } = await api.delete(`/admin/users/${id}`);
  return data;
}

export async function adminBlockUser(id: string) {
  const { data } = await api.patch(`/admin/users/${id}/block`);
  return data;
}

export async function adminUnblockUser(id: string) {
  const { data } = await api.patch(`/admin/users/${id}/unblock`);
  return data;
}

export async function adminForcePasswordChange(id: string) {
  const { data } = await api.patch(`/admin/users/${id}/force-password-change`);
  return data;
}

export async function adminResetPassword(id: string, newPassword: string) {
  const { data } = await api.post(`/admin/users/${id}/reset-password`, { newPassword });
  return data as { success: boolean };
}

export async function adminGetUserAudit(): Promise<UserAuditEntry[]> {
  const { data } = await api.get('/admin/users/audit');
  return data;
}

export async function changeOwnPassword(newPassword: string, currentPassword?: string) {
  const { data } = await api.post('/auth/change-password', { currentPassword: currentPassword || undefined, newPassword });
  return data as { success: boolean; mustChangePassword: boolean };
}

// ─── Chat ──────────────────────────────────────────────────────────────────────────

export async function fetchConversations() {
  const { data } = await api.get('/chat/conversations');
  return data;
}

export async function createConversation(participantIds: string[], type = 'direct', title = '') {
  const { data } = await api.post('/chat/conversations', { participantIds, type, title });
  return data;
}

export async function getConversationMessages(convId: string, limit = 50, before?: string) {
  const params: any = { limit };
  if (before) params.before = before;
  const { data } = await api.get(`/chat/conversations/${convId}/messages`, { params });
  return data;
}

export async function sendMessage(convId: string, text: string, type = 'text', clientMessageId?: string) {
  const payload: any = { text, type };
  if (clientMessageId) payload.clientMessageId = clientMessageId;
  const { data } = await api.post(`/chat/conversations/${convId}/messages`, payload);
  return data;
}

export async function uploadChatMediaMultipart(
  conversationId: string,
  file: File,
  clientMessageId: string,
  text?: string,
) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('conversationId', conversationId);
  if (text) formData.append('text', text);
  if (clientMessageId) formData.append('clientMessageId', clientMessageId);

  const { data } = await api.post('/chat/messages/media', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  });
  return data;
}

export async function markConversationRead(convId: string) {
  const { data } = await api.patch(`/chat/conversations/${convId}/read`);
  return data;
}

export async function getChatUnreadCount() {
  const { data } = await api.get('/chat/unread-count');
  return data.count as number;
}

// ─── Produção (Bateladas) ──────────────────────────────────────────────────────

export async function fetchBateladas(): Promise<ReactorBatch[]> {
  const { data } = await api.get('/producao/bateladas');
  return data;
}

export async function fetchBateladaAtiva(reactorId: string): Promise<ReactorBatch | null> {
  const { data } = await api.get(`/producao/reatores/${reactorId}/batelada-ativa`);
  return data;
}

export async function criarBatelada(reactorId: string): Promise<ReactorBatch> {
  const { data } = await api.post(`/producao/reatores/${reactorId}/criar-batelada`);
  return data;
}

export async function adicionarTanquePulmao(reactorId: string, quantity: number): Promise<ReactorBatch> {
  const { data } = await api.post(`/producao/reatores/${reactorId}/adicionar-tanque-pulmao`, { quantity });
  return data;
}

export async function marcarBateladaCompleta(reactorId: string): Promise<ReactorBatch> {
  const { data } = await api.post(`/producao/reatores/${reactorId}/marcar-completo`);
  return data;
}

export async function atualizarTemperatura(reactorId: string, temperature: number): Promise<ReactorBatch> {
  const { data } = await api.patch(`/producao/reatores/${reactorId}/temperatura`, { temperature });
  return data;
}

export async function iniciarAquecimento(reactorId: string): Promise<ReactorBatch> {
  const { data } = await api.post(`/producao/reatores/${reactorId}/iniciar-aquecimento`);
  return data;
}

export async function iniciarAcidificacao(reactorId: string): Promise<ReactorBatch> {
  const { data } = await api.post(`/producao/reatores/${reactorId}/iniciar-acidificacao`);
  return data;
}

export async function enviarDescanso(reactorId: string, payload: { quantity: number; phFinal?: number; agtPercentual?: number }): Promise<RestTankBatch> {
  const { data } = await api.post(`/producao/reatores/${reactorId}/enviar-descanso`, payload);
  return data;
}

// ─── Acidification Cycles ──────────────────────────────────────────────────────

export async function fetchCiclos(batchId: string): Promise<AcidificationCycle[]> {
  const { data } = await api.get(`/ciclos/${batchId}`);
  return data;
}

export async function fetchReatorCiclos(reactorId: string): Promise<AcidificationCycle[]> {
  const { data } = await api.get(`/producao/reatores/${reactorId}/ciclos`);
  return data;
}

export async function criarCiclo(batchId: string, payload: { acidificationMinutes?: number; phBefore?: number }): Promise<AcidificationCycle> {
  const { data } = await api.post(`/ciclos/${batchId}/criar`, payload);
  return data;
}

export async function iniciarCiclo(cycleId: string): Promise<AcidificationCycle> {
  const { data } = await api.post(`/ciclos/${cycleId}/iniciar`);
  return data;
}

export async function finalizarCiclo(cycleId: string, payload: { phAfter: number; observation?: string }): Promise<AcidificationCycle> {
  const { data } = await api.post(`/ciclos/${cycleId}/finalizar`, payload);
  return data;
}

// ─── Laboratório (Reanálises) ─────────────────────────────────────────────────

export async function fetchReanalisesPendentes(): Promise<ReanalysisRequest[]> {
  const { data } = await api.get('/laboratorio/reanalises-pendentes');
  return data;
}

export async function responderReanalise(id: string, payload: { phMeasured: number; acidificationMinutes?: number; observation?: string }): Promise<ReanalysisRequest> {
  const { data } = await api.post(`/laboratorio/reanalises/${id}/responder`, payload);
  return data;
}

export async function phPosCiclo(id: string, payload: { phAfter: number; observation?: string }): Promise<ReanalysisRequest> {
  const { data } = await api.post(`/laboratorio/reanalises/${id}/ph-pos-ciclo`, payload);
  return data;
}

// ─── Tanque Pulmão (Extended) ─────────────────────────────────────────────────

export async function fetchTankComposition(): Promise<TankPulmaoComposition> {
  const { data } = await api.get('/tanque-pulmao/composicao');
  return data;
}

export async function confirmarEntradaTanque(payload: { lotId: string; quantity: number; agtPercentual?: number; potentialAcid?: number }): Promise<TankPulmaoEntry> {
  const { data } = await api.post('/tanque-pulmao/entrada-confirmada', payload);
  return data;
}

export async function saidaParaReator(payload: { quantity: number; destinationReactorId: string }): Promise<{ movement: TankPulmaoMovement; agtUsed: number; quantityTransferred: number }> {
  const { data } = await api.post('/tanque-pulmao/saida-para-reator', payload);
  return data;
}

// ─── Descanso ──────────────────────────────────────────────────────────────────

export async function fetchDescansoBateladas(): Promise<RestTankBatch[]> {
  const { data } = await api.get('/descanso/bateladas');
  return data;
}

export async function fetchTodasDescansoBateladas(): Promise<RestTankBatch[]> {
  const { data } = await api.get('/descanso/bateladas/todas');
  return data;
}

export async function finalizarDescanso(id: string): Promise<RestTankBatch> {
  const { data } = await api.post(`/descanso/${id}/finalizar`);
  return data;
}
