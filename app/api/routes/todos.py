from typing import List

from fastapi import APIRouter, Depends, HTTPException

from app.dependencies.auth import get_current_verified_user
from app.schemas.todo import Todo, TodoCreate, TodoUpdate
from app.schemas.user import User
from app.storage.todos import (
    create_todo as create_todo_in_store,
    delete_todo as delete_todo_in_store,
    get_all_todos as get_all_todos_in_store,
    get_todo as get_todo_in_store,
    update_todo as update_todo_in_store,
)

router = APIRouter(prefix="/todos", tags=["todos"])


@router.post("/", response_model=Todo, status_code=201)
async def create_todo(todo: TodoCreate, user: User = Depends(get_current_verified_user)):
    """
    Create a new todo item.
    """
    return create_todo_in_store(todo, owner_id=user.id)


@router.get("/", response_model=List[Todo])
async def get_all_todos(user: User = Depends(get_current_verified_user)):
    """
    Retrieve all todos.
    """
    return get_all_todos_in_store(owner_id=user.id)


@router.get("/{todo_id}", response_model=Todo)
async def get_todo(todo_id: str, user: User = Depends(get_current_verified_user)):
    """
    Retrieve a specific todo by ID.
    """
    todo = get_todo_in_store(todo_id, owner_id=user.id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    return todo


@router.put("/{todo_id}", response_model=Todo)
async def update_todo(todo_id: str, todo_update: TodoUpdate, user: User = Depends(get_current_verified_user)):
    """
    Update an existing todo.
    """
    todo = update_todo_in_store(todo_id, todo_update, owner_id=user.id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    return todo


@router.delete("/{todo_id}", status_code=204)
async def delete_todo(todo_id: str, user: User = Depends(get_current_verified_user)):
    """
    Delete a todo item.
    """
    deleted = delete_todo_in_store(todo_id, owner_id=user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Todo not found")
