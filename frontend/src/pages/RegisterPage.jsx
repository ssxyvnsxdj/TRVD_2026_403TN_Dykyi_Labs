import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";
import { toApiErrorMessage } from "../utils/apiError";

const RegisterPage = () => {
  const navigate = useNavigate();
  const { persistAuth } = useAuth();
  const [form, setForm] = useState({ email: "", full_name: "", password: "" });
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
      const authData = await authService.register(form);
      persistAuth(authData);
      navigate("/tasks");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося створити акаунт."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="centered-page">
      <form className="card auth-card" onSubmit={onSubmit}>
        <h2>Реєстрація</h2>
        <p className="subtle">Створіть акаунт для роботи із задачами.</p>
        {error ? <p className="error">{error}</p> : null}
        <label>
          ПІБ
          <input type="text" name="full_name" value={form.full_name} onChange={onChange} required />
        </label>
        <label>
          Email
          <input type="email" name="email" value={form.email} onChange={onChange} required />
        </label>
        <label>
          Пароль
          <input type="password" name="password" value={form.password} onChange={onChange} required />
        </label>
        <button className="btn btn-solid" type="submit" disabled={loading}>
          {loading ? "Створення..." : "Зареєструватися"}
        </button>
        <p className="subtle">
          Вже є акаунт? <Link to="/login">Увійти</Link>
        </p>
      </form>
    </section>
  );
};

export default RegisterPage;
