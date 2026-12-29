import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Mail, Trash2, User as UserIcon, X } from 'lucide-react';
import AlertDialog from './AlertDialog';
import UserAvatar from './UserAvatar';

export default function Profile({ isOpen, user, onClose, onDeleteAccount }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();

  const displayName = (user?.name || '').trim() || 'Sem nome';
  const email = (user?.email || '').trim() || 'E-mail não informado';
  const emailSegments = email.split(/([@.])/);
  const avatarName = (user?.name || '').trim() || (user?.email || '').trim();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleClose = () => {
    if (isDeleting) return;
    setConfirmOpen(false);
    setErrorMsg('');
    onClose?.();
  };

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
    if (!dialog || isDeleting) return;
    pressedOutsideRef.current = isPointerOutside(e, dialog);
  };

  const handlePointerUp = (e) => {
    const dialog = dialogRef.current;
    if (!dialog || isDeleting) return;
    if (pressedOutsideRef.current && isPointerOutside(e, dialog)) {
      handleClose();
    }
    pressedOutsideRef.current = false;
  };

  const handleCancel = (e) => {
    e.preventDefault();
    handleClose();
  };

  const handleRequestDelete = () => {
    setErrorMsg('');
    setConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (typeof onDeleteAccount !== 'function') {
      setConfirmOpen(false);
      setErrorMsg('Não foi possível excluir sua conta. Tente novamente.');
      return;
    }

    setIsDeleting(true);
    setErrorMsg('');
    try {
      await onDeleteAccount();
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      setErrorMsg(err?.message || 'Não foi possível excluir sua conta. Tente novamente.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <dialog
        ref={dialogRef}
        className="manta-profile-dialog"
        aria-labelledby={titleId}
        aria-busy={isDeleting}
        closedby={isDeleting ? 'none' : 'any'}
        onCancel={handleCancel}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <div className="profile-card">
          <div className="profile-card-top">
            <button
              type="button"
              className="profile-close-btn"
              onClick={handleClose}
              disabled={isDeleting}
              aria-label="Fechar perfil"
            >
              <X size={20} />
            </button>
          </div>

          <div className="profile-identity">
            <UserAvatar
              src={user?.picture}
              name={avatarName}
              alt={`Foto de ${displayName}`}
              className="profile-avatar"
              fallbackClassName="profile-avatar-fallback"
            />
            <h1 id={titleId} className="profile-title">
              Seu perfil
            </h1>
            <p className="profile-subtitle">Dados da sua conta Manta</p>
          </div>

          {errorMsg && (
            <div role="alert" className="notification-banner notification-error profile-error">
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <dl className="profile-details">
            <div className="profile-detail-row">
              <dt className="profile-detail-label">
                <UserIcon size={15} aria-hidden="true" />
                <span>Nome</span>
              </dt>
              <dd className="profile-detail-value">{displayName}</dd>
            </div>
            <div className="profile-detail-row">
              <dt className="profile-detail-label">
                <Mail size={15} aria-hidden="true" />
                <span>E-mail</span>
              </dt>
              <dd className="profile-detail-value">
                {emailSegments.map((segment, index) => (
                  <React.Fragment key={`${segment}-${index}`}>
                    {segment}
                    {(segment === '@' || segment === '.') && <wbr />}
                  </React.Fragment>
                ))}
              </dd>
            </div>
          </dl>

          <p className="profile-danger-note">
            Excluir a conta remove permanentemente seus dados e todas as suas candidaturas. Esta
            ação não pode ser desfeita.
          </p>

          <button
            type="button"
            className="profile-delete-btn"
            onClick={handleRequestDelete}
            disabled={isDeleting}
          >
            <Trash2 size={17} aria-hidden="true" />
            <span>Excluir conta</span>
          </button>
        </div>
      </dialog>

      <AlertDialog
        isOpen={confirmOpen}
        title="Excluir conta"
        message="Tem certeza de que deseja excluir sua conta? Todos os seus dados e candidaturas serão removidos permanentemente. Esta ação não pode ser desfeita."
        confirmText="Excluir conta"
        cancelText="Cancelar"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setConfirmOpen(false)}
      />
    </>
  );
}
