import { useState, useEffect, useCallback, useRef } from 'react';
import type { Task, Category, Priority } from './types';
import { fetchTasks, fetchCategories, fetchPriorities, deleteTask, updateTaskStatus } from './api';
import { useNotification } from './hooks/useNotification';
import KanbanBoard from './components/KanbanBoard';
import TaskFormModal from './components/TaskFormModal';
import TaskDetailModal from './components/TaskDetailModal';
import ConfirmDialog from './components/ConfirmDialog';
import Header from './components/Header';
import Sidebar from './components/Sidebar';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [priorities, setPriorities] = useState<Priority[]>([]);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const { notification, showNotification, dismissNotification } = useNotification();
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  const loadData = useCallback(async () => {
    const [tasksData, catsData, priosData] = await Promise.all([
      fetchTasks(),
      fetchCategories(),
      fetchPriorities(),
    ]);
    setTasks(tasksData);
    setCategories(catsData);
    setPriorities(priosData);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateNew = () => {
    setSelectedTask(null);
    setShowFormModal(true);
  };

  const handleEdit = (task: Task) => {
    setSelectedTask(task);
    setShowFormModal(false);
    setShowDetailModal(false);
    setTimeout(() => {
      setShowFormModal(true);
    }, 100);
  };

  const handleViewDetails = (task: Task) => {
    setSelectedTask(task);
    setShowDetailModal(true);
  };

  const handleDeleteRequest = (task: Task) => {
    setTaskToDelete(task);
    setShowConfirmDialog(true);
  };

  const handleConfirmDelete = async () => {
    if (taskToDelete) {
      await deleteTask(taskToDelete.id);
      await loadData();
      setShowConfirmDialog(false);
      setShowDetailModal(false);
      setTaskToDelete(null);
    }
  };

  const handleStatusChange = useCallback(
    (task: Task, newStatus: string) => {
      // Save current tasks state for rollback
      const previousTasks = [...tasksRef.current];

      // Optimistically update local tasks state
      const optimisticTasks = tasksRef.current.map((t) =>
        t.id === task.id ? { ...t, status: newStatus as Task['status'] } : t,
      );
      setTasks(optimisticTasks);

      // API call with 10s AbortController timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);

      updateTaskStatus(task.id, newStatus, controller.signal)
        .then((updatedTask) => {
          clearTimeout(timeoutId);
          // Confirm with server response data
          const confirmed = tasksRef.current.map((t) => (t.id === task.id ? updatedTask : t));
          setTasks(confirmed);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
          // Revert to saved state
          setTasks(previousTasks);

          if (error instanceof DOMException && error.name === 'AbortError') {
            showNotification('Tempo esgotado. Tente novamente.', 'error');
          } else if (error instanceof TypeError) {
            showNotification('Erro de conexão. Verifique sua rede.', 'error');
          } else {
            showNotification('Falha ao mover tarefa. Tente novamente.', 'error');
          }
        });
    },
    [showNotification],
  );

  const handleFormSaved = () => {
    setShowFormModal(false);
    setSelectedTask(null);
    loadData();
  };

  const todoTasks = tasks.filter((t) => t.status === 'todo');
  const inProgressTasks = tasks.filter((t) => t.status === 'in_progress');
  const doneTasks = tasks.filter((t) => t.status === 'done');

  return (
    <div className="min-h-screen bg-surface-900 noise-bg">
      {/* Sidebar */}
      <Sidebar
        totalTasks={tasks.length}
        doneTasks={doneTasks.length}
        pendingTasks={todoTasks.length + inProgressTasks.length}
      />

      {/* Main content area */}
      <div className="ml-[72px] lg:ml-[240px] min-h-screen flex flex-col">
        <Header
          totalTasks={tasks.length}
          doneTasks={doneTasks.length}
          pendingTasks={todoTasks.length + inProgressTasks.length}
          onCreateNew={handleCreateNew}
        />

        <main className="flex-1 px-6 lg:px-8 py-6">
          <KanbanBoard
            tasks={tasks}
            onTasksChange={setTasks}
            notification={notification}
            onDismissNotification={dismissNotification}
            onError={(message) => showNotification(message, 'error')}
            onStatusChange={handleStatusChange}
            onViewDetails={handleViewDetails}
            onEdit={handleEdit}
            onDelete={handleDeleteRequest}
          />
        </main>
      </div>

      {/* Modals */}
      {showFormModal && (
        <TaskFormModal
          task={selectedTask}
          categories={categories}
          priorities={priorities}
          onClose={() => {
            setShowFormModal(false);
            setSelectedTask(null);
          }}
          onSaved={handleFormSaved}
        />
      )}

      {showDetailModal && selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedTask(null);
          }}
          onEdit={handleEdit}
          onDelete={handleDeleteRequest}
          onStatusChange={handleStatusChange}
          onTaskUpdated={loadData}
        />
      )}

      {showConfirmDialog && taskToDelete && (
        <ConfirmDialog
          title="Excluir Tarefa"
          message={`Tem certeza que deseja excluir "${taskToDelete.title}"? Esta ação não pode ser desfeita.`}
          onConfirm={handleConfirmDelete}
          onCancel={() => {
            setShowConfirmDialog(false);
            setTaskToDelete(null);
          }}
        />
      )}
    </div>
  );
}
