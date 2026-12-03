# TaskFlow – Task Routing and Assignment Platform

## Project Overview

TaskFlow is a task routing and assignment platform developed using Python FastAPI, React, and SQLite.

The application helps administrators create tasks, assign tasks manually, automatically match tasks with suitable contributors, monitor assignment status, and recover unresolved tasks.

## Features

- **Dashboard:** Displays total tasks, assigned tasks, pending tasks, and unresolved tasks.
- **Task Management:** Create and manage tasks with descriptions, priorities, and required expertise.
- **Automatic Assignment:** Automatically matches tasks with contributors based on their expertise.
- **Manual Assignment:** Allows administrators to assign tasks to selected contributors.
- **Routing Delay:** Simulates automatic routing with a delay of 5–20 seconds.
- **Unresolved Routing:** Simulates a 20% chance of an unresolved routing request.
- **Task Recovery:** Allows administrators to retry unresolved tasks.
- **Assignment History:** Records automatic and manual assignments with contributor names and timestamps.
- **Manual Assignment Protection:** Prevents a late automatic routing response from overwriting a manual assignment.
- **Automatic Refresh:** Refreshes dashboard data and assignment history every 5 seconds.

## Technologies Used

### Frontend
- React.js
- JavaScript
- HTML
- CSS
- Vite

### Backend
- Python
- FastAPI
- SQLAlchemy
- SQLite

## Project Structure

```text
task-routine-platform/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── routing.py
│   ├── requirements.txt
│   └── task_routing.db
│
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── ...
│
└── README.md
```

## Installation and Setup

### Prerequisites

Install the following:
- Python
- Node.js and npm
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd task-routine-platform
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with your actual GitHub repository URL.

### 2. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```bash
venv\Scripts\activate
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## Application Workflow

1. The administrator opens the TaskFlow dashboard.
2. The administrator creates a task with its required expertise and priority.
3. The system attempts to match the task with a suitable contributor.
4. The administrator can also assign a task manually.
5. The system maintains assignment history.
6. Unresolved routing requests can be recovered.
7. Dashboard information refreshes automatically every 5 seconds.

## Database

TaskFlow uses SQLite for data storage and SQLAlchemy as its ORM.

The database stores:
- Contributors
- Tasks
- Assignment history

## Future Improvements

- User authentication and role-based access.
- Advanced contributor workload balancing.
- Improved task filtering and searching.
- Detailed analytics and reporting.
- Deployment to a cloud platform.

## Author

Developed as a Task Routing and Assignment Platform project.
