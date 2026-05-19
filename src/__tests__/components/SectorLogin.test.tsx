import { describe, test, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

// Mock the auth store module
const mockSetSession = vi.fn();
const mockClearSession = vi.fn();

vi.mock('../../lib/authStore', () => ({
  useSessionStore: () => ({
    setSession: mockSetSession,
    clearSession: mockClearSession,
    sessionToken: null,
    sectorId: null,
  }),
  SECTOR_LABELS: {
    portaria: 'Portaria',
    balanca: 'Balança',
    laboratorio: 'Laboratório',
    comercial: 'Comercial',
    producao: 'Produção',
    pesagem_final: 'Pesagem Final',
    descanso: 'Descanso',
    tridecanter: 'Tridecanter',
    estoque: 'Estoque',
    gerencia: 'Gerência / Torre de Controle',
    manutencao: 'Manutenção',
    administracao: 'Administração',
    qualidade: 'Qualidade',
    diretoria: 'Diretoria / Gerência',
    'admin-database': 'Banco de Dados',
    alertas: 'Alertas',
  },
  SECTOR_ICONS: {
    portaria: '🚛',
    balanca: '⚖️',
    laboratorio: '🧪',
    comercial: '📊',
    producao: '⚙️',
    pesagem_final: '⚖️',
    descanso: '🫙',
    tridecanter: '🔄',
    estoque: '📦',
    gerencia: '🏭',
    manutencao: '🔧',
    administracao: '📋',
    qualidade: '✅',
    diretoria: '🏢',
    'admin-database': '🗄️',
    alertas: '🔔',
  },
}));

// Mock socket module
vi.mock('../../lib/socket', () => ({
  onLotesUpdate: vi.fn(() => vi.fn()),
  onReatoresUpdate: vi.fn(() => vi.fn()),
  onAnalisesUpdate: vi.fn(() => vi.fn()),
  onLaudosUpdate: vi.fn(() => vi.fn()),
  onTanquePulmaoUpdate: vi.fn(() => vi.fn()),
  onProcessoLogUpdate: vi.fn(() => vi.fn()),
  onNotification: vi.fn(() => vi.fn()),
  onNotificationBroadcast: vi.fn(() => vi.fn()),
  joinSectorRoom: vi.fn(),
  leaveSectorRoom: vi.fn(),
  disconnectSocket: vi.fn(),
  reconnectSocket: vi.fn(),
  getSocket: vi.fn(),
}));

// Mock sounds module
vi.mock('../../lib/sounds', () => ({
  unlockAudio: vi.fn().mockResolvedValue(true),
  isAudioUnlocked: vi.fn().mockReturnValue(true),
  playNotificationSound: vi.fn(),
}));

// Mock notification store
vi.mock('../../lib/notificationStore', () => ({
  useNotificationStore: () => ({
    addNotification: vi.fn(),
  }),
}));

import { SectorLogin } from '../../components/SectorLogin';

describe('SectorLogin', () => {
  const mockOnSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renderiza formulario com campos de usuario e senha', () => {
    render(<SectorLogin onSuccess={mockOnSuccess} />);

    expect(screen.getByPlaceholderText(/digite seu usuário/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/digite sua senha/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /entrar/i })).toBeInTheDocument();
  });

  test('exibe erro para credenciais invalidas (401)', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ error: 'Usuário ou senha inválidos.' }),
    });

    render(<SectorLogin onSuccess={mockOnSuccess} />);

    const userInput = screen.getByPlaceholderText(/digite seu usuário/i);
    const pwInput = screen.getByPlaceholderText(/digite sua senha/i);
    const submitBtn = screen.getByRole('button', { name: /entrar/i });

    // Use fireEvent for compatibility with jsdom
    userInput.focus();
    await userEvent.type(userInput, 'wronguser');
    await userEvent.type(pwInput, 'wrongpass');
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/inválidos/i)).toBeInTheDocument();
    });

    expect(mockOnSuccess).not.toHaveBeenCalled();
  });

  test('exibe erro de servidor inacessivel para erro de rede', async () => {
    mockFetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    render(<SectorLogin onSuccess={mockOnSuccess} />);

    const userInput = screen.getByPlaceholderText(/digite seu usuário/i);
    const pwInput = screen.getByPlaceholderText(/digite sua senha/i);
    const submitBtn = screen.getByRole('button', { name: /entrar/i });

    await userEvent.type(userInput, 'portaria');
    await userEvent.type(pwInput, '1234');
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/inacessível/i)).toBeInTheDocument();
    });
  });

  test('exibe erro de conta bloqueada (423)', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 423,
      json: () => Promise.resolve({ error: 'Conta bloqueada. Tente novamente em 30 minutos.' }),
    });

    render(<SectorLogin onSuccess={mockOnSuccess} />);

    const userInput = screen.getByPlaceholderText(/digite seu usuário/i);
    const pwInput = screen.getByPlaceholderText(/digite sua senha/i);
    const submitBtn = screen.getByRole('button', { name: /entrar/i });

    await userEvent.type(userInput, 'lockeduser');
    await userEvent.type(pwInput, '1234');
    await userEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/bloqueada/i)).toBeInTheDocument();
    });
  });
});