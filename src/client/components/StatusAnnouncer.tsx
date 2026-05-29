interface StatusAnnouncerProps {
  announcement: string | null;
}

export function StatusAnnouncer({ announcement }: StatusAnnouncerProps) {
  return (
    <div role="status" aria-live="assertive" aria-atomic="true" className="sr-only">
      {announcement ?? ''}
    </div>
  );
}
