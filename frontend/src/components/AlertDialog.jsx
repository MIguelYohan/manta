import React, { useEffect, useId, useRef } from 'react';
import { AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

const VARIANT_CONFIG = {
  danger: {
    icon: AlertTriangle,
    accentClass: 'alert-icon-danger',
    confirmBtnClass: 'alert-confirm-danger'
  },
  warning: {
    icon: AlertCircle,
    accentClass: 'alert-icon-warning',
    confirmBtnClass: 'alert-confirm-warning'
  },
  info: {
    icon: Info,
    accentClass: 'alert-icon-info',
    confirmBtnClass: 'alert-confirm-info'
  }
};

/**
 * Componente de Alerta / Confirmação Modal utilizando <dialog> nativo
 * Estilizado com o Dark Theme e Glassmorphism do Manta
 */
export default function AlertDialog({
  isOpen,
  title = 'Confirmar ação',
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel
}) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();
  const messageId = useId();

  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.danger;
  const IconComponent = config.icon;

  // Sincroniza a abertura e fechamento via API nativa showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
      cancelButtonRef.current?.focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback de light-dismiss para navegadores sem suporte a closedby="any"
  const isPointerOutside = (e, dialog) => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const handlePointerDown = (e) => {
    const dialog = dialogRef.current;
    if (!dialog || isLoading) return;
    pressedOutsideRef.current = isPointerOutside(e, dialog);
  };

  const handlePointerUp = (e) => {
    const dialog = dialogRef.current;
    if (!dialog || isLoading) return;
    if (pressedOutsideRef.current && isPointerOutside(e, dialog)) {
      onCancel?.();
    }
    pressedOutsideRef.current = false;
  };

  const handleCancel = (e) => {
    e.preventDefault();
    if (!isLoading) {
      onCancel?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="manta-alert-dialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      aria-busy={isLoading}
      closedby={isLoading ? 'none' : 'any'}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <div className="alert-dialog-card">
        <div className="alert-dialog-header">
          <div className="alert-title-wrapper">
            <div className={`alert-icon-badge ${config.accentClass}`}>
              <IconComponent size={20} />
            </div>
            <h1 id={titleId} className="alert-dialog-title">
              {title}
            </h1>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onCancel}
            disabled={isLoading}
            aria-label="Fechar alerta"
          >
            <X size={18} />
          </button>
        </div>

        <p id={messageId} className="alert-dialog-message">
          {message}
        </p>

        <div className="alert-dialog-footer">
          <button
            ref={cancelButtonRef}
            type="button"
            className="cancel-btn"
            onClick={onCancel}
            disabled={isLoading}
            autoFocus
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`alert-confirm-btn ${config.confirmBtnClass}`}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? 'Processando...' : confirmText}
          </button>
        </div>
      </div>
    </dialog>
  );
}
