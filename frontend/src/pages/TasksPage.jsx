import { useEffect, useMemo, useState } from "react";
import TaskForm from "../components/TaskForm";
import { useAuth } from "../context/AuthContext";
import { groupService } from "../services/groupService";
import { taskService } from "../services/taskService";
import { toApiErrorMessage } from "../utils/apiError";

const statusLabel = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done"
};

const GROUP_STORAGE_KEY = "tf_group_id";

const dayNames = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

function getMonthBounds(date) {
  return {
    year: date.getFullYear(),
    month: date.getMonth()
  };
}

function toLocalDate(dateLike) {
  const parsed = new Date(dateLike);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const TasksPage = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [groups, setGroups] = useState([]);
  const [members, setMembers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [incomingInvites, setIncomingInvites] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("list");
  const [monthCursor, setMonthCursor] = useState(() => new Date());

  const [newGroupForm, setNewGroupForm] = useState({ name: "", description: "" });
  const [joinCode, setJoinCode] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const groupStorageKey = useMemo(
    () => `${GROUP_STORAGE_KEY}_${user?.id || user?.email || "anon"}`,
    [user?.id, user?.email]
  );

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) || null,
    [tasks, selectedTaskId]
  );

  const selectedGroup = useMemo(
    () => groups.find((group) => String(group.id) === String(selectedGroupId)) || null,
    [groups, selectedGroupId]
  );

  const isGroupAdmin = selectedGroup?.membership_role === "admin";
  const isEditingMode = Boolean(editingTask);

  const monthTasksMap = useMemo(() => {
    const map = new Map();
    const { year, month } = getMonthBounds(monthCursor);
    tasks.forEach((task) => {
      if (!task.due_date) return;
      const d = toLocalDate(task.due_date);
      if (!d || d.getFullYear() !== year || d.getMonth() !== month) return;
      const key = d.getDate();
      const list = map.get(key) || [];
      list.push(task);
      map.set(key, list);
    });
    return map;
  }, [tasks, monthCursor]);

  const monthMeta = useMemo(() => {
    const { year, month } = getMonthBounds(monthCursor);
    const first = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0).getDate();
    const startShift = (first.getDay() + 6) % 7;
    return { year, month, lastDay, startShift };
  }, [monthCursor]);

  const calendarCells = useMemo(() => {
    const cells = [];
    for (let i = 0; i < monthMeta.startShift; i += 1) {
      cells.push({ type: "empty", key: `empty-${i}` });
    }
    for (let day = 1; day <= monthMeta.lastDay; day += 1) {
      cells.push({ type: "day", day, key: `day-${day}`, tasks: monthTasksMap.get(day) || [] });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ type: "empty", key: `tail-${cells.length}` });
    }
    return cells;
  }, [monthMeta, monthTasksMap]);

  const loadGroups = async () => {
    const data = await groupService.list();
    setGroups(data);

    if (data.length === 0) {
      setSelectedGroupId(null);
      localStorage.removeItem(groupStorageKey);
      return null;
    }

    const selectedExists = data.some((group) => String(group.id) === String(selectedGroupId));
    const nextGroupId = selectedExists ? String(selectedGroupId) : String(data[0].id);
    setSelectedGroupId(nextGroupId);
    localStorage.setItem(groupStorageKey, nextGroupId);
    return nextGroupId;
  };

  const loadIncomingInvites = async () => {
    const data = await groupService.listMyInvites();
    setIncomingInvites(data);
  };

  const loadWorkspaceData = async (groupId) => {
    if (!groupId) {
      setTasks([]);
      setMembers([]);
      setInvites([]);
      setSelectedTaskId(null);
      setLoading(false);
      return;
    }

    if (groups.length > 0 && !groups.some((group) => String(group.id) === String(groupId))) {
      setTasks([]);
      setMembers([]);
      setInvites([]);
      setSelectedTaskId(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [tasksData, membersData] = await Promise.all([
        taskService.list(groupId),
        groupService.listMembers(groupId)
      ]);
      setTasks(tasksData);
      setMembers(membersData);

      if (tasksData.length > 0 && !tasksData.some((task) => task.id === selectedTaskId)) {
        setSelectedTaskId(tasksData[0].id);
      }
      if (tasksData.length === 0) {
        setSelectedTaskId(null);
      }

      const group = groups.find((item) => String(item.id) === String(groupId));
      if (group?.membership_role === "admin") {
        const invitesData = await groupService.listInvites(groupId);
        setInvites(invitesData);
      } else {
        setInvites([]);
      }
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося завантажити дані простору."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedGroupId = localStorage.getItem(groupStorageKey);
    setSelectedGroupId(savedGroupId);
  }, [groupStorageKey]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      try {
        await Promise.all([loadGroups(), loadIncomingInvites()]);
      } catch (apiError) {
        setError(toApiErrorMessage(apiError, "Не вдалося завантажити список груп."));
        setLoading(false);
      }
    })();
  }, [user?.id, user?.email]);

  useEffect(() => {
    if (!selectedGroupId) return;
    localStorage.setItem(groupStorageKey, String(selectedGroupId));
  }, [selectedGroupId, groupStorageKey]);

  useEffect(() => {
    setEditingTask(null);
  }, [selectedGroupId]);

  useEffect(() => {
    if (!selectedGroupId) {
      setTasks([]);
      setMembers([]);
      setInvites([]);
      setSelectedTaskId(null);
      setLoading(false);
      return;
    }
    const selectedExists = groups.some((group) => String(group.id) === String(selectedGroupId));
    if (!selectedExists) {
      return;
    }
    loadWorkspaceData(selectedGroupId);
  }, [selectedGroupId, groups]);

  const reloadEverything = async () => {
    try {
      const [nextGroupId] = await Promise.all([loadGroups(), loadIncomingInvites()]);
      await loadWorkspaceData(nextGroupId);
    } catch {
      // handled by load functions
    }
  };

  const onCreateGroup = async (event) => {
    event.preventDefault();
    if (!newGroupForm.name.trim()) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const created = await groupService.create(newGroupForm);
      setNewGroupForm({ name: "", description: "" });
      await loadGroups();
      setSelectedGroupId(String(created.id));
      setMessage("Групу створено.");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося створити групу."));
    } finally {
      setSaving(false);
    }
  };

  const onJoinByCode = async (event) => {
    event.preventDefault();
    if (!joinCode.trim()) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const joined = await groupService.joinByCode({ invite_code: joinCode.trim().toUpperCase() });
      setJoinCode("");
      await loadGroups();
      setSelectedGroupId(String(joined.id));
      setMessage("Ти успішно приєднався до групи.");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося приєднатися до групи."));
    } finally {
      setSaving(false);
    }
  };

  const onCreateInvite = async (event) => {
    event.preventDefault();
    if (!selectedGroupId || !inviteEmail.trim()) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await groupService.createEmailInvite(selectedGroupId, { email: inviteEmail.trim() });
      setInviteEmail("");
      const data = await groupService.listInvites(selectedGroupId);
      setInvites(data);
      await loadIncomingInvites();
      setMessage("Інвайт створено.");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося створити інвайт."));
    } finally {
      setSaving(false);
    }
  };

  const onRespondInvite = async (inviteId, decision) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await groupService.respondToInvite(inviteId, decision);
      await loadIncomingInvites();
      await loadGroups();
      if (decision === "accept" && response?.id) {
        setSelectedGroupId(String(response.id));
        setMessage("Запрошення прийнято.");
      } else {
        setMessage("Запрошення відхилено.");
      }
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Не вдалося обробити запрошення."));
    } finally {
      setSaving(false);
    }
  };

  const onCreate = async (payload) => {
    if (!selectedGroupId) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const created = await taskService.create(selectedGroupId, payload);
      setTasks((prev) => [created, ...prev]);
      setSelectedTaskId(created.id);
      setMessage("Задачу створено.");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Помилка створення задачі."));
    } finally {
      setSaving(false);
    }
  };

  const onUpdate = async (payload) => {
    if (!editingTask || !selectedGroupId) {
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const updated = await taskService.update(selectedGroupId, editingTask.id, payload);
      setTasks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setEditingTask(null);
      setSelectedTaskId(updated.id);
      setMessage("Задачу оновлено.");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Помилка оновлення задачі."));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (taskId) => {
    if (!selectedGroupId) return;
    const confirmed = window.confirm("Ви впевнені, що хочете видалити задачу?");
    if (!confirmed) {
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await taskService.remove(selectedGroupId, taskId);
      setTasks((prev) => prev.filter((item) => item.id !== taskId));
      if (editingTask?.id === taskId) {
        setEditingTask(null);
      }
      setSelectedTaskId(null);
      setMessage("Задачу видалено.");
    } catch (apiError) {
      setError(toApiErrorMessage(apiError, "Помилка видалення задачі."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="workspace-layout">
      <aside className="group-sidebar card">
        <h3>Мої групи</h3>
        <div className="group-list">
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              className={`group-switch ${String(group.id) === String(selectedGroupId) ? "active" : ""}`}
              onClick={() => setSelectedGroupId(String(group.id))}
            >
              <span>{group.name}</span>
              <small>{group.membership_role}</small>
            </button>
          ))}
        </div>

        <form className="sidebar-form" onSubmit={onCreateGroup}>
          <h4>Створити групу</h4>
          <input
            placeholder="Назва"
            value={newGroupForm.name}
            onChange={(event) => setNewGroupForm((prev) => ({ ...prev, name: event.target.value }))}
          />
          <input
            placeholder="Опис"
            value={newGroupForm.description}
            onChange={(event) => setNewGroupForm((prev) => ({ ...prev, description: event.target.value }))}
          />
          <button className="btn btn-solid" type="submit" disabled={saving}>
            Створити
          </button>
        </form>

        <form className="sidebar-form" onSubmit={onJoinByCode}>
          <h4>Приєднатись по коду</h4>
          <input placeholder="Код групи" value={joinCode} onChange={(event) => setJoinCode(event.target.value)} />
          <button className="btn btn-ghost" type="submit" disabled={saving}>
            Приєднатись
          </button>
        </form>

      </aside>

      <div className="workspace-main">
        <div className="card workspace-overview">
          <div className="card-title-row">
            <div>
              <h2>{selectedGroup ? selectedGroup.name : "Робочий простір"}</h2>
              {selectedGroup ? (
                <p className="subtle">
                  Група: {selectedGroup.description || "Без опису"} | Invite code: {selectedGroup.invite_code}
                </p>
              ) : (
                <p className="subtle">Створи групу або приєднайся до існуючої.</p>
              )}
            </div>
            <div className="row-actions">
              <button className="btn btn-ghost" onClick={reloadEverything} type="button">
                Оновити
              </button>
              <button
                className={`btn ${viewMode === "list" ? "btn-solid" : "btn-ghost"}`}
                type="button"
                onClick={() => setViewMode("list")}
              >
                Список
              </button>
              <button
                className={`btn ${viewMode === "calendar" ? "btn-solid" : "btn-ghost"}`}
                type="button"
                onClick={() => setViewMode("calendar")}
              >
                Календар
              </button>
            </div>
          </div>
          {message ? <p className="success">{message}</p> : null}
          {error ? <p className="error">{error}</p> : null}
          {loading ? <p className="subtle">Завантаження...</p> : null}
        </div>

        {incomingInvites.length > 0 ? (
          <div className="card incoming-invites-panel">
            <h3>Запрошення в групи</h3>
            <div className="invite-list">
              {incomingInvites.map((invite) => (
                <div key={invite.id} className="invite-item">
                  <div>
                    <strong>{invite.group_name}</strong>
                    <p className="subtle">
                      Запросив: {invite.from_user_name || invite.from_user_id} ({invite.email})
                    </p>
                  </div>
                  <div className="row-actions">
                    <button
                      className="btn btn-solid"
                      type="button"
                      disabled={saving}
                      onClick={() => onRespondInvite(invite.id, "accept")}
                    >
                      ✓
                    </button>
                    <button
                      className="btn btn-danger"
                      type="button"
                      disabled={saving}
                      onClick={() => onRespondInvite(invite.id, "decline")}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {selectedGroup && isGroupAdmin ? (
          <div className="card invites-panel">
            <h3>Запрошення в групу</h3>
            <form className="inline-form" onSubmit={onCreateInvite}>
              <input
                type="email"
                placeholder="Email користувача"
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
              <button className="btn btn-solid" type="submit" disabled={saving}>
                Створити інвайт
              </button>
            </form>
            {invites.length === 0 ? <p className="subtle">Поки інвайтів немає.</p> : null}
            <div className="invite-list">
              {invites.map((invite) => (
                <div key={invite.id} className="invite-item">
                  <div>
                    <strong>{invite.email}</strong>
                    <p className="subtle">Надіслано: {new Date(invite.created_at).toLocaleString("uk-UA")}</p>
                  </div>
                  <span>{invite.accepted_at ? "Прийнято" : "Очікує"}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {selectedGroup ? (
          <div className="page-grid workspace-content-grid">
            <div className="left-column">
              <TaskForm
                initialValue={editingTask || undefined}
                members={members}
                submitLabel={
                  saving ? (isEditingMode ? "Оновлення..." : "Збереження...") : isEditingMode ? "Оновити задачу" : "Створити задачу"
                }
                onSubmit={isEditingMode ? onUpdate : onCreate}
                onCancel={isEditingMode ? () => setEditingTask(null) : undefined}
              />
            </div>

            <div className="right-column">
              {viewMode === "list" ? (
                <div className="card tasks-panel">
                  <h3>Список задач</h3>
                  {!loading && tasks.length === 0 ? <p className="subtle">Поки що задач у групі немає.</p> : null}
                  <div className="task-list">
                    {tasks.map((task) => (
                      <article
                        key={task.id}
                        className={`task-item ${task.id === selectedTaskId ? "active" : ""}`}
                        onClick={() => setSelectedTaskId(task.id)}
                      >
                        <div className="task-main">
                          <h4>{task.title}</h4>
                          <p className="task-meta">
                            {statusLabel[task.status]} | {task.task_type} | {task.estimated_hours || "-"}h
                          </p>
                        </div>
                        <div className="task-actions">
                          <button
                            className="btn btn-ghost"
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setEditingTask(task);
                            }}
                          >
                            Редагувати
                          </button>
                          <button
                            className="btn btn-danger"
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onDelete(task.id);
                            }}
                          >
                            Видалити
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="card calendar-panel">
                  <div className="card-title-row">
                    <h3>
                      Календар задач ({monthMeta.month + 1}/{monthMeta.year})
                    </h3>
                    <div className="row-actions">
                      <button
                        className="btn btn-ghost"
                        type="button"
                        onClick={() => setMonthCursor(new Date(monthMeta.year, monthMeta.month - 1, 1))}
                      >
                        Попередній
                      </button>
                      <button
                        className="btn btn-ghost"
                        type="button"
                        onClick={() => setMonthCursor(new Date(monthMeta.year, monthMeta.month + 1, 1))}
                      >
                        Наступний
                      </button>
                    </div>
                  </div>
                  <div className="calendar-grid">
                    {dayNames.map((dayName) => (
                      <div key={dayName} className="calendar-head">
                        {dayName}
                      </div>
                    ))}
                    {calendarCells.map((cell) =>
                      cell.type === "empty" ? (
                        <div key={cell.key} className="calendar-cell empty" />
                      ) : (
                        <div key={cell.key} className="calendar-cell">
                          <div className="calendar-day">{cell.day}</div>
                          <div className="calendar-tasks">
                            {cell.tasks.slice(0, 3).map((task) => (
                              <button
                                key={task.id}
                                className="calendar-task"
                                type="button"
                                onClick={() => {
                                  setSelectedTaskId(task.id);
                                  setViewMode("list");
                                }}
                              >
                                {task.title}
                              </button>
                            ))}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              <div className="card details-panel">
                <h3>Деталі задачі</h3>
                {selectedTask ? (
                  <div className="details-grid">
                    <div className="details-row">
                      <span className="details-label">Назва</span>
                      <span>{selectedTask.title || "-"}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Опис</span>
                      <span>{selectedTask.description || "-"}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Статус</span>
                      <span>{statusLabel[selectedTask.status]}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Тип</span>
                      <span>{selectedTask.task_type}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Пріоритет</span>
                      <span>{selectedTask.priority}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Оцінка</span>
                      <span>{selectedTask.estimated_hours || "-"} год.</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Ярлики</span>
                      <span>{selectedTask.labels || "-"}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Автор</span>
                      <span>{selectedTask.creator_name || selectedTask.creator_id}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Виконавець</span>
                      <span>{selectedTask.assignee_name || "Не призначено"}</span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Початок</span>
                      <span>
                        {selectedTask.start_date
                          ? new Date(selectedTask.start_date).toLocaleDateString("uk-UA")
                          : "-"}
                      </span>
                    </div>
                    <div className="details-row">
                      <span className="details-label">Дедлайн</span>
                      <span>
                        {selectedTask.due_date ? new Date(selectedTask.due_date).toLocaleDateString("uk-UA") : "-"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="subtle">Обери задачу у списку, щоб побачити деталі.</p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};

export default TasksPage;
