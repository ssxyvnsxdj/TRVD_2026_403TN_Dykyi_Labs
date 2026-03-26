from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

TaskStatus = Literal["todo", "in_progress", "done"]
TaskType = Literal["general", "feature", "bug", "research", "study"]


class TaskBase(BaseModel):
    title: str = Field(min_length=3, max_length=255)
    description: str = Field(default="", max_length=4000)
    status: TaskStatus = "todo"
    priority: int = Field(default=1, ge=1, le=5)
    task_type: TaskType = "general"
    estimated_hours: int | None = Field(default=None, ge=1, le=200)
    labels: str = Field(default="", max_length=255)
    start_date: datetime | None = None
    due_date: datetime | None = None


class TaskCreate(TaskBase):
    assignee_id: int | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    status: TaskStatus | None = None
    priority: int | None = Field(default=None, ge=1, le=5)
    task_type: TaskType | None = None
    estimated_hours: int | None = Field(default=None, ge=1, le=200)
    labels: str | None = Field(default=None, max_length=255)
    start_date: datetime | None = None
    due_date: datetime | None = None
    assignee_id: int | None = None


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    group_id: int
    title: str
    description: str
    status: TaskStatus
    priority: int
    task_type: TaskType
    estimated_hours: int | None
    labels: str
    start_date: datetime | None
    due_date: datetime | None
    creator_id: int
    creator_name: str | None
    assignee_id: int | None
    assignee_name: str | None
    created_at: datetime
    updated_at: datetime
