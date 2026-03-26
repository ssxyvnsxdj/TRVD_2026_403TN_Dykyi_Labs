import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AppHeader = () => {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="app-header">
      <div className="brand">TaskFlow Campus</div>
      <nav className="nav-links">
        <NavLink to="/tasks">Задачі</NavLink>
        {isAdmin ? <NavLink to="/admin">Адмін-панель</NavLink> : null}
      </nav>
      <div className="header-actions">
        {isAuthenticated ? (
          <>
            <span className="username">{user?.full_name}</span>
            <button className="btn btn-ghost" onClick={onLogout}>
              Вихід
            </button>
          </>
        ) : (
          <>
            <NavLink className="btn btn-ghost" to="/login">
              Вхід
            </NavLink>
            <NavLink className="btn btn-solid" to="/register">
              Реєстрація
            </NavLink>
          </>
        )}
      </div>
    </header>
  );
};

export default AppHeader;
