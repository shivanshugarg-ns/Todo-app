import logging
import time
import uuid
from typing import Dict, List, Optional

from app.schemas.todo import Todo, TodoCreate, TodoUpdate

logger = logging.getLogger(__name__)

todos_db: Dict[str, Todo] = {}


def create_todo(todo: TodoCreate, *, owner_id: str) -> Todo:
    todo_id = str(uuid.uuid4())
    current_time = time.time()

    new_todo = Todo(
        id=todo_id,
        owner_id=owner_id,
        title=todo.title,
        description=todo.description,
        completed=todo.completed,
        created_at=current_time,
        updated_at=current_time,
    )

    todos_db[todo_id] = new_todo
    logger.info(f"Created todo with ID: {todo_id}")

    return new_todo


def get_all_todos(*, owner_id: str) -> List[Todo]:
    return [t for t in todos_db.values() if t.owner_id == owner_id]


def get_all_todos_admin() -> List[Todo]:
    return list(todos_db.values())


def get_todo(todo_id: str, *, owner_id: str) -> Optional[Todo]:
    todo = todos_db.get(todo_id)
    if todo is None:
        return None
    if todo.owner_id != owner_id:
        return None
    return todo


def update_todo(todo_id: str, todo_update: TodoUpdate, *, owner_id: str) -> Optional[Todo]:
    existing_todo = todos_db.get(todo_id)
    if existing_todo is None:
        return None
    if existing_todo.owner_id != owner_id:
        return None

    update_data = todo_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(existing_todo, field, value)

    existing_todo.updated_at = time.time()
    logger.info(f"Updated todo with ID: {todo_id}")

    return existing_todo


def delete_todo(todo_id: str, *, owner_id: str) -> bool:
    existing_todo = todos_db.get(todo_id)
    if existing_todo is None:
        return False
    if existing_todo.owner_id != owner_id:
        return False

    del todos_db[todo_id]
    logger.info(f"Deleted todo with ID: {todo_id}")

    return True
