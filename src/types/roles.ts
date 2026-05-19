import type { AppModule } from './index';

export type UserRole = 'portaria' | 'balanca' | 'laboratorio' | 'comercial' | 'producao' | 'descanso' | 'tridecanter' | 'estoque' | 'gerencia';

export interface RoleConfig {
  id: UserRole;
  label: string;
  description: string;
  color: string;
  accent: string;
  icon: string;
  allowedModules: AppModule[];
  defaultModule: AppModule;
}

const ALL_MODULES: AppModule[] = [
  'control-tower', 'portaria', 'balanca', 'laboratorio',
  'comercial', 'producao', 'descanso', 'tridecanter', 'estoque', 'admin-database', 'alertas',
];

export const ROLES: RoleConfig[] = [
  {
    id: 'portaria',
    label: 'Portaria',
    description: 'Registro de entrada de veículos e geração de ID',
    color: '#a78bfa',
    accent: '#7c3aed',
    icon: '🚛',
    allowedModules: ['portaria', 'alertas'],
    defaultModule: 'portaria',
  },
  {
    id: 'balanca',
    label: 'Balança',
    description: 'Pesagem de entrada e saída de veículos',
    color: '#6ee7b7',
    accent: '#059669',
    icon: '⚖️',
    allowedModules: ['balanca', 'alertas'],
    defaultModule: 'balanca',
  },
  {
    id: 'laboratorio',
    label: 'Laboratório',
    description: 'Análises de qualidade e laudos técnicos',
    color: '#fbbf24',
    accent: '#d97706',
    icon: '🧪',
    allowedModules: ['laboratorio', 'alertas'],
    defaultModule: 'laboratorio',
  },
  {
    id: 'comercial',
    label: 'Comercial',
    description: 'Aprovação de lotes baseada em dados do laboratório',
    color: '#60a5fa',
    accent: '#2563eb',
    icon: '📊',
    allowedModules: ['comercial', 'alertas'],
    defaultModule: 'comercial',
  },
  {
    id: 'producao',
    label: 'Produção',
    description: 'Controle de processo de produção',
    color: '#fb923c',
    accent: '#ea580c',
    icon: '⚙️',
    allowedModules: ['producao', 'descanso', 'alertas'],
    defaultModule: 'producao',
  },
  {
    id: 'descanso',
    label: 'Descanso',
    description: 'Tanque de decantação — repouso de 24h após reator',
    color: '#22d3ee',
    accent: '#0e7490',
    icon: '🫙',
    allowedModules: ['descanso', 'alertas'],
    defaultModule: 'descanso',
  },
  {
    id: 'tridecanter',
    label: 'Tridecanter',
    description: 'Controle do processo de separação tridecanter',
    color: '#818cf8',
    accent: '#4f46e5',
    icon: '🔄',
    allowedModules: ['tridecanter', 'alertas'],
    defaultModule: 'tridecanter',
  },
  {
    id: 'estoque',
    label: 'Estoque',
    description: 'Controle de estoque e expedição de produto final',
    color: '#34d399',
    accent: '#059669',
    icon: '📦',
    allowedModules: ['estoque', 'alertas'],
    defaultModule: 'estoque',
  },
  {
    id: 'gerencia',
    label: 'Gerência',
    description: 'Torre de Controle e acesso total ao sistema',
    color: '#34d399',
    accent: '#059669',
    icon: '🏭',
    allowedModules: ALL_MODULES,
    defaultModule: 'control-tower',
  },
];

export function getRoleConfig(role: UserRole): RoleConfig {
  return ROLES.find((r) => r.id === role) ?? ROLES[0];
}
