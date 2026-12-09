import { Icon } from './Icon';

interface TeamOverviewProps {
  total: number;
  departmentCount: number;
  isLoading: boolean;
}

export function TeamOverview({ total, departmentCount, isLoading }: TeamOverviewProps) {
  return (
    <section className="stats" aria-label="Обзор команды">
      <div className="stat-card">
        <div>
          <span>Всего сотрудников</span>
          <strong>{isLoading && !total ? '—' : total}</strong>
        </div>

        <span className="stat-icon purple">
          <Icon name="people" size={23} />
        </span>
      </div>

      <div className="stat-card">
        <div>
          <span>Отделов в команде</span>
          <strong>{isLoading && !total ? '—' : departmentCount}</strong>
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
  );
}
