from datetime import date

def is_task_overdue(due_date: date) -> bool:
    if not due_date:
        return False
    return due_date < date.today()
