from app.models.user import User
from app.repositories.group_membership_repository import GroupMembershipRepository
from app.repositories.task_repository import TaskRepository
from app.repositories.user_repository import UserRepository
from app.schemas.task import TaskCreate, TaskRead, TaskUpdate
from app.services.mappers import to_task_read


class TaskService:
    def __init__(
        self,
        task_repo: TaskRepository,
        user_repo: UserRepository,
        membership_repo: GroupMembershipRepository,
    ):
        self.task_repo = task_repo
        self.user_repo = user_repo
        self.membership_repo = membership_repo

    def list_tasks(self, group_id: int, current_user: User) -> list[TaskRead]:
        self._ensure_group_member(group_id, current_user)
        tasks = self.task_repo.list_by_group(group_id)
        return [to_task_read(task) for task in tasks]

    def get_task(self, group_id: int, task_id: int, current_user: User) -> TaskRead:
        self._ensure_group_member(group_id, current_user)
        task = self.task_repo.get_by_id_and_group(task_id, group_id)
        if task is None:
            raise LookupError("Task not found")
        return to_task_read(task)

    def create_task(self, group_id: int, payload: TaskCreate, current_user: User) -> TaskRead:
        self._ensure_group_member(group_id, current_user)
        assignee_id = payload.assignee_id or current_user.id

        assignee_user = self.user_repo.get_by_id(assignee_id)
        if assignee_user is None:
            raise LookupError("Assignee user not found")
        self._ensure_member_by_id(group_id, assignee_id)

        task = self.task_repo.create(
            group_id=group_id,
            title=payload.title,
            description=payload.description,
            status=payload.status,
            priority=payload.priority,
            task_type=payload.task_type,
            estimated_hours=payload.estimated_hours,
            labels=payload.labels,
            start_date=payload.start_date,
            due_date=payload.due_date,
            creator_id=current_user.id,
            assignee_id=assignee_id,
        )
        return to_task_read(task)

    def update_task(self, group_id: int, task_id: int, payload: TaskUpdate, current_user: User) -> TaskRead:
        self._ensure_group_member(group_id, current_user)
        task = self.task_repo.get_by_id_and_group(task_id, group_id)
        if task is None:
            raise LookupError("Task not found")
        if not self._can_manage_task(task, current_user):
            raise PermissionError("Access denied")

        changes = payload.model_dump(exclude_unset=True)
        if "assignee_id" in changes and changes["assignee_id"] is not None:
            self._ensure_member_by_id(group_id, changes["assignee_id"])
        updated = self.task_repo.update(task, **changes)
        return to_task_read(updated)

    def delete_task(self, group_id: int, task_id: int, current_user: User) -> None:
        self._ensure_group_member(group_id, current_user)
        task = self.task_repo.get_by_id_and_group(task_id, group_id)
        if task is None:
            raise LookupError("Task not found")
        if not self._can_manage_task(task, current_user):
            raise PermissionError("Access denied")
        self.task_repo.delete(task)

    def _ensure_group_member(self, group_id: int, current_user: User):
        membership = self.membership_repo.get_membership(group_id, current_user.id)
        if membership is None:
            raise PermissionError("You are not a member of this group")
        return membership

    def _ensure_member_by_id(self, group_id: int, user_id: int) -> None:
        membership = self.membership_repo.get_membership(group_id, user_id)
        if membership is None:
            raise LookupError("Assignee is not a member of this group")

    def _can_manage_task(self, task, current_user: User) -> bool:
        is_system_admin = bool(current_user.role and current_user.role.name == "admin")
        membership = self.membership_repo.get_membership(task.group_id, current_user.id)
        is_group_admin = bool(membership and membership.membership_role == "admin")
        is_creator = task.creator_id == current_user.id
        is_assignee = task.assignee_id == current_user.id
        return is_system_admin or is_group_admin or is_creator or is_assignee
