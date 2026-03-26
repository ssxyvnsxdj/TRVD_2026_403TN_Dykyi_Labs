from pydantic import BaseModel

from app.schemas.user import UserRead


class TokenPayload(BaseModel):
    sub: str
    role: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserRead
