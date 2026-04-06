import { openConcierge } from '../../../store/conciergeStore';

function SparklesIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2.75 13.73 7l4.27 1.73L13.73 10.5 12 14.75l-1.73-4.25L6 8.73 10.27 7 12 2.75Z" />
      <path d="m18.5 13.5.92 2.08 2.08.92-2.08.92-.92 2.08-.92-2.08-2.08-.92 2.08-.92.92-2.08Z" />
      <path d="m5.5 14.5.7 1.55 1.55.7-1.55.7-.7 1.55-.7-1.55-1.55-.7 1.55-.7.7-1.55Z" />
    </svg>
  );
}

export default function FloatingAITrigger() {
  return (
    <button
      type="button"
      onClick={() => openConcierge()}
      className="focus-ring fixed bottom-4 right-4 z-toast inline-flex h-control-lg items-center gap-3 rounded-pill border border-border-ai bg-surface-ai px-5 text-ui font-medium text-text-primary shadow-ai backdrop-blur-xl transition duration-base ease-signature hover:-translate-y-px hover:border-brand-ai hover:bg-surface-3 sm:bottom-6 sm:right-6"
      aria-label="Открыть AI Concierge"
    >
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-pill border border-border-ai bg-[rgba(111,143,131,0.14)] text-brand-ai">
        <SparklesIcon />
      </span>
      <span>AI Concierge</span>
    </button>
  );
}
