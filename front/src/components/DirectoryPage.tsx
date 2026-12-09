import { useCallback, useState } from 'react';
import { useEmployees } from '../hooks/useEmployees';
import type { Employee, EmployeeFilters as Filters, User } from '../types';
import { DirectorySidebar } from './DirectorySidebar';
import { EmployeeDialog } from './EmployeeDialog';
import { EmployeeFilters } from './EmployeeFilters';
import { EmployeeTable } from './EmployeeTable';
import { Icon } from './Icon';
import { Notification } from './Notification';
import { TeamOverview } from './TeamOverview';

interface DirectoryPageProps {
  user: User;
  isLoggingOut: boolean;
  logoutError: string;
  onLogout: () => void;
  onSessionExpired: () => void;
}

const emptyFilters: Filters = { search: '', department: '' };

export function DirectoryPage({
  user,
  isLoggingOut,
  logoutError,
  onLogout,
  onSessionExpired,
}: DirectoryPageProps) {
  const [filters, setFilters] = useState(emptyFilters);
  const [isEmployeeDialogOpen, setEmployeeDialogOpen] = useState(false);
  const [notification, setNotification] = useState('');

  const { data, isLoading, errorMessage, refreshEmployees } = useEmployees(
    filters,
    onSessionExpired,
  );
  const hasFilters = Boolean(filters.search || filters.department);

  const handleDismissNotification = useCallback(() => setNotification(''), []);

  function handleSearchChange(search: string) {
    setFilters((current) => ({ ...current, search }));
  }

  function handleDepartmentChange(department: string) {
    setFilters((current) => ({ ...current, department }));
  }

  function handleResetFilters() {
    setFilters(emptyFilters);
  }

  function handleEmployeeCreated(employee: Employee) {
    setEmployeeDialogOpen(false);
    setNotification(`${employee.fullName} — сотрудник добавлен`);

    if (hasFilters) {
      handleResetFilters();
    } else {
      void refreshEmployees();
    }
  }

  function getListSummary(): string {
    if (isLoading) {
      return 'Обновление списка…';
    }

    if (errorMessage) {
      return 'Список недоступен';
    }

    return `Показано ${data.employees.length} из ${data.total}`;
  }

  return (
    <div className="workspace">
      <DirectorySidebar
        user={user}
        total={data.total}
        isLoggingOut={isLoggingOut}
        onLogout={onLogout}
      />

      <div className="main-area">
        <header className="topbar">
          <div>
            <span>Рабочее пространство</span>
            <span className="breadcrumb-divider">/</span>
            <strong>Сотрудники</strong>
          </div>

          <span className="topbar-label">
            <span className="status-dot" /> Справочник команды
          </span>
        </header>

        <main className="directory-content" id="employees">
          <div className="page-heading">
            <div>
              <span className="eyebrow">НАША КОМАНДА</span>

              <h1>
                Сотрудники<span className="heading-dot">.</span>
              </h1>
              <p className="muted">Найдите коллегу и узнайте, кто за что отвечает.</p>
            </div>

            <button className="button primary" onClick={() => setEmployeeDialogOpen(true)}>
              <Icon name="plus" size={18} />
              Добавить сотрудника
            </button>
          </div>

          {logoutError && (
            <p className="error-banner" role="alert">
              {logoutError}
            </p>
          )}

          <TeamOverview
            total={data.total}
            departmentCount={data.departments.length}
            isLoading={isLoading}
          />

          <section className="directory-panel" aria-labelledby="list-title">
            <div className="panel-heading">
              <h2 id="list-title">
                Список сотрудников <span>{data.total}</span>
              </h2>
              <span className="panel-caption">Знакомьтесь с коллегами</span>
            </div>

            <EmployeeFilters
              search={filters.search}
              department={filters.department}
              departments={data.departments}
              onSearchChange={handleSearchChange}
              onDepartmentChange={handleDepartmentChange}
              onReset={handleResetFilters}
            />

            {errorMessage ? (
              <div className="empty-state" role="alert">
                <div className="small-icon">
                  <Icon name="search" />
                </div>

                <h3>Не удалось загрузить список</h3>
                <p>{errorMessage}</p>

                <button className="button secondary" onClick={refreshEmployees}>
                  Повторить попытку
                </button>
              </div>
            ) : (
              <EmployeeTable
                employees={data.employees}
                isLoading={isLoading}
                hasFilters={hasFilters}
                onResetFilters={handleResetFilters}
                onAddEmployee={() => setEmployeeDialogOpen(true)}
              />
            )}

            <div className="table-footer">
              <span aria-live="polite">{getListSummary()}</span>
              <span>Все коллеги — в одном месте</span>
            </div>
          </section>

          <footer className="page-footer">Команда начинается со знакомства.</footer>
        </main>
      </div>

      {notification && (
        <Notification message={notification} onDismiss={handleDismissNotification} />
      )}

      {isEmployeeDialogOpen && (
        <EmployeeDialog
          departments={data.departments}
          onClose={() => setEmployeeDialogOpen(false)}
          onCreated={handleEmployeeCreated}
          onSessionExpired={onSessionExpired}
        />
      )}
    </div>
  );
}
