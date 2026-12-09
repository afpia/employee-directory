import { useEffect, useRef, useState, type FormEvent, type SyntheticEvent } from 'react';
import { ApiError } from '../api';
import { emptySubmission, getFailedSubmission } from '../forms';
import { createEmployee } from '../services/employeesApi';
import type { Employee, EmployeeInput } from '../types';
import { Field } from './Field';
import { Icon } from './Icon';

interface EmployeeDialogProps {
  departments: string[];
  onClose: () => void;
  onCreated: (employee: Employee) => void;
  onSessionExpired: () => void;
}

const emptyEmployee: EmployeeInput = {
  fullName: '',
  position: '',
  department: '',
};

export function EmployeeDialog({
  departments,
  onClose,
  onCreated,
  onSessionExpired,
}: EmployeeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [values, setValues] = useState(emptyEmployee);
  const [submission, setSubmission] = useState(emptySubmission);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => dialog?.close();
  }, []);

  function handleFieldChange(field: keyof EmployeeInput, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();

    if (!submission.isSubmitting) {
      onClose();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const fieldErrors: Record<string, string> = {};

    for (const [field, value] of Object.entries(values)) {
      if (!value.trim()) {
        fieldErrors[field] = 'Обязательное поле.';
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      setSubmission({ ...emptySubmission, fieldErrors });
      return;
    }

    setSubmission({ ...emptySubmission, isSubmitting: true });

    try {
      const employee = await createEmployee(values);

      onCreated(employee);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        onSessionExpired();
        return;
      }

      setSubmission(getFailedSubmission(error));
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="employee-dialog"
      aria-labelledby="dialog-title"
      onCancel={handleCancel}
    >
      <div className="dialog-heading">
        <div className="small-icon">
          <Icon name="people" />
        </div>

        <button
          className="icon-button"
          type="button"
          aria-label="Закрыть"
          disabled={submission.isSubmitting}
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
      </div>
      <h2 id="dialog-title">Новый сотрудник</h2>
      <p className="muted dialog-description">Добавьте коллегу в общий справочник команды.</p>
      <form onSubmit={handleSubmit}>
        <Field
          id="fullName"
          label="ФИО"
          autoFocus
          autoComplete="off"
          placeholder="Иванов Иван Иванович"
          value={values.fullName}
          onChange={(event) => handleFieldChange('fullName', event.target.value)}
          required
          maxLength={150}
          error={submission.fieldErrors.fullName}
          disabled={submission.isSubmitting}
        />
        <Field
          id="position"
          label="Должность"
          placeholder="Например, frontend-разработчик"
          value={values.position}
          onChange={(event) => handleFieldChange('position', event.target.value)}
          required
          maxLength={100}
          error={submission.fieldErrors.position}
          disabled={submission.isSubmitting}
        />
        <Field
          id="department"
          label="Отдел"
          list="department-options"
          placeholder="Выберите или введите отдел"
          value={values.department}
          onChange={(event) => handleFieldChange('department', event.target.value)}
          required
          maxLength={100}
          error={submission.fieldErrors.department}
          hint="Можно выбрать существующий отдел или создать новый."
          disabled={submission.isSubmitting}
        />
        <datalist id="department-options">
          {departments.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
        {submission.errorMessage && (
          <p className="error-banner" role="alert">
            {submission.errorMessage}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="button secondary"
            onClick={onClose}
            disabled={submission.isSubmitting}
          >
            Отмена
          </button>

          <button className="button primary" disabled={submission.isSubmitting}>
            {submission.isSubmitting ? 'Сохраняем…' : 'Добавить сотрудника'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
