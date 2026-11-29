export default function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="artem-brand" aria-label="Artem">
      <span className="artem-brand-mark" aria-hidden="true"><span className="brand-a">A</span></span>
      {!compact && <span aria-hidden="true">Artem<span className="brand-period">.</span></span>}
    </span>
  );
}
