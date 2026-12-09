import { Icon } from './Icon';

interface EmployeeFiltersProps {
  search: string;
  department: string;
  departments: string[];
  onSearchChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onReset: () => void;
}

export function EmployeeFilters({
  search,
  department,
  departments,
  onSearchChange,
  onDepartmentChange,
  onReset,
}: EmployeeFiltersProps) {
  return (
    <div className="filters">
      <div className="search-input">
        <Icon name="search" size={19} />
        <input
          aria-label="Поиск по ФИО"
          placeholder="Поиск по имени или фамилии…"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          maxLength={150}
        />
        {search && (
          <button
            className="icon-button"
            aria-label="Очистить поиск"
            onClick={() => onSearchChange('')}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      <select
        aria-label="Фильтр по отделу"
        value={department}
        onChange={(event) => onDepartmentChange(event.target.value)}
      >
        <option value="">Все отделы</option>
        {departments.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      {(search || department) && (
        <button className="reset-filters" onClick={onReset}>
          Сбросить
        </button>
      )}
    </div>
  );
}
