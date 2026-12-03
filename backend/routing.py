
import random
import time

from sqlalchemy import func
from database import SessionLocal
import models


def automatic_assignment(task_id: int):

    db = SessionLocal()

    try:
        # Wait between 5 and 20 seconds
        time.sleep(random.randint(5, 20))

        task = db.query(models.Task).filter(
            models.Task.id == task_id
        ).first()

        if not task:
            return

        # 20% chance that routing will not return
        if random.random() < 0.20:

            db.query(models.Task).filter(
                models.Task.id == task_id,
                models.Task.status == "Pending",
                models.Task.assignee_id.is_(None)
            ).update(
                {"status": "Routing Unresolved"},
                synchronize_session=False
            )

            db.commit()

            print(f"Task {task_id}: Routing unresolved")
            return

        # Find contributors with matching expertise
        contributors = db.query(models.Contributor).filter(
            func.lower(models.Contributor.expertise)
            == task.required_expertise.lower()
        ).all()

        if not contributors:
            print(f"Task {task_id}: No matching contributor")
            return

        contributor = random.choice(contributors)

        # Assign only if the task is still Pending.
        # This prevents overwriting a manual assignment.
        result = db.query(models.Task).filter(
            models.Task.id == task_id,
            models.Task.status == "Pending",
            models.Task.assignee_id.is_(None)
        ).update(
            {
                "assignee_id": contributor.id,
                "status": "Assigned"
            },
            synchronize_session=False
        )

        if result == 1:

            # Save automatic assignment history
            history = models.AssignmentHistory(
                task_id=task_id,
                contributor_id=contributor.id,
                assignment_type="Automatic"
            )

            db.add(history)
            db.commit()

            print(
                f"Task {task_id} automatically assigned "
                f"to {contributor.name}"
            )

        else:
            db.rollback()
            print(f"Task {task_id} already assigned or changed")

    except Exception as error:
        db.rollback()
        print(f"Assignment error: {error}")

    finally:
        db.close()
