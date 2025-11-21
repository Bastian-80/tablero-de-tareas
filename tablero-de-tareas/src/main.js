import './style.css'

class TaskManager {
  constructor() {
    this.columns = [
      {
        id: 'todo',
        title: 'Por Hacer',
        tasks: [
          { id: 1, title: 'Diseñar interfaz', description: 'Crear wireframes para la app', color: '#ff6b6b' },
          { id: 2, title: 'Revisar documentación', description: 'Leer sobre Capacitor', color: '#4ecdc4' }
        ]
      },
      {
        id: 'in-progress',
        title: 'En Progreso',
        tasks: [
          { id: 3, title: 'Desarrollar componentes', description: 'Implementar TaskBoard', color: '#45b7d1' }
        ]
      },
      {
        id: 'done',
        title: 'Completado',
        tasks: [
          { id: 4, title: 'Configurar proyecto', description: 'Vite + Capacitor setup', color: '#96ceb4' }
        ]
      }
    ];
  }

  addTask(taskData) {
    const newTask = {
      id: Date.now(),
      title: taskData.title,
      description: taskData.description,
      color: taskData.color
    };

    const column = this.columns.find(col => col.id === taskData.columnId);
    if (column) {
      column.tasks.push(newTask);
    }
  }

  updateTask(taskId, taskData) {
    const task = this.getTask(taskId);
    if (task) {
      task.title = taskData.title;
      task.description = taskData.description;
      task.color = taskData.color;

      const currentColumn = this.findTaskColumn(taskId);
      if (currentColumn !== taskData.columnId) {
        this.moveTask(taskId, taskData.columnId);
      }
    }
  }

  deleteTask(taskId) {
    this.columns.forEach(column => {
      column.tasks = column.tasks.filter(task => task.id !== taskId);
    });
  }

  moveTask(taskId, newColumnId) {
    let taskToMove = null;
    
    this.columns.forEach(column => {
      const taskIndex = column.tasks.findIndex(task => task.id === taskId);
      if (taskIndex > -1) {
        taskToMove = column.tasks[taskIndex];
        column.tasks.splice(taskIndex, 1);
      }
    });

    if (taskToMove) {
      const newColumn = this.columns.find(col => col.id === newColumnId);
      if (newColumn) {
        newColumn.tasks.push(taskToMove);
      }
    }
  }

  getTask(taskId) {
    for (const column of this.columns) {
      const task = column.tasks.find(task => task.id === taskId);
      if (task) return task;
    }
    return null;
  }

  findTaskColumn(taskId) {
    for (const column of this.columns) {
      if (column.tasks.some(task => task.id === taskId)) {
        return column.id;
      }
    }
    return null;
  }
}

class Storage {
  constructor() {
    this.storageKey = 'notion-task-board';
  }

  saveData(data) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(data));
    } catch (error) {
      console.error('Error guardando datos:', error);
    }
  }

  loadData() {
    try {
      const data = localStorage.getItem(this.storageKey);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error cargando datos:', error);
      return null;
    }
  }
}

class TaskBoard {
  constructor() {
    this.taskManager = new TaskManager();
    this.storage = new Storage();
    this.currentTaskId = null;
    this.draggedTask = null;
    
    this.initializeApp();
  }

  initializeApp() {
    this.loadInitialData();
    this.renderColumns();
    this.attachEventListeners();
  }

  loadInitialData() {
    const savedData = this.storage.loadData();
    if (savedData) {
      this.taskManager.columns = savedData;
    }
  }

  renderColumns() {
    const container = document.getElementById('columnsContainer');
    container.innerHTML = '';

    this.taskManager.columns.forEach(column => {
      const columnElement = this.createColumnElement(column);
      container.appendChild(columnElement);
    });
  }

  createColumnElement(column) {
    const columnDiv = document.createElement('div');
    columnDiv.className = 'column';
    columnDiv.dataset.columnId = column.id;

    columnDiv.innerHTML = `
      <div class="column-header">
        <h3 class="column-title">${column.title}</h3>
        <span class="task-count">${column.tasks.length}</span>
      </div>
      <div class="tasks-list" data-column="${column.id}">
        ${column.tasks.map(task => this.createTaskElement(task)).join('')}
      </div>
    `;

    return columnDiv;
  }

  createTaskElement(task) {
    return `
      <div class="task-card" draggable="true" data-task-id="${task.id}">
        <div class="task-header">
          <div style="flex: 1;">
            <div class="task-title">${task.title}</div>
            ${task.description ? `<div class="task-description">${task.description}</div>` : ''}
          </div>
          <div class="task-actions">
            <button class="task-action-btn edit-task" title="Editar">✏️</button>
            <button class="task-action-btn delete-task" title="Eliminar">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }

  attachEventListeners() {
    document.getElementById('addTaskBtn').addEventListener('click', () => {
      this.openTaskModal();
    });

    document.getElementById('closeModal').addEventListener('click', () => {
      this.closeTaskModal();
    });

    document.getElementById('cancelBtn').addEventListener('click', () => {
      this.closeTaskModal();
    });

    document.getElementById('taskForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveTask();
    });

    document.getElementById('taskModal').addEventListener('click', (e) => {
      if (e.target.id === 'taskModal') {
        this.closeTaskModal();
      }
    });

    this.attachDragAndDropListeners();

    document.addEventListener('click', (e) => {
      if (e.target.closest('.edit-task')) {
        const taskId = e.target.closest('.task-card').dataset.taskId;
        this.editTask(parseInt(taskId));
      }
      
      if (e.target.closest('.delete-task')) {
        const taskId = e.target.closest('.task-card').dataset.taskId;
        this.deleteTask(parseInt(taskId));
      }
    });
  }

  attachDragAndDropListeners() {
    document.addEventListener('dragstart', (e) => {
      if (e.target.classList.contains('task-card')) {
        this.draggedTask = e.target;
        e.target.classList.add('dragging');
      }
    });

    document.addEventListener('dragend', (e) => {
      if (e.target.classList.contains('task-card')) {
        e.target.classList.remove('dragging');
        this.draggedTask = null;
        
        document.querySelectorAll('.column').forEach(col => {
          col.classList.remove('drop-zone');
        });
      }
    });

    document.addEventListener('dragover', (e) => {
      e.preventDefault();
      const column = e.target.closest('.column');
      if (column) {
        column.classList.add('drop-zone');
      }
    });

    document.addEventListener('dragleave', (e) => {
      if (e.target.classList.contains('column')) {
        e.target.classList.remove('drop-zone');
      }
    });

    document.addEventListener('drop', (e) => {
      e.preventDefault();
      const targetColumn = e.target.closest('.column');
      
      if (targetColumn && this.draggedTask) {
        const taskId = parseInt(this.draggedTask.dataset.taskId);
        const newColumnId = targetColumn.dataset.columnId;
        
        this.taskManager.moveTask(taskId, newColumnId);
        this.saveAndRender();
      }

      document.querySelectorAll('.column').forEach(col => {
        col.classList.remove('drop-zone');
      });
    });
  }

  openTaskModal(task = null) {
    const modal = document.getElementById('taskModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('taskForm');

    if (task) {
      title.textContent = 'Editar Tarea';
      document.getElementById('taskTitle').value = task.title;
      document.getElementById('taskDescription').value = task.description || '';
      document.getElementById('taskColor').value = task.color || '#4f46e5';
      document.getElementById('taskColumn').value = this.taskManager.findTaskColumn(task.id);
      this.currentTaskId = task.id;
    } else {
      title.textContent = 'Nueva Tarea';
      form.reset();
      this.currentTaskId = null;
    }

    modal.classList.add('show');
    document.getElementById('taskTitle').focus();
  }

  closeTaskModal() {
    document.getElementById('taskModal').classList.remove('show');
    this.currentTaskId = null;
  }

  saveTask() {
    const formData = {
      title: document.getElementById('taskTitle').value.trim(),
      description: document.getElementById('taskDescription').value.trim(),
      color: document.getElementById('taskColor').value,
      columnId: document.getElementById('taskColumn').value
    };

    if (!formData.title) {
      alert('El título es requerido');
      return;
    }

    if (this.currentTaskId) {
      this.taskManager.updateTask(this.currentTaskId, formData);
    } else {
      this.taskManager.addTask(formData);
    }

    this.saveAndRender();
    this.closeTaskModal();
  }

  editTask(taskId) {
    const task = this.taskManager.getTask(taskId);
    if (task) {
      this.openTaskModal(task);
    }
  }

  deleteTask(taskId) {
    if (confirm('¿Estás seguro de que quieres eliminar esta tarea?')) {
      this.taskManager.deleteTask(taskId);
      this.saveAndRender();
    }
  }

  saveAndRender() {
    this.storage.saveData(this.taskManager.columns);
    this.renderColumns();
  }
}

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
  new TaskBoard();
});