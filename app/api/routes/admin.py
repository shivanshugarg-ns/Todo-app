from typing import List

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies.auth import require_admin
from app.schemas.todo import Todo
from app.schemas.user import User
from app.storage.todos import get_all_todos_admin
from app.storage.users import list_users, set_admin

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users", response_model=List[User])
async def admin_list_users(_: User = Depends(require_admin)):
    return list_users()


@router.post("/users/{user_id}/make-admin", response_model=User)
async def admin_make_admin(user_id: str, _: User = Depends(require_admin)):
    user = set_admin(user_id, True)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.get("/todos", response_model=List[Todo])
async def admin_list_todos(_: User = Depends(require_admin)):
    return get_all_todos_admin()
