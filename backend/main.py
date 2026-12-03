from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, Depends, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from database import engine, Base, SessionLocal
import models
from routing import automatic_assignment

app = FastAPI(
    title="Task Routing Platform",
    description="Automatic Task Assignment Management System",
    version="1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)


# Database connection
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Request models
class ContributorCreate(BaseModel):
    name: str
    expertise: str


class TaskCreate(BaseModel):
    title: str
    description: str = ""
    priority: str = "Medium"
    required_expertise: str


class ManualAssignment(BaseModel):
    contributor_id: int


# Home
@app.get("/")
def home():
    return {
        "message": "Task Routing Platform is running!"
    }


# Get contributors
@app.get("/contributors")
def get_contributors(db: Session = Depends(get_db)):
    return db.query(models.Contributor).all()


# Add contributor
@app.post("/contributors")
def add_contributor(
    contributor: ContributorCreate,
    db: Session = Depends(get_db)
):
    new_contributor = models.Contributor(
        name=contributor.name,
        expertise=contributor.expertise
    )

    db.add(new_contributor)
    db.commit()
    db.refresh(new_contributor)

    return new_contributor


# Get tasks
@app.get("/tasks")
def get_tasks(db: Session = Depends(get_db)):
    return db.query(models.Task).all()


# Create task and start automatic routing
@app.post("/tasks")
def add_task(
    task: TaskCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    new_task = models.Task(
        title=task.title,
        description=task.description,
        priority=task.priority,
        required_expertise=task.required_expertise,
        status="Pending"
    )

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    background_tasks.add_task(
        automatic_assignment,
        new_task.id
    )

    return {
        "message": "Task created. Automatic assignment started.",
        "task_id": new_task.id,
        "status": new_task.status
    }


# Manual assignment
@app.put("/tasks/{task_id}/assign")
def manually_assign_task(
    task_id: int,
    assignment: ManualAssignment,
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(
        models.Task.id == task_id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    contributor = db.query(models.Contributor).filter(
        models.Contributor.id == assignment.contributor_id
    ).first()

    if not contributor:
        raise HTTPException(
            status_code=404,
            detail="Contributor not found"
        )

    task.assignee_id = contributor.id
    task.status = "Manually Assigned"

    # Save manual assignment history
    history = models.AssignmentHistory(
        task_id=task.id,
        contributor_id=contributor.id,
        assignment_type="Manual"
    )

    db.add(history)
    db.commit()
    db.refresh(task)

    return {
        "message": "Task manually assigned successfully",
        "task_id": task.id,
        "contributor": contributor.name,
        "status": task.status
    }


# Recover unresolved task
@app.post("/tasks/{task_id}/recover")
def recover_task(
    task_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(
        models.Task.id == task_id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    if task.status != "Routing Unresolved":
        raise HTTPException(
            status_code=400,
            detail="Only unresolved tasks can be recovered"
        )

    task.status = "Pending"
    task.assignee_id = None

    db.commit()

    background_tasks.add_task(
        automatic_assignment,
        task_id
    )

    return {
        "message": "Task recovery started",
        "task_id": task_id,
        "status": "Pending"
    }


# Get assignment history
@app.get("/tasks/{task_id}/history")
def get_assignment_history(
    task_id: int,
    db: Session = Depends(get_db)
):
    task = db.query(models.Task).filter(
        models.Task.id == task_id
    ).first()

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    history_records = db.query(
        models.AssignmentHistory
    ).filter(
        models.AssignmentHistory.task_id == task_id
    ).order_by(
        models.AssignmentHistory.assigned_at
    ).all()

    return [
        {
            "history_id": record.id,
            "task_id": record.task_id,
            "contributor_id": record.contributor_id,
            "contributor_name": record.contributor.name,
            "assignment_type": record.assignment_type,
            "assigned_at": record.assigned_at
        }
        for record in history_records
    ]
