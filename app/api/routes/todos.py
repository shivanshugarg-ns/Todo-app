from typing import List

from fastapi import APIRouter, HTTPException

from app.schemas.todo import Todo, TodoCreate, TodoUpdate
from app.storage.todos import (
    create_todo as create_todo_in_store,
    delete_todo as delete_todo_in_store,
    get_all_todos as get_all_todos_in_store,
    get_todo as get_todo_in_store,
    update_todo as update_todo_in_store,
)

router = APIRouter(prefix="/todos", tags=["todos"])


@router.post("/", response_model=Todo, status_code=201)
async def create_todo(todo: TodoCreate):
    """
    Create a new todo item.
    """
    return create_todo_in_store(todo)


@router.get("/", response_model=List[Todo])
async def get_all_todos():
    """
    Retrieve all todos.
    """
    return get_all_todos_in_store()


@router.get("/{todo_id}", response_model=Todo)
async def get_todo(todo_id: str):
    """
    Retrieve a specific todo by ID.
    """
    todo = get_todo_in_store(todo_id)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    return todo


@router.put("/{todo_id}", response_model=Todo)
async def update_todo(todo_id: str, todo_update: TodoUpdate):
    """
    Update an existing todo.
    """
    todo = update_todo_in_store(todo_id, todo_update)
    if todo is None:
        raise HTTPException(status_code=404, detail="Todo not found")

    return todo


@router.delete("/{todo_id}", status_code=204)
async def delete_todo(todo_id: str):
    """
    Delete a todo item.
    """
    deleted = delete_todo_in_store(todo_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Todo not found")
