import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Plus,
  Search,
  LogOut,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  LayoutGrid
} from 'lucide-react';
import ApplicationCard, { STATUS_CONFIG } from '../components/ApplicationCard';
import ApplicationModal from '../components/ApplicationModal';
import AlertDialog from '../components/AlertDialog';
import Profile from '../components/Profile';
import UserAvatar from '../components/UserAvatar';
import { authService, applicationsService } from '../services/api';

/**
 * Página Principal do Manta — Grid de Candidaturas com Atributos Personalizáveis
 * Layout fiel ao design "Cartão de Candidatura Manta.png" e Dark Theme
 * Suporta Drag & Drop para reorganizar prioridades ordinais (#1, #2, ...)
 */
export default function Dashboard({ user, onLogout }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  // Estados de Drag & Drop
  const [draggedCardId, setDraggedCardId] = useState(null);
  const [dragOverCardId, setDragOverCardId] = useState(null);
  const draggedCardIdRef = useRef(null);
  const applicationsRef = useRef(applications);

  // Estado e Referência para o Header Flutuante (transição suave quando o scroll passa do topo)
  const [isHeaderScrolled, setIsHeaderScrolled] = useState(false);
  const headerSentinelRef = useRef(null);
  const bgVideoRef = useRef(null);

  useEffect(() => {
    applicationsRef.current = applications;
  }, [applications]);

  useEffect(() => {
    const sentinel = headerSentinelRef.current;
    if (!sentinel) return;

    const updateFromScroll = () => {
      const rect = sentinel.getBoundingClientRect();
      setIsHeaderScrolled(rect.top < 0 || window.scrollY > 24);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsHeaderScrolled(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      {
        root: null,
        threshold: 0
      }
    );

    observer.observe(sentinel);
    window.addEventListener('scroll', updateFromScroll, { passive: true });
    updateFromScroll();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updateFromScroll);
    };
  }, []);

  // Limpa estados de arraste caso a janela perca foco durante o drag
  useEffect(() => {
    const clearDragState = () => {
      draggedCardIdRef.current = null;
      setDraggedCardId(null);
      setDragOverCardId(null);
    };

    window.addEventListener('blur', clearDragState);
    return () => {
      window.removeEventListener('blur', clearDragState);
    };
  }, []);

  // Pausa o vídeo decorativo se o usuário preferir movimento reduzido
  useEffect(() => {
    const video = bgVideoRef.current;
    if (!video || typeof window.matchMedia !== 'function') return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => {
      if (mediaQuery.matches) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    };

    syncMotionPreference();
    mediaQuery.addEventListener('change', syncMotionPreference);
    return () => mediaQuery.removeEventListener('change', syncMotionPreference);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showNotification = useCallback((type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 3500);
  }, []);

  // Carrega as candidaturas do usuário ao montar e ordena por prioridade ordinal
  const loadApplications = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const res = await applicationsService.getAll();
      const rawList = res.data || [];

      // Ordena por prioridade ascendente (1, 2, 3...)
      const sorted = [...rawList].sort((a, b) => {
        const pA = a.priority !== undefined && a.priority !== null && a.priority > 0 ? a.priority : 9999;
        const pB = b.priority !== undefined && b.priority !== null && b.priority > 0 ? b.priority : 9999;
        if (pA !== pB) return pA - pB;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      // Normaliza prioridades ordinais 1..N e mapeia role a partir de description
      const normalized = sorted.map((app, idx) => ({
        ...app,
        role: app.role || app.description || '',
        workModel: app.workModel || 'Home Office',
        locationType: app.locationType || 'Presencial',
        contractType: app.contractType || 'Tempo integral',
        area: app.area || 'Desenvolvimento',
        companySize: app.companySize || 'Empresa Grande',
        location: app.location || 'Brasília - DF',
        priority: idx + 1
      }));

      setApplications(normalized);
    } catch (err) {
      console.error('Erro ao buscar candidaturas:', err);
      if (err.status === 401 && onLogout) {
        onLogout();
        return;
      }
      const message = err.message || 'Não foi possível carregar as candidaturas.';
      setLoadError(message);
      showNotification('error', message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  // Salvar (Criar ou Atualizar) — Opção 2: Sanitiza o payload para enviar apenas os campos aceitos pelo backend atual
  const handleSaveApplication = async (formData) => {
    try {
      // 1. Formata a URL adicionando https:// se necessário
      let formattedUrl = formData.url ? formData.url.trim() : '';
      if (formattedUrl && !/^https?:\/\//i.test(formattedUrl)) {
        formattedUrl = `https://${formattedUrl}`;
      }

      // 2. Extrai o cargo e mapeia para description
      const roleText = (formData.role || formData.description || '').trim();

      if (editingApplication) {
        // Payload estritamente compatível com ALLOWED_FIELDS do backend
        const updatePayload = {
          company: formData.company.trim(),
          description: roleText || formData.company.trim(),
          status: formData.status || 'IN_PROGRESS',
          ...(formData.priority !== undefined && { priority: Number(formData.priority) }),
          ...(formattedUrl ? { url: formattedUrl } : { url: null })
        };

        const updated = await applicationsService.update(editingApplication.id, updatePayload);
        setApplications((prev) =>
          prev.map((app) =>
            app.id === editingApplication.id
              ? {
                  ...app,
                  ...formData,
                  role: roleText,
                  url: formattedUrl,
                  ...(updated.data || {})
                }
              : app
          )
        );
        showNotification('success', 'Candidatura atualizada com sucesso!');
      } else {
        // Nova candidatura: atribui a próxima prioridade ordinal e filtra campos
        const newPriority = applications.length + 1;
        const createPayload = {
          company: formData.company.trim(),
          description: roleText || formData.company.trim(),
          status: formData.status || 'IN_PROGRESS',
          priority: newPriority,
          ...(formattedUrl ? { url: formattedUrl } : {})
        };

        const created = await applicationsService.create(createPayload);
        const newApp = {
          ...formData,
          role: roleText,
          url: formattedUrl,
          ...(created.data || {}),
          id: created.data?.id || Date.now().toString(),
          createdAt: created.data?.createdAt || new Date()
        };
        setApplications((prev) => [...prev, newApp]);
        showNotification('success', 'Candidatura adicionada com sucesso!');
      }
    } catch (err) {
      showNotification('error', err.message || 'Erro ao salvar candidatura.');
      throw err;
    }
  };

  // Drag & Drop: Manipuladores para reordenação (estáveis para o React.memo dos cards)
  const handleCardDragStart = useCallback((id) => {
    draggedCardIdRef.current = id;
    setDraggedCardId(id);
  }, []);

  const handleCardDragOver = useCallback((id) => {
    if (draggedCardIdRef.current !== id) {
      setDragOverCardId((prev) => (prev === id ? prev : id));
    }
  }, []);

  const handleCardDrop = useCallback(async (targetId, transferredSourceId) => {
    const sourceId = transferredSourceId || draggedCardIdRef.current;
    if (!sourceId || sourceId === targetId) {
      draggedCardIdRef.current = null;
      setDraggedCardId(null);
      setDragOverCardId(null);
      return;
    }

    const currentApplications = applicationsRef.current;
    const sourceIdx = currentApplications.findIndex((a) => a.id === sourceId);
    const targetIdx = currentApplications.findIndex((a) => a.id === targetId);

    if (sourceIdx === -1 || targetIdx === -1) {
      draggedCardIdRef.current = null;
      setDraggedCardId(null);
      setDragOverCardId(null);
      return;
    }

    const reordered = [...currentApplications];
    const [moved] = reordered.splice(sourceIdx, 1);
    reordered.splice(targetIdx, 0, moved);

    // Recalcula números ordinais (#1, #2, #3...)
    const updated = reordered.map((app, idx) => ({
      ...app,
      priority: idx + 1
    }));

    applicationsRef.current = updated;
    setApplications(updated);
    draggedCardIdRef.current = null;
    setDraggedCardId(null);
    setDragOverCardId(null);

    // Sincroniza alterações de prioridade no backend
    try {
      const updates = updated
        .filter((app) => {
          const original = currentApplications.find((a) => a.id === app.id);
          return !original || original.priority !== app.priority;
        })
        .map((app) => applicationsService.update(app.id, { priority: app.priority }));

      if (updates.length > 0) {
        await Promise.allSettled(updates);
      }
    } catch (err) {
      console.error('Erro ao sincronizar prioridades:', err);
    }
  }, []);

  const handleCardDragEnd = useCallback(() => {
    draggedCardIdRef.current = null;
    setDraggedCardId(null);
    setDragOverCardId(null);
  }, []);

  // Reordenação acessível por teclado/toque (botões de subir/descer prioridade)
  const handleMovePriority = useCallback(async (id, direction) => {
    const currentApplications = applicationsRef.current;
    const sourceIdx = currentApplications.findIndex((a) => a.id === id);
    const targetIdx = sourceIdx + direction;
    if (sourceIdx === -1 || targetIdx < 0 || targetIdx >= currentApplications.length) return;

    const reordered = [...currentApplications];
    const [moved] = reordered.splice(sourceIdx, 1);
    reordered.splice(targetIdx, 0, moved);

    const updated = reordered.map((app, idx) => ({
      ...app,
      priority: idx + 1
    }));

    applicationsRef.current = updated;
    setApplications(updated);

    try {
      const updates = updated
        .filter((app) => {
          const original = currentApplications.find((a) => a.id === app.id);
          return !original || original.priority !== app.priority;
        })
        .map((app) => applicationsService.update(app.id, { priority: app.priority }));

      if (updates.length > 0) {
        await Promise.allSettled(updates);
      }
    } catch (err) {
      console.error('Erro ao sincronizar prioridades:', err);
    }
  }, []);

  // Atualizar apenas notas inline (ao sair do campo)
  const handleUpdateNotes = useCallback(async (id, newNotes) => {
    try {
      await applicationsService.update(id, { notes: newNotes });
      setApplications((prev) =>
        prev.map((app) => (app.id === id ? { ...app, notes: newNotes } : app))
      );
      showNotification('success', 'Nota salva.');
    } catch (err) {
      showNotification('error', 'Não foi possível salvar a nota.');
    }
  }, [showNotification]);

  // Abre o alerta de confirmação para exclusão
  const handleDeleteApplication = useCallback((id) => {
    setDeleteTargetId(id);
  }, []);

  // Executa a exclusão após confirmação no AlertDialog
  const confirmDeleteApplication = async () => {
    if (!deleteTargetId) return;

    setIsDeleting(true);
    try {
      await applicationsService.remove(deleteTargetId);
      const remaining = applications.filter((app) => app.id !== deleteTargetId);
      // Renormaliza prioridades após remoção
      const renormalized = remaining.map((app, idx) => ({
        ...app,
        priority: idx + 1
      }));
      setApplications(renormalized);
      setDeleteTargetId(null);
      showNotification('success', 'Candidatura excluída.');
    } catch (err) {
      showNotification('error', err.message || 'Erro ao excluir candidatura.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenCreateModal = () => {
    setEditingApplication(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = useCallback((app) => {
    setEditingApplication(app);
    setModalOpen(true);
  }, []);

  const handleSignout = async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.error('Erro ao sair:', err);
    } finally {
      if (onLogout) onLogout();
    }
  };

  const handleDeleteAccount = async () => {
    await authService.deleteAccount();
    if (onLogout) onLogout();
  };

  // Filtragem local por busca e status
  const filteredApplications = useMemo(() => {
    const term = searchTerm.toLowerCase();

    return applications.filter((app) => {
      const matchesSearch =
        (app.company || '').toLowerCase().includes(term) ||
        (app.role || app.description || '').toLowerCase().includes(term) ||
        (app.location || '').toLowerCase().includes(term);

      const matchesStatus = selectedStatus === 'ALL' || app.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [applications, searchTerm, selectedStatus]);

  const statusCounts = useMemo(() => {
    const counts = {};
    for (const app of applications) {
      counts[app.status] = (counts[app.status] || 0) + 1;
    }
    return counts;
  }, [applications]);

  return (
    <>
      {/* Animação ASCII da Arraia em loop no background (.mp4 com baixa opacidade e blend transparente) */}
      <div className="dashboard-bg-video-layer" aria-hidden="true">
        <video
          ref={bgVideoRef}
          className="dashboard-bg-video"
          src="/mantaray-ascii.mp4"
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          preload="auto"
        />
      </div>

      <div className="dashboard-container">
        {/* Sentinela invisível para detectar quando o scroll sai do topo */}
        <div ref={headerSentinelRef} className="header-scroll-sentinel" aria-hidden="true" />

        {/* Header único com transição suave do estado estático para flutuante */}
        <header className={`dashboard-header ${isHeaderScrolled ? 'is-floating' : ''}`}>
          <button
            type="button"
            className="logo-group logo-btn"
            onClick={isHeaderScrolled ? scrollToTop : undefined}
            title={isHeaderScrolled ? 'Manta — Voltar ao topo' : 'Manta'}
            aria-label={isHeaderScrolled ? 'Manta — Voltar ao topo' : 'Manta'}
          >
            <img src="/manta-logo.png" alt="Manta Logo" className="logo-image" />
            <span className="logo-text">Manta</span>
          </button>

          <div className="user-profile-controls">
            <button
              type="button"
              className="user-info-pill"
              onClick={() => setProfileOpen(true)}
              aria-haspopup="dialog"
              aria-label={`Abrir perfil de ${user?.name || user?.email || 'usuário'}`}
              title="Abrir perfil"
            >
              <UserAvatar
                src={user?.picture}
                name={(user?.name || '').trim() || (user?.email || '').trim()}
                alt=""
                className="header-avatar"
                fallbackClassName="header-avatar-placeholder"
              />
              <span className="user-display-name">{user?.name || user?.email}</span>
            </button>

            <button
              onClick={handleSignout}
              className="action-icon-btn logout-header-btn"
              title="Sair da conta"
            >
              <LogOut size={16} />
              <span>Sair</span>
            </button>
          </div>
        </header>

      {/* Hero & Controls Section */}
      <section className="dashboard-toolbar-section">
        <div className="toolbar-top">
          <div>
            <h1 className="dashboard-page-title">Suas Candidaturas</h1>
            <p className="dashboard-page-desc">
              Gerencie seus processos seletivos. Arraste os cards para reorganizar a prioridade.
            </p>
          </div>

          <button onClick={handleOpenCreateModal} className="btn-primary-add">
            <Plus size={18} />
            <span>Nova Candidatura</span>
          </button>
        </div>

        {/* Notificações Flutuantes */}
        {notification && (
          <div
            role={notification.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`notification-banner ${
              notification.type === 'error' ? 'notification-error' : 'notification-success'
            }`}
            style={{ marginTop: '16px' }}
          >
            {notification.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
            <span>{notification.message}</span>
          </div>
        )}

        {/* Search Bar & Status Filter Tabs estilizadas com SVG Icons */}
        <div className="filters-bar">
          <div className="search-box-wrapper">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Buscar por empresa, cargo ou tecnologia..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="status-tabs-scroll">
            {/* Aba: Todas */}
            <button
              type="button"
              className={`status-tab ${selectedStatus === 'ALL' ? 'active' : ''}`}
              onClick={() => setSelectedStatus('ALL')}
            >
              <LayoutGrid size={15} className="tab-svg-icon" />
              <span>Todas</span>
              <span className="tab-count">{applications.length}</span>
            </button>

            {/* Abas individuais de status com SVG Icons correspondentes */}
            {Object.entries(STATUS_CONFIG).map(([key, config]) => {
              const count = statusCounts[key] || 0;
              const StatusSvg = config.icon;
              const isActive = selectedStatus === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`status-tab ${isActive ? 'active' : ''}`}
                  onClick={() => setSelectedStatus(key)}
                  style={
                    isActive
                      ? {
                          backgroundColor: config.bg,
                          borderColor: config.border,
                          color: config.color,
                          boxShadow: `0 4px 16px ${config.bg}`
                        }
                      : {}
                  }
                >
                  <StatusSvg
                    size={15}
                    className="tab-svg-icon"
                    style={{ color: config.color }}
                  />
                  <span>{config.label}</span>
                  {count > 0 && (
                    <span
                      className="tab-count"
                      style={
                        isActive
                          ? {
                              backgroundColor: 'rgba(255, 255, 255, 0.2)',
                              color: '#ffffff'
                            }
                          : {}
                      }
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Grid de Candidaturas Quadradas com Drag & Drop */}
      <main className="cards-grid-main">
        {loading ? (
          <div className="empty-state-box" role="status" aria-live="polite">
            <p style={{ color: 'var(--text-secondary)' }}>Carregando suas candidaturas...</p>
          </div>
        ) : loadError ? (
          <div className="empty-state-box" role="alert">
            <AlertCircle size={40} className="empty-icon" style={{ color: 'var(--error-text)' }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
              Não foi possível carregar suas candidaturas
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '420px', marginBottom: '20px', fontSize: '0.95rem' }}>
              {loadError}
            </p>
            <button type="button" onClick={loadApplications} className="btn-primary-add">
              <span>Tentar novamente</span>
            </button>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="empty-state-box">
            <Briefcase size={40} className="empty-icon" />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>
              {applications.length === 0
                ? 'Nenhuma candidatura cadastrada ainda'
                : 'Nenhuma candidatura encontrada com os filtros atuais'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', maxWidth: '420px', marginBottom: '20px', fontSize: '0.95rem' }}>
              {applications.length === 0
                ? 'Comece agora adicionando a primeira vaga do seu processo seletivo para organizar seus próximos passos.'
                : 'Tente alterar a busca ou o status selecionado acima.'}
            </p>
            {applications.length === 0 && (
              <button onClick={handleOpenCreateModal} className="btn-primary-add">
                <Plus size={18} />
                <span>Adicionar Primeira Vaga</span>
              </button>
            )}
          </div>
        ) : (
          <div className="applications-grid">
            {filteredApplications.map((app, index) => (
              <ApplicationCard
                key={app.id}
                application={app}
                index={index}
                onEdit={handleOpenEditModal}
                onDelete={handleDeleteApplication}
                onUpdateNotes={handleUpdateNotes}
                onMovePriority={handleMovePriority}
                isFirst={index === 0}
                isLast={index === filteredApplications.length - 1}
                onDragStartCard={handleCardDragStart}
                onDragOverCard={handleCardDragOver}
                onDropCard={handleCardDrop}
                onDragEndCard={handleCardDragEnd}
                isDragging={draggedCardId === app.id}
                isDragOver={dragOverCardId === app.id}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal de Criação / Edição */}
      <ApplicationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveApplication}
        applicationToEdit={editingApplication}
      />

      {/* Overlay de Perfil do Usuário */}
      <Profile
        isOpen={profileOpen}
        user={user}
        onClose={() => setProfileOpen(false)}
        onDeleteAccount={handleDeleteAccount}
      />

      {/* Alerta de Confirmação de Exclusão */}
      <AlertDialog
        isOpen={Boolean(deleteTargetId)}
        title="Excluir candidatura"
        message={(() => {
          const target = applications.find((app) => app.id === deleteTargetId);
          if (!target) return 'Tem certeza de que deseja excluir esta candidatura? Esta ação não pode ser desfeita.';
          const roleName = target.role || target.description || 'esta vaga';
          return `Tem certeza de que deseja excluir a candidatura para "${roleName}" em "${target.company}"? Esta ação não pode ser desfeita.`;
        })()}
        confirmText="Excluir"
        cancelText="Cancelar"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDeleteApplication}
        onCancel={() => !isDeleting && setDeleteTargetId(null)}
      />

      {/* Page Footer */}
      <footer className="site-footer" style={{ marginTop: '60px' }}>
        <span>© 2026 Manta — Gerenciador de Candidaturas. Todos os direitos reservados.</span>
        <span>PT-BR</span>
      </footer>
      </div>
    </>
  );
}
