import { useEffect, useState } from "react";
import { adminService } from "../services/adminService";
import { toApiErrorMessage } from "../utils/apiError";

const AdminPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await adminService.listUsers();
      setUsers(data);
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося завантажити список користувачів."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  return (
    <section className="single-page">
      <div className="card">
        <div className="card-title-row">
          <h2>Адмін-панель: користувачі</h2>
          <button className="btn btn-ghost" onClick={loadUsers}>
            Оновити
          </button>
        </div>
        {loading ? <p className="subtle">Завантаження...</p> : null}
        {error ? <p className="error">{error}</p> : null}
        {!loading && !error ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>ПІБ</th>
                <th>Email</th>
                <th>Роль</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.full_name}</td>
                  <td>{user.email}</td>
                  <td>{user.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>
    </section>
  );
};

export default AdminPage;
