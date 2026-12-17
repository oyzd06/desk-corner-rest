import { useEffect } from 'react';
import { useStore } from '@/store/useStore';

export default function Toast() {
  const toast = useStore((s) => s.toast);
  const hide = useStore((s) => s.hideToast);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(hide, 2800);
    return () => clearTimeout(id);
  }, [toast, hide]);

  if (!toast) return null;
  return <div className="toast">{toast.message}</div>;
}
