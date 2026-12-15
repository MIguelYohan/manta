import React, { useState, useEffect, useId, useRef } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { STATUS_CONFIG } from './ApplicationCard';

const INITIAL_FORM_DATA = {
  company: '',
  role: '',
  url: '',
  status: 'IN_PROGRESS',
  workModel: 'Home Office',
  locationType: 'Presencial',
  contractType: 'Tempo integral',
  area: 'Desenvolvimento',
  companySize: 'Empresa Grande',
  location: 'Brasília - DF'
};

/**
 * Modal nativo (<dialog>) para criação e edição de candidaturas
 * A prioridade é gerida no grid; notas são editadas diretamente no cartão
 */
export default function ApplicationModal({ isOpen, onClose, onSave, applicationToEdit }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();
  const baseId = useId();

  useEffect(() => {
    if (applicationToEdit) {
      setFormData({
        company: applicationToEdit.company || '',
        role: applicationToEdit.role || applicationToEdit.description || '',
        url: applicationToEdit.url || '',
        status: applicationToEdit.status || 'IN_PROGRESS',
        workModel: applicationToEdit.workModel || 'Home Office',
        locationType: applicationToEdit.locationType || 'Presencial',
        contractType: applicationToEdit.contractType || 'Tempo integral',
        area: applicationToEdit.area || 'Desenvolvimento',
        companySize: applicationToEdit.companySize || 'Empresa Grande',
        location: applicationToEdit.location || 'Brasília - DF'
      });
    } else {
      setFormData(INITIAL_FORM_DATA);
    }
    setErrorMsg('');
  }, [applicationToEdit, isOpen]);

  // Sincroniza abertura/fechamento nativo com showModal() / close()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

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
    if (!dialog || loading) return;
    pressedOutsideRef.current = isPointerOutside(e, dialog);
  };

  const handlePointerUp = (e) => {
    const dialog = dialogRef.current;
    if (!dialog || loading) return;
    if (pressedOutsideRef.current && isPointerOutside(e, dialog)) {
      onClose?.();
    }
    pressedOutsideRef.current = false;
  };

  const handleCancel = (e) => {
    e.preventDefault();
    if (!loading) {
      onClose?.();
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedCompany = formData.company.trim();
    if (!trimmedCompany) {
      setErrorMsg('O nome da empresa é obrigatório.');
      return;
    }

    if (trimmedCompany.length > 150) {
      setErrorMsg('O nome da empresa deve ter no máximo 150 caracteres.');
      return;
    }

    const trimmedUrl = formData.url.trim();
    if (trimmedUrl) {
      const normalizedUrl = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
      try {
        const parsed = new URL(normalizedUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Protocolo inválido');
        }
      } catch {
        setErrorMsg('Informe uma URL válida (ex: https://exemplo.com/vaga).');
        return;
      }
    }

    setLoading(true);
    try {
      await onSave({
        ...formData,
        description: formData.role.trim() || trimmedCompany,
        ...(applicationToEdit?.priority !== undefined && { priority: applicationToEdit.priority })
      });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao salvar candidatura.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="manta-form-dialog"
      aria-labelledby={titleId}
      closedby={loading ? 'none' : 'any'}
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <div className="modal-content">
        <div className="modal-header">
          <h1 id={titleId} className="modal-title">
            {applicationToEdit ? 'Editar Candidatura' : 'Nova Candidatura'}
          </h1>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="modal-close-btn"
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="notification-banner notification-error"
            style={{ margin: '16px 24px 0' }}
          >
            <AlertCircle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          {/* Linha 1: Cargo e Empresa */}
          <div className="modal-grid-2">
            <div className="field-group">
              <label htmlFor={`${baseId}-role`} className="field-label">
                Cargo / Título da Vaga
              </label>
              <input
                id={`${baseId}-role`}
                type="text"
                name="role"
                value={formData.role}
                onChange={handleChange}
                placeholder="Ex: Desenvolvedor Full Stack"
                className="text-input modal-text-input"
                maxLength={150}
                autoFocus
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor={`${baseId}-company`} className="field-label">
                Empresa *
              </label>
              <input
                id={`${baseId}-company`}
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Ex: Empresa Exemplo LTDA"
                className="text-input modal-text-input"
                maxLength={150}
                required
              />
            </div>
          </div>

          {/* Linha 2: Status, Modelo de Trabalho e Tipo de Contrato */}
          <div className="modal-grid-3">
            <div className="field-group">
              <label htmlFor={`${baseId}-status`} className="field-label">
                Status da Candidatura
              </label>
              <select
                id={`${baseId}-status`}
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="select-input"
              >
                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor={`${baseId}-workModel`} className="field-label">
                Modelo de Trabalho
              </label>
              <select
                id={`${baseId}-workModel`}
                name="workModel"
                value={formData.workModel}
                onChange={handleChange}
                className="select-input"
              >
                <option value="Home Office">Home Office</option>
                <option value="Presencial">Presencial</option>
                <option value="Híbrido">Híbrido</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor={`${baseId}-contractType`} className="field-label">
                Tipo de Contrato
              </label>
              <select
                id={`${baseId}-contractType`}
                name="contractType"
                value={formData.contractType}
                onChange={handleChange}
                className="select-input"
              >
                <option value="Tempo integral">Tempo integral</option>
                <option value="Meio período">Meio período</option>
                <option value="PJ">PJ</option>
                <option value="CLT">CLT</option>
                <option value="Estágio">Estágio</option>
              </select>
            </div>
          </div>

          {/* Linha 3: Área e Localização */}
          <div className="modal-grid-2">
            <div className="field-group">
              <label htmlFor={`${baseId}-area`} className="field-label">
                Área de Atuação
              </label>
              <input
                id={`${baseId}-area`}
                type="text"
                name="area"
                value={formData.area}
                onChange={handleChange}
                placeholder="Ex: Desenvolvimento"
                className="text-input modal-text-input"
                maxLength={80}
              />
            </div>

            <div className="field-group">
              <label htmlFor={`${baseId}-location`} className="field-label">
                Localização (Cidade - UF)
              </label>
              <input
                id={`${baseId}-location`}
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Ex: Brasília - DF"
                className="text-input modal-text-input"
                maxLength={80}
              />
            </div>
          </div>

          {/* Linha 4: Link da Vaga (URL) */}
          <div className="field-group">
            <label htmlFor={`${baseId}-url`} className="field-label">
              Link da Vaga (URL)
            </label>
            <input
              id={`${baseId}-url`}
              type="url"
              name="url"
              value={formData.url}
              onChange={handleChange}
              placeholder="https://exemplo.com/vaga"
              className="text-input modal-text-input"
            />
          </div>

          {/* Botões do Modal */}
          <div className="modal-footer">
            <button type="button" onClick={onClose} disabled={loading} className="cancel-btn">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="save-btn">
              {loading ? 'Salvando...' : applicationToEdit ? 'Atualizar' : 'Salvar Candidatura'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
