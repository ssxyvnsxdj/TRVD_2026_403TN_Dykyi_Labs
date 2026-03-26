from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.task import Task


class TaskRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, task_id: int) -> Task | None:
        stmt = (
            select(Task)
            .options(joinedload(Task.creator), joinedload(Task.assignee))
            .where(Task.id == task_id)
        )
        return self.db.scalar(stmt)

    def get_by_id_and_group(self, task_id: int, group_id: int) -> Task | None:
        stmt = (
            select(Task)
            .options(joinedload(Task.creator), joinedload(Task.assignee))
            .where(Task.id == task_id, Task.group_id == group_id)
        )
        return self.db.scalar(stmt)

    def list_all(self) -> list[Task]:
        stmt = select(Task).options(joinedload(Task.creator), joinedload(Task.assignee)).order_by(Task.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def list_by_group(self, group_id: int) -> list[Task]:
        stmt = (
            select(Task)
            .options(joinedload(Task.creator), joinedload(Task.assignee))
            .where(Task.group_id == group_id)
            .order_by(Task.created_at.desc())
        )
        return list(self.db.scalars(stmt).all())

    def create(
        self,
        group_id: int,
        title: str,
        description: str,
        status: str,
        priority: int,
        task_type: str,
        estimated_hours: int | None,
        labels: str,
        start_date,
        due_date,
        creator_id: int,
        assignee_id: int | None,
    ) -> Task:
        task = Task(
            group_id=group_id,
            title=title,
            description=description,
            status=status,
            priority=priority,
            task_type=task_type,
            estimated_hours=estimated_hours,
            labels=labels,
            start_date=start_date,
            due_date=due_date,
            creator_id=creator_id,
            assignee_id=assignee_id,
        )
        self.db.add(task)
        self.db.commit()
        return self.get_by_id(task.id)

    def update(self, task: Task, **changes) -> Task:
        for key, value in changes.items():
            setattr(task, key, value)
        self.db.add(task)
        self.db.commit()
        return self.get_by_id(task.id)

    def delete(self, task: Task) -> None:
        self.db.delete(task)
        self.db.commit()
