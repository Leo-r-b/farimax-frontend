/**
 * Frontend RBAC helpers.
 *
 * Default permissions mirror the server-side defaults.
 * These are used to conditionally render UI elements.
 * The server enforces permissions on every request — this is purely cosmetic.
 */

import React from 'react';
import { useSessionStore } from './authStore';

export type Action = 'view' | 'create' | 'edit' | 'delete' | 'approve';

const DEFAULT_PERMISSIONS: Record<string, string[]> = {
  portaria:    ['lotes:view', 'lotes:create', 'lotes:edit'],
  balanca:     ['lotes:view', 'lotes:edit', 'lotes:approve'],
  laboratorio: ['lotes:view', 'analises:view', 'analises:create', 'analises:edit', 'analises:approve'],
  comercial:   ['lotes:view', 'lotes:edit', 'lotes:approve'],
  producao:    ['lotes:view', 'reatores:view', 'reatores:edit', 'tanque_pulmao:view'],
  descanso:    ['lotes:view', 'tanque_pulmao:view'],
  tridecanter: ['lotes:view', 'reatores:view', 'reatores:edit'],
  estoque:     ['lotes:view', 'tanque_pulmao:view'],
  gerencia:    ['lotes:view', 'lotes:create', 'lotes:edit', 'lotes:delete', 'lotes:approve',
                'analises:view', 'analises:create', 'analises:edit', 'analises:approve',
                'reatores:view', 'reatores:edit',
                'laudos:view', 'laudos:create', 'laudos:edit',
                'tanque_pulmao:view',
                'admin:view', 'admin:manage_users'],
};

function getDefaultForSector(sectorId: string): Record<string, string[]> {
  const flat = DEFAULT_PERMISSIONS[sectorId] || [];
  const result: Record<string, string[]> = {};
  for (const entry of flat) {
    const [mod, act] = entry.split(':');
    if (!result[mod]) result[mod] = [];
    result[mod].push(act);
  }
  return result;
}

/**
 * Check if the current user has a specific permission.
 * Admin users always have all permissions.
 */
export function hasPermission(module: string, action: string): boolean {
  const { isAdmin, permissions, sectorId } = useSessionStore.getState();
  if (isAdmin) return true;

  let perms: Record<string, string[]>;
  if (permissions && Object.keys(permissions).length > 0) {
    perms = permissions;
  } else {
    perms = getDefaultForSector(sectorId || '');
  }

  const modulePerms = perms[module];
  if (!modulePerms) return false;
  return modulePerms.includes(action);
}

/**
 * React component that conditionally renders children based on permission.
 * Admin users always see the content.
 */
export function CanAccess({ module, action, children }: { module: string; action: string; children: React.ReactNode }) {
  if (hasPermission(module, action)) {
    return <>{children}</>;
  }
  return null;
}