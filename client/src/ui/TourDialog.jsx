import React, { useLayoutEffect, useRef } from 'react';

// showModal giữ tiêu điểm trong hộp thoại và trả lại nút mở khi đóng.
export function TourDialog({ label, onDismiss, children, className = '' }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={`tour-dialog m-auto rounded-3xl border border-white/20 bg-slate-950 text-slate-100 shadow-2xl ${className}`}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => {
        if (event.target !== ref.current) return;
        const box = ref.current.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) onDismiss();
      }}
    >
      {children}
    </dialog>
  );
}
