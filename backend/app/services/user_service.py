from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserRead
from app.services.mappers import to_user_read


class UserService:
    def __init__(self, user_repo: UserRepository):
        self.user_repo = user_repo

    def list_users(self, current_user: User) -> list[UserRead]:
        is_admin = current_user.role and current_user.role.name == "admin"
        if not is_admin:
            raise PermissionError("Admin role required")
        users = self.user_repo.list_all()
        return [to_user_read(user) for user in users]
