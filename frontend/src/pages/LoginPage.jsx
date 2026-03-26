import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import { toApiErrorMessage } from "../utils/apiError";

const LoginPage = () => {
  const navigate = useNavigate();
  const { persistAuth } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (form.password.length < 8) {
      setError("Пароль повинен містити щонайменше 8 символів.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const authData = await authService.login(form);
      persistAuth(authData);
      navigate("/tasks");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося виконати вхід."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="centered-page">
      <form className="card auth-card" onSubmit={onSubmit}>
        <h2>Вхід</h2>
        <p className="subtle">Увійдіть в систему для доступу до задач.</p>
        {error ? <p className="error">{error}</p> : null}
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={onChange} required />
        </label>
        <label>
          Пароль
          <input type="password" name="password" value={form.password} onChange={onChange} required />
        </label>
        <button className="btn btn-solid" type="submit" disabled={loading}>
          {loading ? "Вхід..." : "Увійти"}
        </button>
        <p className="subtle">
          Немає акаунту? <Link to="/register">Створити акаунт</Link>
        </p>
      </form>
    </section>
  );
};

export default LoginPage;
