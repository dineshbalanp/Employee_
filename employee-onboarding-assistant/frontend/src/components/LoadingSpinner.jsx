import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite">
      <Loader2 size={20} className="spin" />
      <span>{message}</span>
    </div>
  );
}
