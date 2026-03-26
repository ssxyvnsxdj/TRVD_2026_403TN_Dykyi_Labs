import { useEffect, useState } from "react";

const defaultForm = {
  title: "",
  description: "",
  status: "todo",
  priority: 1,
  task_type: "general",
  estimated_hours: "",
  labels: "",
  start_date: "",
  due_date: "",
  assignee_id: ""
};

const TaskForm = ({ initialValue, members = [], onSubmit, onCancel, submitLabel }) => {
  const [form, setForm] = useState(defaultForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialValue) {
      setForm({
        title: initialValue.title || "",
        description: initialValue.description || "",
        status: initialValue.status || "todo",
        priority: initialValue.priority || 1,
        task_type: initialValue.task_type || "general",
        estimated_hours: initialValue.estimated_hours || "",
        labels: initialValue.labels || "",
        start_date: initialValue.start_date ? initialValue.start_date.slice(0, 10) : "",
        due_date: initialValue.due_date ? initialValue.due_date.slice(0, 10) : "",
        assignee_id: initialValue.assignee_id || ""
      });
    } else {
      setForm(defaultForm);
    }
    setError("");
  }, [initialValue]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (form.title.trim().length < 3) {
      setError("Назва повинна містити щонайменше 3 символи.");
      return;
    }
    if (form.start_date && form.due_date && form.start_date > form.due_date) {
      setError("Дата початку не може бути пізніше дедлайну.");
      return;
    }
    setError("");
    await onSubmit({
      ...form,
      priority: Number(form.priority),
      estimated_hours: form.estimated_hours ? Number(form.estimated_hours) : null,
      assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
      start_date: form.start_date ? `${form.start_date}T00:00:00Z` : null,
      due_date: form.due_date ? `${form.due_date}T00:00:00Z` : null
    });
  };

  return (
    <form className="card form-card" onSubmit={handleSubmit}>
      <h3>{submitLabel}</h3>
      {error ? <p className="error">{error}</p> : null}
      <label>
        Назва
        <input name="title" value={form.title} onChange={handleChange} />
      </label>
      <label>
        Опис
        <textarea name="description" value={form.description} onChange={handleChange} rows={4} />
      </label>
      <div className="grid-two">
        <label>
          Статус
          <select name="status" value={form.status} onChange={handleChange}>
            <option value="todo">Todo</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </label>
        <label>
          Пріоритет (1-5)
          <input type="number" min="1" max="5" name="priority" value={form.priority} onChange={handleChange} />
        </label>
      </div>
      <div className="grid-two">
        <label>
          Тип задачі
          <select name="task_type" value={form.task_type} onChange={handleChange}>
            <option value="general">Звичайна</option>
            <option value="feature">Feature</option>
            <option value="bug">Bug</option>
            <option value="research">Research</option>
            <option value="study">Study</option>
          </select>
        </label>
        <label>
          Оцінка, год
          <input
            type="number"
            min="1"
            max="200"
            name="estimated_hours"
            value={form.estimated_hours}
            onChange={handleChange}
          />
        </label>
      </div>
      <label>
        Ярлики (через кому)
        <input name="labels" value={form.labels} onChange={handleChange} placeholder="frontend, urgent" />
      </label>
      <div className="grid-two">
        <label>
          Дата початку
          <input type="date" name="start_date" value={form.start_date} onChange={handleChange} />
        </label>
        <label>
          Дедлайн
          <input type="date" name="due_date" value={form.due_date} onChange={handleChange} />
        </label>
      </div>
      <label>
        Виконавець
        <select name="assignee_id" value={form.assignee_id || ""} onChange={handleChange}>
          <option value="">Я сам</option>
          {members.map((member) => (
            <option key={member.user_id} value={member.user_id}>
              {member.full_name} ({member.email})
            </option>
          ))}
        </select>
      </label>
      <div className="row-actions">
        <button className="btn btn-solid" type="submit">
          {submitLabel}
        </button>
        {onCancel ? (
          <button className="btn btn-ghost" type="button" onClick={onCancel}>
            Скасувати
          </button>
        ) : null}
      </div>
    </form>
  );
};

export default TaskForm;
