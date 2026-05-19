export type LotStatus =
  | 'portaria' | 'balanca' | 'laboratorio' | 'comercial'
  | 'pesagem_final' | 'producao' | 'descanso' | 'tridecanter' | 'estoque'
  | 'decantacao' | 'centrifuga' | 'expedicao'
  | 'concluido' | 'reprovado';

export type DecisaoComercial = 'aprovado' | 'recusado' | 'pendente';
export type ReatorNum = 'r1' | 'r2' | 'r3' | 'r4';
export type ReatFase = 'inicio' | 'autorizacao' | 'aquecimento' | 'acidificacao' | 'ph_check' | 'cozimento' | 'transferencia';

export interface Lote {
  id: string;
  nodeId: string;
  lotId: string;
  status: LotStatus;
  placa: string;
  placaCarreta?: string;
  motorista: string;
  fornecedor: string;
  produto: string;
  pesoEntrada: number;
  pesoSaida?: number;
  pesoBruto?: number;
  pesoTara?: number;
  pesoLiquido?: number;
  rendimento?: number;
  dataEntrada?: string;
  dataPesagem1?: string;
  dataPesagem2?: string;
  horaSaida?: string;
  decisaoComercial: DecisaoComercial;
  reator?: ReatorNum;
  obsGeral?: string;
  cargaConcluida?: boolean;
  dataFimDescanso?: string;
  dataInicioDescanso?: string;
  agtEstimado?: number;
  agtReal?: number;
  eficiencia?: number;
  volumeTanqueLimpo?: number;
  createdAt?: string;
  /** Internal: identifies which sector made the change (not stored in DB) */
  _changedBy?: string;
  /** Internal: previous status before change (not stored in DB) */
  _prevStatus?: string;
}

export interface Reator {
  id: string;
  nodeId: string;
  lotId?: string;
  num: ReatorNum;
  fase: ReatFase;
  temp: number;
  ph: number;
  minAcido?: number;
  tentativas?: number;
  operador?: string;
  dataFimAcidificacao?: string;
  dataFimCozimento?: string;
  dataInicioFase?: string;
  tempoAcidificacaoMin?: number;
  tentativasPh?: number;
  volumeTransferido?: number;
  agtReator?: number;
  observacoesProcesso?: string;
}

export interface Analiselab {
  id: string;
  nodeId: string;
  lotId: string;
  umidadeImpureza: string;
  cor: string;
  agt: number;
  resultado: 'aprovado' | 'reprovado' | 'condicional' | 'aguardando' | 'em_coleta';
  analista?: string;
  phProduto?: number;
  /** @deprecated Use phProduto */
  phFinal?: number;
  dataColeta?: string;
  motivoReprovacao?: string;
  observacao?: string;
  foto?: string;
  /** Internal: identifies which sector made the change (not stored in DB) */
  _changedBy?: string;
}

export interface Laudo {
  id: string;
  nodeId: string;
  lotId: string;
  umidadeImpureza: string;
  cor: string;
  agt: number;
  phProduto?: number;
  sabao: number;
  claridade: 'cristalino' | 'leveTurbidez' | 'turvo';
  rendimento: number;
  pesoFinal: number;
  resultado: 'aprovado' | 'retrab' | 'descarte' | 'pendente';
  observacao?: string;
  foto?: string;
  dataLaudo?: string;
  analista?: string;
  nrLaudo?: string;
}

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface SystemAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  timestamp: Date;
  lotId?: string;
  reator?: string;
  acknowledged: boolean;
}

export interface TanquePulmao {
  id: string;
  nodeId: string;
  reatorNum: string;
  lotId: string;
  volume: number;
  agtEntrada: number;
  temperatura: number;
  phSaida: number;
  dataEntrada: string;
  dataSaida?: string;
  status: 'no_tanque' | 'em_processo' | 'transferido';
  observacoes: string;
}

export interface TanqueResumo {
  volumeTotal: number;
  agtMedioPonderado: number;
  oleoDisponivel: number;
  temperaturaMedia: number;
  totalEntradas: number;
}

export interface ProcessoLog {
  id: string;
  nodeId: string;
  reatorNum: string;
  lotId?: string;
  fase: string;
  acao: string;
  valorAnterior?: string;
  valorNovo?: string;
  operador?: string;
  timestamp: string;
}

export type AppModule =
  | 'control-tower'
  | 'portaria'
  | 'balanca'
  | 'laboratorio'
  | 'comercial'
  | 'producao'
  | 'descanso'
  | 'tridecanter'
  | 'estoque'
  | 'admin-database'
  | 'alertas';

// ─── Production batch system types ──────────────────────────────────────────

export type BateladaStatus = 'vazio' | 'carregando' | 'completo' | 'aquecendo' | 'acidificando' | 'ph_check' | 'aprovado' | 'descanso' | 'concluido';
export type AcidificationStatus = 'none' | 'pending' | 'in_progress' | 'complete';
export type SourceType = 'truck_lot' | 'tanque_pulmao';

export interface ReactorBatch {
  id: string;
  reactorId: string;
  status: BateladaStatus;
  totalQuantity: number;
  theoreticalAgt: number;
  currentPh?: number;
  phTarget: number;
  acidificationStatus: AcidificationStatus;
  currentTemperature: number;
  createdAt: string;
  completedAt?: string;
  sentToRestAt?: string;
  createdBy: string;
  sources: ReactorBatchSource[];
}

export interface ReactorBatchSource {
  id: string;
  batchId: string;
  sourceType: SourceType;
  lotId?: string;
  tanquePulmaoMovementId?: string;
  quantity: number;
  agtPercentual: number;
  potentialAcid: number;
  createdAt: string;
}

export interface TankPulmaoEntry {
  id: string;
  lotId: string;
  quantity: number;
  agtPercentual: number;
  potentialAcid: number;
  entryDate?: string;
  createdBy: string;
  status: 'pendente' | 'confirmada';
  createdAt: string;
}

export interface TankPulmaoMovement {
  id: string;
  type: 'entry' | 'exit';
  quantity: number;
  agtAverageUsed: number;
  potentialAcid: number;
  destinationReactorId?: string;
  destinationBatchId?: string;
  beforeStock: number;
  afterStock: number;
  beforeAgtAverage: number;
  afterAgtAverage: number;
  createdAt: string;
  createdBy: string;
}

export interface TankPulmaoComposition {
  entries: TankPulmaoEntry[];
  totalQuantity: number;
  agtAverage: number;
}

export type ReanalysisStatus = 'pendente' | 'respondida' | 'aprovada' | 'necessita_novo_ciclo';

export interface ReanalysisRequest {
  id: string;
  batchId: string;
  reactorId: string;
  status: ReanalysisStatus;
  requestedBy: string;
  requestedAt: string;
  answeredBy?: string;
  answeredAt?: string;
  phMeasured?: number;
  acidificationMinutes?: number;
  observation: string;
}

export type CycleStatus = 'aguardando_pH' | 'tempo_definido' | 'aguardando_80_graus' | 'pronto_para_iniciar' | 'em_andamento' | 'finalizado_aguardando_reanalise' | 'ph_aprovado' | 'necessita_novo_ciclo';

export interface AcidificationCycle {
  id: string;
  batchId: string;
  cycleNumber: number;
  phBefore?: number;
  acidificationMinutes?: number;
  minTemperatureRequired: number;
  temperatureAtStart?: number;
  startedAt?: string;
  finishedAt?: string;
  startedBy: string;
  phAfter?: number;
  analystId: string;
  status: CycleStatus;
  observation: string;
}

export type RestBatchStatus = 'em_descanso' | 'concluido';

export interface RestTankBatch {
  id: string;
  sourceReactorId: string;
  sourceBatchId: string;
  quantity: number;
  agtPercentual?: number;
  phFinal?: number;
  startedAt: string;
  expectedFinishAt?: string;
  finishedAt?: string;
  status: RestBatchStatus;
  createdBy: string;
}

export interface ProducaoData {
  batches: ReactorBatch[];
  cycles: AcidificationCycle[];
  restBatches: RestTankBatch[];
  reanalyses: ReanalysisRequest[];
  tankEntries: TankPulmaoEntry[];
  tankMovements: TankPulmaoMovement[];
}
