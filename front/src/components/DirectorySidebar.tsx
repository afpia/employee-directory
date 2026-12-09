import type { User } from '../types';
import { Brand, Icon } from './Icon';

interface DirectorySidebarProps {
  user: User;
  total: number;
  isLoggingOut: boolean;
  onLogout: () => void;
}

export function DirectorySidebar({ user, total, isLoggingOut, onLogout }: DirectorySidebarProps) {
  return (
    <aside className="sidebar">
      <Brand />
      <div className="sidebar-section-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
      <nav aria-label="Главная навигация">
        <a className="nav-item active" href="#employees" aria-current="page">
          <Icon name="people" />
          Сотрудники<span className="nav-count">{total}</span>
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
            onClick={onLogout}
            disabled={isLoggingOut}
          >
            <Icon name="logout" size={19} />
          </button>
        </div>
      </div>
    </aside>
  );
}
