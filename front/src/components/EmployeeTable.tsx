import type { Employee } from '../types';
import { Icon } from './Icon';

interface EmployeeTableProps {
  employees: Employee[];
  isLoading: boolean;
  hasFilters: boolean;
  onResetFilters: () => void;
  onAddEmployee: () => void;
}

function getInitials(fullName: string): string {
  const nameParts = fullName.trim().split(/\s+/);

  return nameParts
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function getDepartmentColor(department: string): string {
  const colors = ['purple', 'green', 'peach', 'blue'];
  let colorIndex = 0;

  for (const letter of department) {
    colorIndex += letter.charCodeAt(0);
  }

  return colors[colorIndex % colors.length];
}

function EmployeeRow({ employee }: { employee: Employee }) {
  const departmentColor = getDepartmentColor(employee.department);

  return (
    <tr>
      <td>
        <div className="employee-name">
          <span className={`employee-avatar ${departmentColor}`}>
            {getInitials(employee.fullName)}
          </span>

          <strong>{employee.fullName}</strong>
        </div>
      </td>

      <td className="position-cell">{employee.position}</td>

      <td>
        <span className={`department-badge ${departmentColor}`}>
          <span />
          {employee.department}
        </span>
      </td>
    </tr>
  );
}

export function EmployeeTable({
  employees,
  isLoading,
  hasFilters,
  onResetFilters,
  onAddEmployee,
}: EmployeeTableProps) {
  function renderRows() {
    if (isLoading) {
      return (
        <tr>
          <td colSpan={3}>
            <div className="table-loading" role="status">
              <span className="spinner" />
              Загружаем сотрудников…
            </div>
          </td>
        </tr>
      );
    }

    if (employees.length > 0) {
      return employees.map((employee) => <EmployeeRow key={employee.id} employee={employee} />);
    }

    const title = hasFilters ? 'Никого не нашли' : 'Пока нет сотрудников';
    const description = hasFilters
      ? 'Попробуйте другое имя или выберите другой отдел.'
      : 'Добавьте первого коллегу в справочник.';

    return (
      <tr>
        <td colSpan={3}>
          <div className="empty-state">
            <div className="small-icon">
              <Icon name="search" />
            </div>

            <h3>{title}</h3>
            <p>{description}</p>

            {hasFilters ? (
              <button className="button secondary" onClick={onResetFilters}>
                Сбросить фильтры
              </button>
            ) : (
              <button className="button primary" onClick={onAddEmployee}>
                Добавить сотрудника
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  }

  return (
    <div className="table-scroll" aria-busy={isLoading}>
      <table>
        <thead>
          <tr>
            <th scope="col">Сотрудник</th>
            <th scope="col">Должность</th>
            <th scope="col">Отдел</th>
          </tr>
        </thead>

        <tbody>{renderRows()}</tbody>
      </table>
    </div>
  );
}
