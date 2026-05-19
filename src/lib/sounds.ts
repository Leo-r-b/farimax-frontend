// AudioContext-based notification sounds — no external files needed

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx || audioCtx.state === 'closed') audioCtx = new AudioContext();
  return audioCtx;
}

/** Resume AudioContext after user gesture — required by browsers on non-HTTPS */
export async function unlockAudio(): Promise<boolean> {
  try {
    const ctx = getCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    console.log('[Audio] Context state after unlock:', ctx.state);
    return ctx.state === 'running';
  } catch (e) {
    console.error('[Audio] Failed to unlock AudioContext:', e);
    return false;
  }
}

export function isAudioUnlocked(): boolean {
  if (!audioCtx) return false;
  return audioCtx.state === 'running';
}

function playTone(freq: number, duration: number, volume: number, type: OscillatorType = 'sine') {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

function playSequence(notes: [number, number][], volume: number, type: OscillatorType = 'sine', gap = 0.12) {
  const ctx = getCtx();
  notes.forEach(([freq, dur], i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * gap);
    gain.gain.setValueAtTime(volume, ctx.currentTime + i * gap);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * gap + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + i * gap);
    osc.stop(ctx.currentTime + i * gap + dur);
  });
}

export type SoundType = 'truck_arrived' | 'truck_called' | 'analysis_ready' | 'status_changed' | 'weight_complete' | 'ticket_generated' | 'return_to_scale' | 'timer_expired' | 'temp_in_range' | 'ph_alert' | 'chat_message';

export function playNotificationSound(type: SoundType, volume = 0.6) {
  const ctx = getCtx();
  if (ctx.state === 'suspended') {
    // Context still suspended — try to resume (may fail without user gesture)
    ctx.resume().then(() => {
      console.log('[Audio] Context resumed, playing sound:', type);
      doPlay(type, volume);
    }).catch(() => {
      console.warn('[Audio] Cannot resume AudioContext — no user gesture yet');
    });
    return;
  }
  doPlay(type, volume);
}

function doPlay(type: SoundType, volume: number) {
  switch (type) {
    case 'truck_arrived':
      playSequence([[523, 0.18], [784, 0.25]], volume, 'sine', 0.15);
      break;
    case 'truck_called':
      playSequence([[880, 0.12], [880, 0.12], [1100, 0.2]], volume, 'square', 0.1);
      break;
    case 'analysis_ready':
      playSequence([[659, 0.15], [880, 0.15], [1047, 0.3]], volume, 'sine', 0.12);
      break;
    case 'status_changed':
      playSequence([[440, 0.15], [660, 0.2]], volume, 'triangle', 0.1);
      break;
    case 'weight_complete':
      playSequence([[523, 0.12], [659, 0.12], [784, 0.25]], volume, 'sine', 0.1);
      break;
    case 'ticket_generated':
      playSequence([[1047, 0.08], [784, 0.08], [1047, 0.2]], volume, 'triangle', 0.08);
      break;
    case 'timer_expired':
      playSequence([[880, 0.15], [880, 0.15], [880, 0.3]], volume, 'square', 0.12);
      break;
    case 'temp_in_range':
      playSequence([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.25]], volume, 'sine', 0.1);
      break;
    case 'ph_alert':
      playSequence([[440, 0.2], [330, 0.3]], volume, 'square', 0.15);
      break;
    case 'return_to_scale':
      playSequence([[440, 0.1], [392, 0.1]], volume, 'sine', 0.08);
      break;
    case 'chat_message':
      playSequence([[698, 0.08], [880, 0.15]], volume, 'sine', 0.08);
      break;
    default:
      // Fallback for unknown types
      playTone(440, 0.15, volume, 'sine');
      break;
  }
}

export function previewSound(type: SoundType, volume: number) {
  playNotificationSound(type, volume);
}