import { SECTOR_LABELS, type SectorId } from '../../lib/authStore';

/** Resolve a username to a display label using sector labels. */
function getUserLabel(userId: string): string {
  if (SECTOR_LABELS[userId as SectorId]) return SECTOR_LABELS[userId as SectorId];
  return userId;
}

interface Props {
  userIds: string[];
}

export function TypingIndicator({ userIds }: Props) {
  const names = userIds.map((id) => getUserLabel(id));

  const label = names.length === 1
    ? `${names[0]} está digitando`
    : names.length === 2
      ? `${names[0]} e ${names[1]} estão digitando`
      : `${names.length} pessoas estão digitando`;

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex gap-0.5">
        <span className="h-1 w-1 rounded-full bg-[#4a8a42] animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="h-1 w-1 rounded-full bg-[#4a8a42] animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="h-1 w-1 rounded-full bg-[#4a8a42] animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <span className="text-[10px] text-[#4a8a42] italic">{label}...</span>
    </div>
  );
}