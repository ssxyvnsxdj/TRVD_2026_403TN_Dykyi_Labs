from app.models.task import Task
from app.models.user import User
from app.schemas.task import TaskRead
from app.schemas.user import UserRead


def to_user_read(user: User) -> UserRead:
    role_name = user.role.name if user.role else "user"
    return UserRead(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=role_name,
        created_at=user.created_at,
    )


def to_task_read(task: Task) -> TaskRead:
    return TaskRead(
        id=task.id,
        group_id=task.group_id,
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        task_type=task.task_type,
        estimated_hours=task.estimated_hours,
        labels=task.labels,
        start_date=task.start_date,
        due_date=task.due_date,
        creator_id=task.creator_id,
        creator_name=task.creator.full_name if task.creator else None,
        assignee_id=task.assignee_id,
        assignee_name=task.assignee.full_name if task.assignee else None,
        created_at=task.created_at,
        updated_at=task.updated_at,
    )
