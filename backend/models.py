
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey
)
from sqlalchemy.orm import relationship
from datetime import datetime

from database import Base


class Contributor(Base):
    __tablename__ = "contributors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    expertise = Column(String, nullable=False)

    tasks = relationship(
        "Task",
        back_populates="assignee"
    )

    assignment_history = relationship(
        "AssignmentHistory",
        back_populates="contributor"
    )


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    description = Column(String)
    priority = Column(String, default="Medium")
    required_expertise = Column(String, nullable=False)
    status = Column(String, default="Pending")
    created_at = Column(DateTime, default=datetime.utcnow)

    assignee_id = Column(
        Integer,
        ForeignKey("contributors.id"),
        nullable=True
    )

    assignee = relationship(
        "Contributor",
        back_populates="tasks"
    )

    assignment_history = relationship(
        "AssignmentHistory",
        back_populates="task"
    )


class AssignmentHistory(Base):
    __tablename__ = "assignment_history"

    id = Column(Integer, primary_key=True, index=True)

    task_id = Column(
        Integer,
        ForeignKey("tasks.id"),
        nullable=False
    )

    contributor_id = Column(
        Integer,
        ForeignKey("contributors.id"),
        nullable=False
    )

    assignment_type = Column(String, nullable=False)

    assigned_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    task = relationship(
        "Task",
        back_populates="assignment_history"
    )

    contributor = relationship(
        "Contributor",
        back_populates="assignment_history"
    )
