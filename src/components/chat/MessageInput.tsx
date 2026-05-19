import * as React from 'react';
import { Send, Paperclip, Mic, Camera } from 'lucide-react';
import { CameraModal } from './CameraModal';
import { getSocket } from '../../lib/socket';
import { useSessionStore } from '../../lib/authStore';

interface Props {
  onSend: (text: string) => void;
  onSendMedia: (file: File) => void;
  conversationId: string;
}

const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4,audio/x-m4a,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain';

export function MessageInput({ onSend, onSendMedia, conversationId }: Props) {
  const [text, setText] = React.useState('');
  const [isRecording, setIsRecording] = React.useState(false);
  const [showCamera, setShowCamera] = React.useState(false);
  const [recordingDuration, setRecordingDuration] = React.useState(0);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const recordingTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const typingTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onSendMedia(file);
      e.target.value = '';
    }
  };

  const handleCameraCapture = (file: File) => {
    onSendMedia(file);
    setShowCamera(false);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Detect supported MIME type
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/ogg',
        'audio/mp4',
        'audio/wav',
      ];
      const supportedMime = mimeTypes.find((mt) => MediaRecorder.isTypeSupported(mt)) || '';
      const recorder = supportedMime ? new MediaRecorder(stream, { mimeType: supportedMime }) : new MediaRecorder(stream);
      const actualMime = recorder.mimeType || 'audio/webm';
      const ext = actualMime.includes('wav') ? 'wav' : actualMime.includes('ogg') ? 'ogg' : actualMime.includes('mp4') ? 'm4a' : 'webm';
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: actualMime });
        const file = new File([blob], `audio_${Date.now()}.${ext}`, { type: actualMime });
        onSendMedia(file);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingDuration(0);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((d) => d + 1);
      }, 1000);
    } catch (err) {
      console.error('[Chat] Audio recording failed:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingDuration(0);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';

    // Emit typing indicator with 3s debounce
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    try {
      const socket = getSocket();
      const username = useSessionStore.getState().username;
      if (socket.connected && username) {
        socket.emit('chat:typing', { conversationId, userId: username });
      }
    } catch {}
    typingTimerRef.current = setTimeout(() => {
      typingTimerRef.current = null;
    }, 3000);
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <>
      <div className="border-t border-[#e8ece8] bg-white px-3 py-2">
        {isRecording && (
          <div className="flex items-center gap-2 mb-2 px-2 py-1.5 rounded-lg bg-red-50 border border-red-200">
            <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-xs font-medium text-red-600">Gravando áudio...</span>
            <span className="text-xs text-red-500 font-mono">{formatDuration(recordingDuration)}</span>
            <button
              onClick={stopRecording}
              className="ml-auto text-xs font-semibold text-red-600 hover:text-red-800"
            >
              Parar
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          {/* Attach button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#9ab09a] hover:text-[#2d5a27] hover:bg-[#e8f2e8] transition-colors flex-shrink-0"
            title="Anexar arquivo"
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept={ACCEPTED_TYPES}
            onChange={handleFileSelect}
          />

          {/* Camera button */}
          <button
            onClick={() => setShowCamera(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#9ab09a] hover:text-[#2d5a27] hover:bg-[#e8f2e8] transition-colors flex-shrink-0"
            title="Câmera"
          >
            <Camera className="h-4 w-4" />
          </button>

          {/* Text input */}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextareaInput}
            onKeyDown={handleKeyDown}
            placeholder="Mensagem..."
            rows={1}
            className="flex-1 resize-none rounded-xl border border-[#d0dcd0] bg-[#f8faf8] px-3 py-2 text-sm text-[#1a2e1a] placeholder-[#9ab09a] outline-none focus:border-[#2d5a27] focus:ring-1 focus:ring-[#2d5a27]/10 transition-all"
            style={{ maxHeight: '120px' }}
          />

          {/* Audio or send button */}
          {text.trim() ? (
            <button
              onClick={handleSend}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2d5a27] text-white hover:bg-[#3a7231] transition-colors flex-shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors flex-shrink-0 ${
                isRecording
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'text-[#9ab09a] hover:text-[#2d5a27] hover:bg-[#e8f2e8]'
              }`}
            >
              <Mic className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {showCamera && (
        <CameraModal
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}
    </>
  );
}