import { describe, test, expect } from 'vitest';
import { generateAlerts } from '../../lib/alerts';
import type { Lote, Reator, Analiselab } from '../../types';

describe('generateAlerts', () => {
  const baseReator: Reator = {
    id: 'r1',
    nodeId: 'nr1',
    lotId: 'LOT-2026-001',
    num: 'r1',
    fase: 'acidificacao',
    temp: 80,
    ph: 1.8,
    minAcido: 15,
    tentativas: 1,
    operador: 'Operador A',
    dataInicioFase: '2026-01-01T10:00:00',
    tempoAcidificacaoMin: 15,
    tentativasPh: 0,
    volumeTransferido: 5000,
    agtReator: 99.5,
    observacoesProcesso: '',
  };

  const baseLote: Lote = {
    id: 'l1',
    nodeId: 'n1',
    lotId: 'LOT-2026-001',
    status: 'producao',
    placa: 'ABC-1234',
    motorista: 'João',
    fornecedor: 'Fornecedor A',
    produto: 'Farinha',
    pesoEntrada: 28000,
    decisaoComercial: 'aprovado',
  };

  const baseAnalise: Analiselab = {
    id: 'a1',
    nodeId: 'na1',
    lotId: 'LOT-2026-001',
    umidadeImpureza: '10 / 0.8',
    cor: '5',
    agt: 99,
    resultado: 'aprovado',
  };

  test('retorna array vazio quando nao ha alertas', () => {
    const alerts = generateAlerts([], [], []);
    expect(alerts).toEqual([]);
  });

  test('gera alerta critico para pH fora do range (< 1.5)', () => {
    const reator = { ...baseReator, ph: 1.2 };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.length).toBe(1);
    expect(alerts[0].severity).toBe('critical');
    expect(alerts[0].title).toContain('pH');
    expect(alerts[0].lotId).toBe('LOT-2026-001');
  });

  test('gera alerta critico para pH fora do range (> 2.0)', () => {
    const reator = { ...baseReator, ph: 2.5 };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.length).toBe(1);
    expect(alerts[0].severity).toBe('critical');
    expect(alerts[0].title).toContain('pH');
  });

  test('nao gera alerta de pH para reator sem lotId', () => {
    const reator = { ...baseReator, ph: 1.2, lotId: undefined };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.length).toBe(0);
  });

  test('nao gera alerta de pH para fase "inicio"', () => {
    const reator = { ...baseReator, ph: 1.2, fase: 'inicio' as any };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.length).toBe(0);
  });

  test('gera alerta de pH para fases ativas (acidificacao, ph_check, cozimento)', () => {
    for (const fase of ['acidificacao', 'ph_check', 'cozimento'] as any[]) {
      const reator = { ...baseReator, ph: 2.5, fase };
      const alerts = generateAlerts([], [reator], []);
      expect(alerts.length).toBe(1);
      expect(alerts[0].severity).toBe('critical');
    }
  });

  test('gera alerta warning para temperatura baixa (< 75°C)', () => {
    const reator = { ...baseReator, temp: 70 };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.some(a => a.severity === 'warning' && a.title.includes('Temperatura'))).toBe(true);
  });

  test('nao gera alerta de temperatura para fase "inicio"', () => {
    const reator = { ...baseReator, temp: 70, fase: 'inicio' as any };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.some(a => a.title.includes('Temperatura'))).toBe(false);
  });

  test('gera alerta warning para tempo de acido insuficiente (< 10 min)', () => {
    const reator = { ...baseReator, fase: 'ph_check' as any, minAcido: 5 };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.some(a => a.title.includes('Tempo Ácido'))).toBe(true);
  });

  test('nao gera alerta de tempo acido para minAcido >= 10', () => {
    const reator = { ...baseReator, fase: 'ph_check' as any, minAcido: 15 };
    const alerts = generateAlerts([], [reator], []);
    expect(alerts.some(a => a.title.includes('Tempo Ácido'))).toBe(false);
  });

  test('gera alerta critico para analise reprovada', () => {
    const analise = { ...baseAnalise, resultado: 'reprovado' as any };
    const alerts = generateAlerts([], [], [analise]);
    expect(alerts.length).toBe(1);
    expect(alerts[0].severity).toBe('critical');
    expect(alerts[0].title).toContain('Lab Reprovado');
  });

  test('nao gera alerta para analise aprovada', () => {
    const analise = { ...baseAnalise, resultado: 'aprovado' as any };
    const alerts = generateAlerts([], [], [analise]);
    expect(alerts.length).toBe(0);
  });

  test('gera alerta warning para rendimento abaixo de 85%', () => {
    const lote = { ...baseLote, rendimento: 80 };
    const alerts = generateAlerts([lote], [], []);
    expect(alerts.some(a => a.title.includes('Rendimento'))).toBe(true);
  });

  test('nao gera alerta de rendimento para lote reprovado', () => {
    const lote = { ...baseLote, rendimento: 80, status: 'reprovado' as any };
    const alerts = generateAlerts([lote], [], []);
    expect(alerts.some(a => a.title.includes('Rendimento'))).toBe(false);
  });

  test('nao gera alerta de rendimento para rendimento >= 85%', () => {
    const lote = { ...baseLote, rendimento: 85 };
    const alerts = generateAlerts([lote], [], []);
    expect(alerts.some(a => a.title.includes('Rendimento'))).toBe(false);
  });

  test('ordena alertas por severidade (critical primeiro)', () => {
    const reator = { ...baseReator, ph: 1.2, temp: 70 };
    const analise = { ...baseAnalise, resultado: 'reprovado' as any };
    const alerts = generateAlerts([], [reator], [analise]);
    // All should be critical (pH, temp, lab reprovado)
    expect(alerts.length).toBeGreaterThanOrEqual(2);
    // Critical alerts should come before warning
    for (let i = 1; i < alerts.length; i++) {
      const prevOrder = { critical: 0, warning: 1, info: 2 }[alerts[i - 1].severity];
      const currOrder = { critical: 0, warning: 1, info: 2 }[alerts[i].severity];
      expect(prevOrder).toBeLessThanOrEqual(currOrder);
    }
  });
});