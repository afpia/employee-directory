import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage } from '../api';
import type { Employee, EmployeeInput } from '../types';
import { Field } from './Field';
import { Icon } from './Icon';

export function EmployeeDialog({
  departments,
  onClose,
  onCreated,
  onExpired,
}: {
  departments: string[];
  onClose: () => void;
  onCreated: (employee: Employee) => void;
  onExpired: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<EmployeeInput>({
    fullName: '',
    position: '',
    department: '',
  });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const nextFields: Record<string, string> = {};
    for (const [key, value] of Object.entries(values))
      if (!value.trim()) nextFields[key] = 'Обязательное поле.';
    setFields(nextFields);
    setError('');
    if (Object.keys(nextFields).length) return;
    setBusy(true);
    try {
      const { employee } = await api<{ employee: Employee }>('/employees', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      onCreated(employee);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onExpired();
        return;
      }
      setError(errorMessage(err));
      if (err instanceof ApiError) setFields(err.fields);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="employee-dialog"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="dialog-heading">
        <div className="small-icon">
          <Icon name="people" />
        </div>
        <button
          className="icon-button"
          type="button"
          aria-label="Закрыть"
          disabled={busy}
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <h2 id="dialog-title">Новый сотрудник</h2>
      <p className="muted dialog-description">Добавьте коллегу в общий справочник команды.</p>
      <form onSubmit={submit}>
        <Field
          id="fullName"
          label="ФИО"
          autoFocus
          autoComplete="off"
          placeholder="Иванов Иван Иванович"
          value={values.fullName}
          onChange={(e) => setValues({ ...values, fullName: e.target.value })}
          required
          maxLength={150}
          error={fields.fullName}
          disabled={busy}
        />
        <Field
          id="position"
          label="Должность"
          placeholder="Например, frontend-разработчик"
          value={values.position}
          onChange={(e) => setValues({ ...values, position: e.target.value })}
          required
          maxLength={100}
          error={fields.position}
          disabled={busy}
        />
        <Field
          id="department"
          label="Отдел"
          list="department-options"
          placeholder="Выберите или введите отдел"
          value={values.department}
          onChange={(e) => setValues({ ...values, department: e.target.value })}
          required
          maxLength={100}
          error={fields.department}
          hint="Можно выбрать существующий отдел или создать новый."
          disabled={busy}
        />
        <datalist id="department-options">
          {departments.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose} disabled={busy}>
            Отмена
          </button>
          <button className="button primary" disabled={busy}>
            {busy ? 'Сохраняем…' : 'Добавить сотрудника'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
