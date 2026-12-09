import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, errorMessage } from '../api';
import type { Directory, Employee, User } from '../types';
import { Brand, Icon } from './Icon';
import { EmployeeDialog } from './EmployeeDialog';

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
function departmentColor(name: string) {
  return ['purple', 'green', 'peach', 'blue'][
    Array.from(name).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4
  ];
}

export function DirectoryPage({
  user,
  onLogout,
  onExpired,
}: {
  user: User;
  onLogout: () => void;
  onExpired: () => void;
}) {
  const [directory, setDirectory] = useState<Directory>({
    employees: [],
    departments: [],
    total: 0,
  });
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState('');
  const reset = useCallback(() => {
    setSearch('');
    setDepartment('');
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    const timeout = window.setTimeout(
      async () => {
        try {
          const query = new URLSearchParams({ search, department });
          const data = await api<Directory>(`/employees?${query}`, { signal: controller.signal });
          if (!controller.signal.aborted) setDirectory(data);
        } catch (err) {
          if (controller.signal.aborted) return;
          if (err instanceof ApiError && err.status === 401) {
            onExpired();
            return;
          }
          setError(errorMessage(err));
        } finally {
          if (!controller.signal.aborted) setLoading(false);
        }
      },
      search ? 250 : 0,
    );
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [search, department, revision, onExpired]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function logout() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await api<void>('/auth/logout', { method: 'POST', body: '{}' });
      onLogout();
    } catch (err) {
      setLogoutError(errorMessage(err));
      setLoggingOut(false);
    }
  }
  function created(employee: Employee) {
    setAdding(false);
    reset();
    setRevision((value) => value + 1);
    setNotice(`${employee.fullName} — сотрудник добавлен`);
  }

  return (
    <div className="workspace">
      <aside className="sidebar">
        <Brand />
        <div className="sidebar-section-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
        <nav aria-label="Главная навигация">
          <a className="nav-item active" href="#employees" aria-current="page">
            <Icon name="people" />
            Сотрудники<span className="nav-count">{directory.total}</span>
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="workspace-note">
            <span className="status-dot" /> Пространство команды
            <p>
              Люди, которые делают
              <br />
              общее дело.
            </p>
          </div>
          <div className="account">
            <span className="account-avatar">{user.email[0].toUpperCase()}</span>
            <div>
              <strong>Мой аккаунт</strong>
              <span title={user.email}>{user.email}</span>
            </div>
            <button
              className="icon-button"
              type="button"
              aria-label="Выйти из аккаунта"
              title="Выйти"
              onClick={logout}
              disabled={loggingOut}
            >
              <Icon name="logout" size={19} />
            </button>
          </div>
        </div>
      </aside>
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
            <button className="button primary" onClick={() => setAdding(true)}>
              <Icon name="plus" size={18} />
              Добавить сотрудника
            </button>
          </div>
          {logoutError && (
            <p className="error-banner" role="alert">
              {logoutError}
            </p>
          )}
          <section className="stats" aria-label="Обзор команды">
            <div className="stat-card">
              <div>
                <span>Всего сотрудников</span>
                <strong>{loading && !directory.total ? '—' : directory.total}</strong>
              </div>
              <span className="stat-icon purple">
                <Icon name="people" size={23} />
              </span>
            </div>
            <div className="stat-card">
              <div>
                <span>Отделов в команде</span>
                <strong>{loading && !directory.total ? '—' : directory.departments.length}</strong>
              </div>
              <span className="stat-icon peach">
                <Icon name="building" size={23} />
              </span>
            </div>
            <div className="team-card">
              <div className="avatar-stack" aria-hidden="true">
                <i>А</i>
                <i>М</i>
                <i>Д</i>
              </div>
              <div>
                <strong>Сильнее вместе</strong>
                <p>Одна команда. Общие цели.</p>
              </div>
            </div>
          </section>
          <section className="directory-panel" aria-labelledby="list-title">
            <div className="panel-heading">
              <h2 id="list-title">
                Список сотрудников <span>{directory.total}</span>
              </h2>
              <span className="panel-caption">Знакомьтесь с коллегами</span>
            </div>
            <div className="filters">
              <div className="search-input">
                <Icon name="search" size={19} />
                <input
                  aria-label="Поиск по ФИО"
                  placeholder="Поиск по имени или фамилии…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  maxLength={150}
                />
                {search && (
                  <button
                    className="icon-button"
                    aria-label="Очистить поиск"
                    onClick={() => setSearch('')}
                  >
                    <Icon name="close" size={16} />
                  </button>
                )}
              </div>
              <select
                aria-label="Фильтр по отделу"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                <option value="">Все отделы</option>
                {directory.departments.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              {(search || department) && (
                <button className="reset-filters" onClick={reset}>
                  Сбросить
                </button>
              )}
            </div>
            {error ? (
              <div className="empty-state" role="alert">
                <div className="small-icon">
                  <Icon name="search" />
                </div>
                <h3>Не удалось загрузить список</h3>
                <p>{error}</p>
                <button
                  className="button secondary"
                  onClick={() => setRevision((value) => value + 1)}
                >
                  Повторить попытку
                </button>
              </div>
            ) : (
              <div className="table-scroll" aria-busy={loading}>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Сотрудник</th>
                      <th scope="col">Должность</th>
                      <th scope="col">Отдел</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={3}>
                          <div className="table-loading" role="status">
                            <span className="spinner" />
                            Загружаем сотрудников…
                          </div>
                        </td>
                      </tr>
                    ) : directory.employees.length ? (
                      directory.employees.map((employee) => (
                        <tr key={employee.id}>
                          <td>
                            <div className="employee-name">
                              <span
                                className={`employee-avatar ${departmentColor(employee.department)}`}
                              >
                                {initials(employee.fullName)}
                              </span>
                              <strong>{employee.fullName}</strong>
                            </div>
                          </td>
                          <td className="position-cell">{employee.position}</td>
                          <td>
                            <span
                              className={`department-badge ${departmentColor(employee.department)}`}
                            >
                              <span />
                              {employee.department}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3}>
                          <div className="empty-state">
                            <div className="small-icon">
                              <Icon name="search" />
                            </div>
                            <h3>
                              {search || department ? 'Никого не нашли' : 'Пока нет сотрудников'}
                            </h3>
                            <p>
                              {search || department
                                ? 'Попробуйте другое имя или выберите другой отдел.'
                                : 'Добавьте первого коллегу в справочник.'}
                            </p>
                            {search || department ? (
                              <button className="button secondary" onClick={reset}>
                                Сбросить фильтры
                              </button>
                            ) : (
                              <button className="button primary" onClick={() => setAdding(true)}>
                                Добавить сотрудника
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
            <div className="table-footer">
              <span aria-live="polite">
                {loading
                  ? 'Обновление списка…'
                  : error
                    ? 'Список недоступен'
                    : `Показано ${directory.employees.length} из ${directory.total}`}
              </span>
              <span>Все коллеги — в одном месте</span>
            </div>
          </section>
          <footer className="page-footer">Команда начинается со знакомства.</footer>
        </main>
      </div>
      {notice && (
        <div className="toast" role="status">
          <Icon name="check" />
          {notice}
          <button
            className="icon-button"
            aria-label="Скрыть уведомление"
            onClick={() => setNotice('')}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {adding && (
        <EmployeeDialog
          departments={directory.departments}
          onClose={() => setAdding(false)}
          onCreated={created}
          onExpired={onExpired}
        />
      )}
    </div>
  );
}
