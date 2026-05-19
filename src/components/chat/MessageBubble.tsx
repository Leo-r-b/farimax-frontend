import * as React from 'react';
import type { Message, Attachment } from '../../lib/chatStore';
import { useAuthenticatedMediaUrl } from '../../lib/useAuthenticatedMediaUrl';

interface Props {
  message: Message;
  isOwn: boolean;
  senderLabel: string;
}

function getEndpoint(attachment?: Attachment, mediaUrl?: string): string | undefined {
  if (attachment?.id) return `/api/chat/attachments/${attachment.id}/file`;
  if (mediaUrl) return mediaUrl;
  return undefined;
}

function formatTime(ts: string): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const FILE_ICONS: Record<string, string> = {
  'application/pdf': '📄',
  'application/msword': '📝',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '📝',
  'application/vnd.ms-excel': '📊',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '📊',
  'text/plain': '📃',
};

// ─── Media renderers with authenticated blob URLs ──────────────────────────────────

function ImageRenderer({ endpoint, alt }: { endpoint?: string; alt?: string }) {
  const { url, loading, error } = useAuthenticatedMediaUrl(endpoint);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32 rounded-lg bg-black/5">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#2d5a27]/30 border-t-[#2d5a27]" />
      </div>
    );
  }

  if (error || !url) {
    return (
      <div className="flex items-center justify-center h-32 rounded-lg bg-red-50 text-[10px] text-red-600">
        Erro ao carregar imagem
      </div>
    );
  }

  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <img
        src={url}
        alt={alt || 'Imagem'}
        className="rounded-lg max-h-48 w-auto cursor-pointer hover:opacity-90 transition-opacity"
        loading="lazy"
      />
    </a>
  );
}

function VideoRenderer({ endpoint }: { endpoint?: string }) {
  const { url, loading, error } = useAuthenticatedMediaUrl(endpoint);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32 rounded-lg bg-black/5">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#2d5a27]/30 border-t-[#2d5a27]" />
      </div>
    );
  }

  if (error || !url) {
    return (
      <div className="flex items-center justify-center h-32 rounded-lg bg-red-50 text-[10px] text-red-600">
        Erro ao carregar vídeo
      </div>
    );
  }

  return (
    <video
      controls
      preload="metadata"
      className="rounded-lg max-h-48 w-auto"
      src={url}
    />
  );
}

function AudioRenderer({ endpoint }: { endpoint?: string }) {
  const { url, loading, error } = useAuthenticatedMediaUrl(endpoint);

  if (loading) {
    return (
      <div className="flex items-center gap-2 h-8 px-2 rounded-lg bg-black/5">
        <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#2d5a27]/30 border-t-[#2d5a27]" />
        <span className="text-[10px] text-[#6b8a6b]">Carregando áudio...</span>
      </div>
    );
  }

  if (error || !url) {
    return (
      <div className="flex items-center gap-2 h-8 px-2 rounded-lg bg-red-50">
        <span className="text-[10px] text-red-600">Erro ao carregar áudio</span>
      </div>
    );
  }

  return (
    <audio controls preload="metadata" className="h-8 w-full">
      <source src={url} />
    </audio>
  );
}

function DocumentRenderer({ attachment, isOwn }: { attachment: Attachment; isOwn: boolean }) {
  const endpoint = getEndpoint(attachment);
  const { url, loading, error } = useAuthenticatedMediaUrl(endpoint);
  const icon = FILE_ICONS[attachment.mimeType] || '📎';
  const isImage = attachment.mimeType.startsWith('image/');

  const handleClick = (e: React.MouseEvent) => {
    if (!url) {
      e.preventDefault();
      return;
    }
    // Let browser handle download/open via href
  };

  return (
    <a
      href={url || '#'}
      download={attachment.originalName}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      className={`flex items-center gap-2 rounded-lg p-2 transition-colors ${
        isOwn
          ? 'bg-white/10 hover:bg-white/20 text-white/90'
          : 'bg-[#f0f2f0] hover:bg-[#e8ece8] text-[#1a2e1a]'
      } ${!url ? 'opacity-60 pointer-events-none' : ''}`}
    >
      {isImage && attachment.thumbnailUrl ? (
        <img src={attachment.thumbnailUrl} alt="" className="h-10 w-10 rounded object-cover flex-shrink-0" />
      ) : (
        <span className="text-lg flex-shrink-0">{icon}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium truncate">{attachment.originalName}</p>
        {attachment.size > 0 && (
          <p className="text-[10px] opacity-60">{formatFileSize(attachment.size)}</p>
        )}
      </div>
      {loading && (
        <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent flex-shrink-0" />
      )}
      {error && (
        <span className="text-[10px] text-red-500 flex-shrink-0">Erro</span>
      )}
    </a>
  );
}

export function MessageBubble({ message, isOwn, senderLabel }: Props) {
  const isFailed = message.status === 'failed';
  const primaryAttachment = message.attachments?.[0];

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div
        className={`max-w-[75%] rounded-2xl px-3 py-2 ${
          isOwn
            ? 'bg-[#2d5a27] text-white rounded-br-md'
            : 'bg-white text-[#1a2e1a] border border-[#e4eae4] rounded-bl-md'
        } ${isFailed ? 'opacity-60' : ''}`}
      >
        {/* Sender name for group chats */}
        {!isOwn && (
          <p className="text-[10px] font-semibold text-[#4a8a42] mb-0.5">{senderLabel}</p>
        )}

        {/* Image */}
        {message.type === 'image' && (
          <div className="mb-1">
            <ImageRenderer
              endpoint={getEndpoint(primaryAttachment, message.mediaUrl)}
              alt={message.text || 'Imagem'}
            />
          </div>
        )}

        {/* Video */}
        {message.type === 'video' && (
          <div className="mb-1">
            <VideoRenderer
              endpoint={getEndpoint(primaryAttachment, message.mediaUrl)}
            />
          </div>
        )}

        {/* Audio */}
        {message.type === 'audio' && (
          <div className="mb-1">
            <AudioRenderer
              endpoint={getEndpoint(primaryAttachment, message.mediaUrl)}
            />
          </div>
        )}

        {/* File/document */}
        {message.type === 'file' && message.mediaUrl && !primaryAttachment && (
          <div className="mb-1">
            <AttachmentCard
              attachment={{
                id: '',
                fileName: '',
                originalName: message.text || 'Arquivo',
                fileUrl: message.mediaUrl,
                mimeType: message.mediaMimeType || 'application/octet-stream',
                size: message.mediaSize || 0,
              }}
              isOwn={isOwn}
            />
          </div>
        )}

        {/* Attachments array (from multipart upload) */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="mb-1 space-y-1">
            {message.attachments.map((att) => (
              <AttachmentCard key={att.id} attachment={att} isOwn={isOwn} />
            ))}
          </div>
        )}

        {/* Text content */}
        {message.text && (
          <p className="text-sm leading-snug whitespace-pre-wrap break-words">{message.text}</p>
        )}

        {/* Time and status */}
        <div className={`flex items-center justify-end gap-1 mt-1 ${isOwn ? '' : ''}`}>
          <span className={`text-[10px] ${isOwn ? 'text-white/60' : 'text-[#9ab09a]'}`}>
            {formatTime(message.createdAt)}
          </span>
          {isOwn && (
            <MessageStatus status={message.status} />
          )}
        </div>
      </div>
    </div>
  );
}

function AttachmentCard({ attachment, isOwn }: { attachment: Attachment; isOwn: boolean }) {
  const isImage = attachment.mimeType.startsWith('image/');
  const isVideo = attachment.mimeType.startsWith('video/');
  const isAudio = attachment.mimeType.startsWith('audio/');

  if (isImage) {
    return (
      <div className="mb-1">
        <ImageRenderer endpoint={getEndpoint(attachment)} alt={attachment.originalName} />
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className="mb-1">
        <VideoRenderer endpoint={getEndpoint(attachment)} />
      </div>
    );
  }

  if (isAudio) {
    return (
      <div className="mb-1">
        <AudioRenderer endpoint={getEndpoint(attachment)} />
      </div>
    );
  }

  return <DocumentRenderer attachment={attachment} isOwn={isOwn} />;
}

function MessageStatus({ status }: { status: Message['status'] }) {
  switch (status) {
    case 'sending':
      return <span className="text-[10px] text-white/40">⏳</span>;
    case 'sent':
      return <span className="text-[10px] text-white/60">✓</span>;
    case 'delivered':
      return <span className="text-[10px] text-white/60">✓✓</span>;
    case 'read':
      return <span className="text-[10px] text-white/80">✓✓</span>;
    case 'failed':
      return <span className="text-[10px] text-red-300">⚠</span>;
    default:
      return null;
  }
}
