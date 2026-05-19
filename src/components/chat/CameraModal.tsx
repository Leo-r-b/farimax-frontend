import * as React from 'react';
import { Camera, Video, SwitchCamera, X, Send, RotateCcw } from 'lucide-react';

interface Props {
  onCapture: (file: File) => void;
  onClose: () => void;
}

type CameraMode = 'photo' | 'video';

export function CameraModal({ onCapture, onClose }: Props) {
  const streamRef = React.useRef<MediaStream | null>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const [mode, setMode] = React.useState<CameraMode>('photo');
  const [facingMode, setFacingMode] = React.useState<'user' | 'environment'>('environment');
  const [isRecording, setIsRecording] = React.useState(false);
  const [recordingDuration, setRecordingDuration] = React.useState(0);
  const [preview, setPreview] = React.useState<{ url: string; file: File } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const recordingTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  // Start camera stream
  const startStream = React.useCallback(async () => {
    try {
      // Stop any existing stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: mode === 'video',
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setError(null);
    } catch (err: any) {
      if (err.name === 'NotAllowedError') {
        setError('Permissão de câmera negada. Permita o acesso à câmera nas configurações do navegador.');
      } else if (err.name === 'NotFoundError') {
        setError('Nenhuma câmera encontrada neste dispositivo.');
      } else {
        setError(`Erro ao acessar câmera: ${err.message}`);
      }
    }
  }, [facingMode, mode]);

  React.useEffect(() => {
    startStream();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [startStream]);

  const switchCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const takePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
        setPreview({ url: URL.createObjectURL(file), file });
      },
      'image/jpeg',
      0.92
    );
  };

  const startVideoRecording = () => {
    if (!streamRef.current) return;
    chunksRef.current = [];
    const recorder = new MediaRecorder(streamRef.current, {
      mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm',
    });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const file = new File([blob], `video_${Date.now()}.webm`, { type: 'video/webm' });
      setPreview({ url: URL.createObjectURL(file), file });
    };
    recorder.start();
    recorderRef.current = recorder;
    setIsRecording(true);
    setRecordingDuration(0);
    recordingTimerRef.current = setInterval(() => {
      setRecordingDuration((d) => d + 1);
    }, 1000);
  };

  const stopVideoRecording = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingDuration(0);
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const sendPreview = () => {
    if (preview) {
      onCapture(preview.file);
    }
  };

  const retake = () => {
    if (preview) {
      URL.revokeObjectURL(preview.url);
      setPreview(null);
    }
  };

  const handleClose = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (preview) {
      URL.revokeObjectURL(preview.url);
    }
    onClose();
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="relative w-full max-w-lg bg-black rounded-2xl overflow-hidden">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Mode switcher (top left) */}
        <div className="absolute top-3 left-3 z-10 flex gap-2">
          <button
            onClick={() => { setMode('photo'); setPreview(null); }}
            className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'photo' ? 'bg-white text-black' : 'bg-black/50 text-white hover:bg-black/70'
            }`}
          >
            <Camera className="h-3 w-3" /> Foto
          </button>
          <button
            onClick={() => { setMode('video'); setPreview(null); }}
            className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              mode === 'video' ? 'bg-white text-black' : 'bg-black/50 text-white hover:bg-black/70'
            }`}
          >
            <Video className="h-3 w-3" /> Vídeo
          </button>
        </div>

        {error ? (
          <div className="flex flex-col items-center justify-center h-80 px-6 text-center">
            <div className="h-12 w-12 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
              <Camera className="h-6 w-6 text-red-400" />
            </div>
            <p className="text-white text-sm mb-4">{error}</p>
            <button
              onClick={handleClose}
              className="rounded-xl bg-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/30 transition-colors"
            >
              Fechar
            </button>
          </div>
        ) : preview ? (
          /* Preview mode */
          <div className="flex flex-col">
            <div className="relative">
              {preview.file.type.startsWith('video/') ? (
                <video
                  src={preview.url}
                  controls
                  className="w-full max-h-[60vh] object-contain bg-black"
                />
              ) : (
                <img
                  src={preview.url}
                  alt="Preview"
                  className="w-full max-h-[60vh] object-contain bg-black"
                />
              )}
            </div>
            <div className="flex items-center justify-center gap-3 p-4 bg-[#1a2e1a]">
              <button
                onClick={retake}
                className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                <RotateCcw className="h-4 w-4" /> Refazer
              </button>
              <button
                onClick={sendPreview}
                className="flex items-center gap-2 rounded-xl bg-[#2d5a27] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#3a7231] transition-colors shadow-lg"
              >
                <Send className="h-4 w-4" /> Enviar
              </button>
            </div>
          </div>
        ) : (
          /* Camera view */
          <div className="flex flex-col">
            <div className="relative bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-[60vh] object-contain"
              />
              {isRecording && (
                <div className="absolute top-14 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-red-500 px-3 py-1.5">
                  <div className="h-2 w-2 rounded-full bg-white animate-pulse" />
                  <span className="text-white text-xs font-bold font-mono">{formatDuration(recordingDuration)}</span>
                </div>
              )}
              {/* Switch camera button */}
              <button
                onClick={switchCamera}
                className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
                title="Trocar câmera"
              >
                <SwitchCamera className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-4 p-6 bg-[#1a2e1a]">
              {mode === 'photo' ? (
                <button
                  onClick={takePhoto}
                  className="h-14 w-14 rounded-full border-4 border-white bg-white/20 hover:bg-white/40 transition-colors"
                  title="Tirar foto"
                />
              ) : (
                <button
                  onClick={isRecording ? stopVideoRecording : startVideoRecording}
                  className={`h-14 w-14 rounded-full border-4 transition-colors ${
                    isRecording
                      ? 'border-white bg-red-500 hover:bg-red-600 animate-pulse'
                      : 'border-white bg-white/20 hover:bg-white/40'
                  }`}
                  title={isRecording ? 'Parar gravação' : 'Gravar vídeo'}
                >
                  {isRecording && (
                    <div className="mx-auto h-6 w-6 rounded-sm bg-white" />
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}