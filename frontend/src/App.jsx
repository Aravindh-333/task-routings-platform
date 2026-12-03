
import { useState, useEffect, useCallback } from 'react';
import './App.css';

const API = 'http://127.0.0.1:8000';

function App() {
  const [tasks, setTasks] = useState([]);
  const [contributors, setContributors] = useState([]);
  const [history, setHistory] = useState([]);

  const [activePage, setActivePage] = useState('Dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    required_expertise: '',
    priority: 'Medium',
  });

  const [assignmentData, setAssignmentData] = useState({
    task_id: '',
    contributor_id: '',
  });

  // Load tasks, contributors and assignment history
  const loadData = useCallback(async (showLoading = false) => {
    try {
      if (showLoading) setLoading(true);

      const [taskResponse, contributorResponse] = await Promise.all([
        fetch(`${API}/tasks`),
        fetch(`${API}/contributors`),
      ]);

      if (!taskResponse.ok || !contributorResponse.ok) {
        throw new Error('Unable to load project data');
      }

      const taskData = await taskResponse.json();
      const contributorData = await contributorResponse.json();

      setTasks(taskData);
      setContributors(contributorData);

      // Load history for every task
      const historyResponses = await Promise.all(
        taskData.map(async (task) => {
          const response = await fetch(`${API}/tasks/${task.id}/history`);

          if (!response.ok) return [];

          const data = await response.json();
          return data;
        })
      );

      const allHistory = historyResponses.flat();

      allHistory.sort(
        (a, b) =>
          new Date(b.assigned_at) - new Date(a.assigned_at)
      );

      setHistory(allHistory);
      setError('');
    } catch (err) {
      setError(
        'Cannot connect to backend. Please check whether FastAPI is running.'
      );
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  // Initial loading and automatic refresh every 5 seconds
  useEffect(() => {
    loadData(true);

    const intervalId = setInterval(() => {
      loadData(false);
    }, 5000);

    return () => clearInterval(intervalId);
  }, [loadData]);

  // Create new task
  const handleCreateTask = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(`${API}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Task creation failed');
      }

      setNotice('Task created successfully!');
      setFormData({
        title: '',
        description: '',
        required_expertise: '',
        priority: 'Medium',
      });

      setShowForm(false);
      await loadData(false);
    } catch (err) {
      setError(err.message);
    }
  };

  // Manual assignment
  const handleAssignTask = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `${API}/tasks/${assignmentData.task_id}/assign`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contributor_id: Number(assignmentData.contributor_id),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Assignment failed');
      }

      setNotice(data.message || 'Task assigned successfully!');
      setAssignmentData({
        task_id: '',
        contributor_id: '',
      });

      setShowAssignForm(false);
      await loadData(false);
    } catch (err) {
      setError(err.message);
    }
  };

  // Recover unresolved task
  const handleRecoverTask = async (taskId) => {
    try {
      setBusyTaskId(taskId);
      setError('');
      setNotice('');

      const response = await fetch(`${API}/tasks/${taskId}/recover`, {
        method: 'POST',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || 'Task recovery failed');
      }

      setNotice(data.message || 'Task recovery started');
      await loadData(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyTaskId(null);
    }
  };

  // Dashboard statistics
  const totalTasks = tasks.length;

  const assignedTasks = tasks.filter(
    (task) =>
      task.status === 'Assigned' ||
      task.status === 'Manually Assigned'
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === 'Pending'
  ).length;

  const unresolvedTasks = tasks.filter(
    (task) => task.status === 'Routing Unresolved'
  ).length;

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <h2>TaskFlow</h2>

        <nav>
          {['Dashboard', 'Tasks', 'Contributors', 'Assignment History'].map(
            (page) => (
              <button
                key={page}
                className={activePage === page ? 'active' : ''}
                onClick={() => setActivePage(page)}
              >
                {page}
              </button>
            )
          )}
        </nav>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <header>
          <h1>{activePage}</h1>
          <span>Admin</span>
        </header>

        {error && <div className="error">{error}</div>}
        {notice && <div className="success">{notice}</div>}

        {/* Dashboard */}
        {activePage === 'Dashboard' && (
          <>
            <section className="welcome-section">
              <h2>Welcome to Task Routing Platform</h2>
              <p>Manage tasks, contributors and automatic assignments.</p>
              <small>Auto-refresh: Every 5 seconds</small>
            </section>

            <section className="stats">
              <div className="stat-card">
                <h3>Total Tasks</h3>
                <h1>{totalTasks}</h1>
                <p>All created tasks</p>
              </div>

              <div className="stat-card">
                <h3>Assigned Tasks</h3>
                <h1>{assignedTasks}</h1>
                <p>Successfully assigned</p>
              </div>

              <div className="stat-card">
                <h3>Pending Tasks</h3>
                <h1>{pendingTasks}</h1>
                <p>Waiting for assignment</p>
              </div>

              <div className="stat-card">
                <h3>Unresolved Tasks</h3>
                <h1>{unresolvedTasks}</h1>
                <p>Need recovery</p>
              </div>
            </section>

            <TaskSection
              tasks={tasks}
              contributors={contributors}
              onRecover={handleRecoverTask}
              busyTaskId={busyTaskId}
              onCreate={() => setShowForm(!showForm)}
              onAssign={() => setShowAssignForm(!showAssignForm)}
              showForm={showForm}
              showAssignForm={showAssignForm}
              formData={formData}
              setFormData={setFormData}
              assignmentData={assignmentData}
              setAssignmentData={setAssignmentData}
              onCreateSubmit={handleCreateTask}
              onAssignSubmit={handleAssignTask}
            />
          </>
        )}

        {/* Tasks page */}
        {activePage === 'Tasks' && (
          <TaskSection
            tasks={tasks}
            contributors={contributors}
            onRecover={handleRecoverTask}
            busyTaskId={busyTaskId}
            onCreate={() => setShowForm(!showForm)}
            onAssign={() => setShowAssignForm(!showAssignForm)}
            showForm={showForm}
            showAssignForm={showAssignForm}
            formData={formData}
            setFormData={setFormData}
            assignmentData={assignmentData}
            setAssignmentData={setAssignmentData}
            onCreateSubmit={handleCreateTask}
            onAssignSubmit={handleAssignTask}
          />
        )}

        {/* Contributors page */}
        {activePage === 'Contributors' && (
          <section className="content-card">
            <h2>Contributors</h2>

            <table>
              <thead>
                <tr>
                  <th>Contributor ID</th>
                  <th>Name</th>
                  <th>Expertise</th>
                  <th>Assigned Tasks</th>
                </tr>
              </thead>

              <tbody>
                {contributors.map((contributor) => {
                  const count = tasks.filter(
                    (task) => task.assignee_id === contributor.id
                  ).length;

                  return (
                    <tr key={contributor.id}>
                      <td>{contributor.id}</td>
                      <td>{contributor.name}</td>
                      <td>{contributor.expertise}</td>
                      <td>{count}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}

        {/* Assignment History page */}
        {activePage === 'Assignment History' && (
          <section className="content-card">
            <h2>Assignment History</h2>
            <small>Auto-refresh: Every 5 seconds</small>

            <table>
              <thead>
                <tr>
                  <th>History ID</th>
                  <th>Task ID</th>
                  <th>Task Name</th>
                  <th>Contributor</th>
                  <th>Assignment Type</th>
                  <th>Date & Time</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item) => {
                  const task = tasks.find(
                    (t) => t.id === item.task_id
                  );

                  return (
                    <tr key={item.id || item.history_id}>
                      <td>{item.id || item.history_id}</td>
                      <td>{item.task_id}</td>
                      <td>{task?.title || 'Task'}</td>
                      <td>
                        {item.contributor_name ||
                          contributors.find(
                            (c) => c.id === item.contributor_id
                          )?.name ||
                          'Unknown'}
                      </td>
                      <td>{item.assignment_type}</td>
                      <td>
                        {item.assigned_at
                          ? new Date(item.assigned_at).toLocaleString()
                          : '-'}
                      </td>
                    </tr>
                  );
                })}

                {history.length === 0 && (
                  <tr>
                    <td colSpan="6">No assignment history available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>
        )}

        {loading && <p>Loading project data...</p>}
      </main>
    </div>
  );
}

// Task management section
function TaskSection({
  tasks,
  contributors,
  onRecover,
  busyTaskId,
  onCreate,
  onAssign,
  showForm,
  showAssignForm,
  formData,
  setFormData,
  assignmentData,
  setAssignmentData,
  onCreateSubmit,
  onAssignSubmit,
}) {
  return (
    <>
      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Task Management</h2>
            <p>Manage tasks, contributors and automatic assignments.</p>
            <small>Auto-refresh: Every 5 seconds</small>
          </div>

          <div className="action-buttons">
            <button className="create-btn" onClick={onCreate}>
              + Create New Task
            </button>

            <button className="create-btn" onClick={onAssign}>
              Manual Assign
            </button>
          </div>
        </div>

        {/* Create task form */}
        {showForm && (
          <form className="task-form" onSubmit={onCreateSubmit}>
            <h3>Create New Task</h3>

            <input
              type="text"
              placeholder="Task title"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              required
            />

            <textarea
              placeholder="Task description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              required
            />

            <input
              type="text"
              placeholder="Required expertise (e.g. Python)"
              value={formData.required_expertise}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  required_expertise: e.target.value,
                })
              }
              required
            />

            <select
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: e.target.value })
              }
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>

            <button type="submit">Create Task</button>
          </form>
        )}

        {/* Manual assignment form */}
        {showAssignForm && (
          <form className="task-form" onSubmit={onAssignSubmit}>
            <h3>Manual Task Assignment</h3>

            <select
              value={assignmentData.task_id}
              onChange={(e) =>
                setAssignmentData({
                  ...assignmentData,
                  task_id: e.target.value,
                })
              }
              required
            >
              <option value="">Select Task</option>

              {tasks
                .filter(
                  (task) =>
                    !task.assignee_id &&
                    task.status !== 'Manually Assigned' &&
                    task.status !== 'Assigned'
                )
                .map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.id} - {task.title}
                  </option>
                ))}
            </select>

            <select
              value={assignmentData.contributor_id}
              onChange={(e) =>
                setAssignmentData({
                  ...assignmentData,
                  contributor_id: e.target.value,
                })
              }
              required
            >
              <option value="">Select Contributor</option>

              {contributors.map((contributor) => (
                <option key={contributor.id} value={contributor.id}>
                  {contributor.name} - {contributor.expertise}
                </option>
              ))}
            </select>

            <button type="submit">Assign Task</button>
          </form>
        )}

        {/* Task table */}
        <TaskTable
          tasks={tasks}
          contributors={contributors}
          onRecover={onRecover}
          busyTaskId={busyTaskId}
        />
      </section>
    </>
  );
}

// Task table
function TaskTable({ tasks, contributors, onRecover, busyTaskId }) {
  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>Task ID</th>
            <th>Task</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {tasks.map((task) => {
            const contributor = contributors.find(
              (c) => c.id === task.assignee_id
            );

            return (
              <tr key={task.id}>
                <td>{task.id}</td>
                <td>{task.title}</td>
                <td>{task.priority}</td>
                <td>
                  <span className={`status ${task.status}`}>
                    {task.status}
                  </span>
                </td>
                <td>{contributor?.name || 'Not Assigned'}</td>
                <td>
                  {task.status === 'Routing Unresolved' && (
                    <button
                      onClick={() => onRecover(task.id)}
                      disabled={busyTaskId === task.id}
                    >
                      {busyTaskId === task.id ? 'Recovering...' : 'Recover'}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}

          {tasks.length === 0 && (
            <tr>
              <td colSpan="6">No tasks available.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default App;
