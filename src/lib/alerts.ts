import type { Lote, Reator, Analiselab, SystemAlert } from '../types';

let alertIdCounter = 0;
const mkId = () => `alert-${++alertIdCounter}-${Date.now()}`;

export function generateAlerts(
  lotes: Lote[],
  reatores: Reator[],
  analises: Analiselab[]
): SystemAlert[] {
  const alerts: SystemAlert[] = [];

  // pH fora do range nos reatores
  reatores.forEach((r) => {
    const phOk = r.ph >= 1.5 && r.ph <= 2.0;
    const emProcesso = ['acidificacao', 'ph_check', 'cozimento'].includes(r.fase);
    if (emProcesso && !phOk && r.lotId) {
      alerts.push({
        id: mkId(),
        severity: 'critical',
        title: `pH Crítico — ${r.num.toUpperCase()}`,
        message: `Reator ${r.num.replace('r', '')} com pH ${r.ph.toFixed(2)} (range: 1,5–2,0). Lote ${r.lotId}`,
        timestamp: new Date(),
        lotId: r.lotId,
        reator: r.num,
        acknowledged: false,
      });
    }

    // Temperatura baixa durante processo
    if (emProcesso && r.temp < 75 && r.lotId) {
      alerts.push({
        id: mkId(),
        severity: 'warning',
        title: `Temperatura Baixa — ${r.num.toUpperCase()}`,
        message: `Temperatura ${r.temp}°C abaixo do alvo (80°C). Lote ${r.lotId}`,
        timestamp: new Date(),
        lotId: r.lotId,
        reator: r.num,
        acknowledged: false,
      });
    }

    // Tempo insuficiente de ácido
    if (r.fase === 'ph_check' && r.minAcido !== undefined && r.minAcido < 10 && r.lotId) {
      alerts.push({
        id: mkId(),
        severity: 'warning',
        title: `Tempo Ácido Insuficiente — ${r.num.toUpperCase()}`,
        message: `Apenas ${r.minAcido} min com ácido (mínimo: 10 min). Lote ${r.lotId}`,
        timestamp: new Date(),
        lotId: r.lotId,
        reator: r.num,
        acknowledged: false,
      });
    }
  });

  // Lotes reprovados no lab aguardando decisão comercial
  analises.forEach((a) => {
    if (a.resultado === 'reprovado') {
      alerts.push({
        id: mkId(),
        severity: 'critical',
        title: `Lab Reprovado — ${a.lotId}`,
        message: `Lote ${a.lotId} reprovado no laboratório. Decisão comercial necessária.`,
        timestamp: new Date(),
        lotId: a.lotId,
        acknowledged: false,
      });
    }
  });

  // Rendimento baixo
  lotes.forEach((l) => {
    if (l.rendimento !== undefined && l.rendimento < 85 && l.status !== 'reprovado') {
      alerts.push({
        id: mkId(),
        severity: 'warning',
        title: `Rendimento Abaixo — ${l.lotId}`,
        message: `Rendimento ${l.rendimento.toFixed(1)}% abaixo do mínimo (85%). Lote ${l.lotId}`,
        timestamp: new Date(),
        lotId: l.lotId,
        acknowledged: false,
      });
    }
  });

  return alerts.sort((a, b) => {
    const order: Record<string, number> = { critical: 0, warning: 1, info: 2 };
    return order[a.severity] - order[b.severity];
  });
}
