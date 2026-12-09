import { AuthPage } from './components/AuthPage';
import { DirectoryPage } from './components/DirectoryPage';
import { Brand } from './components/Icon';
import { useAuth } from './hooks/useAuth';

export function App() {
  const auth = useAuth();

  if (auth.status === 'loading') {
    return (
      <main className="app-loading">
        <Brand />

        <p role="status">
          <span className="spinner" />
          Открываем пространство…
        </p>
      </main>
    );
  }

  if (auth.status === 'error') {
    return (
      <main className="app-loading">
        <Brand />

        <p className="error-banner" role="alert">
          {auth.errorMessage}
        </p>

        <button className="button primary" onClick={auth.refreshSession}>
          Повторить попытку
        </button>
      </main>
    );
  }

  if (!auth.user) {
    return <AuthPage notice={auth.notice} onLogin={auth.handleLogin} />;
  }

  return (
    <DirectoryPage
      user={auth.user}
      isLoggingOut={auth.status === 'loggingOut'}
      logoutError={auth.errorMessage}
      onLogout={auth.handleLogout}
      onSessionExpired={auth.handleSessionExpired}
    />
  );
}
