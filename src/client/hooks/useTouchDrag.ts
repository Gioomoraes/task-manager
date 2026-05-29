import { useState, useCallback, useRef, useEffect } from 'react';
import type { Task, Status } from '../types';

interface UseTouchDragOptions {
  tasks: Task[];
  longPressMs?: number;
  onDrop: (taskId: number, targetStatus: Status) => void;
}

interface UseTouchDragReturn {
  touchDragTaskId: number | null;
  touchDragOverColumn: Status | null;
  handlePointerDown: (e: React.PointerEvent, taskId: number) => void;
  handlePointerMove: (e: React.PointerEvent) => void;
  handlePointerUp: (e: React.PointerEvent) => void;
  handlePointerCancel: (e: React.PointerEvent) => void;
}

const DEFAULT_LONG_PRESS_MS = 500;
const MOVE_THRESHOLD_PX = 10;

export function useTouchDrag(options: UseTouchDragOptions): UseTouchDragReturn {
  const { tasks, longPressMs = DEFAULT_LONG_PRESS_MS, onDrop } = options;

  const [touchDragTaskId, setTouchDragTaskId] = useState<number | null>(null);
  const [touchDragOverColumn, setTouchDragOverColumn] = useState<Status | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const taskIdRef = useRef<number | null>(null);
  const cloneRef = useRef<HTMLElement | null>(null);
  const isDraggingRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const removeClone = useCallback(() => {
    if (cloneRef.current) {
      cloneRef.current.remove();
      cloneRef.current = null;
    }
  }, []);

  const resetState = useCallback(() => {
    clearTimer();
    removeClone();
    isDraggingRef.current = false;
    startPosRef.current = null;
    taskIdRef.current = null;
    setTouchDragTaskId(null);
    setTouchDragOverColumn(null);
    document.body.style.touchAction = '';
  }, [clearTimer, removeClone]);

  const createClone = useCallback((e: React.PointerEvent) => {
    const target = (e.target as HTMLElement).closest('[data-task-id]') as HTMLElement | null;
    if (!target) return;

    const rect = target.getBoundingClientRect();
    const clone = target.cloneNode(true) as HTMLElement;

    clone.style.position = 'fixed';
    clone.style.left = `${rect.left}px`;
    clone.style.top = `${rect.top}px`;
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
    clone.style.opacity = '0.85';
    clone.style.transform = 'scale(1.05) rotate(1deg)';
    clone.style.pointerEvents = 'none';
    clone.style.zIndex = '9999';
    clone.style.transition = 'none';
    clone.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3)';

    document.body.appendChild(clone);
    cloneRef.current = clone;
  }, []);

  const detectColumnUnderPoint = useCallback((x: number, y: number): Status | null => {
    // Temporarily hide clone so elementFromPoint can see through it
    if (cloneRef.current) {
      cloneRef.current.style.display = 'none';
    }

    const element = document.elementFromPoint(x, y);

    if (cloneRef.current) {
      cloneRef.current.style.display = '';
    }

    if (!element) return null;

    const columnEl = element.closest('[data-status]') as HTMLElement | null;
    if (!columnEl) return null;

    const status = columnEl.getAttribute('data-status') as Status;
    if (status === 'todo' || status === 'in_progress' || status === 'done') {
      return status;
    }

    return null;
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent, taskId: number) => {
      // Only handle touch interactions
      if (e.pointerType !== 'touch') return;

      startPosRef.current = { x: e.clientX, y: e.clientY };
      taskIdRef.current = taskId;

      timerRef.current = setTimeout(() => {
        // Long press fired — enter drag mode
        isDraggingRef.current = true;
        setTouchDragTaskId(taskId);

        // Prevent scrolling while dragging
        document.body.style.touchAction = 'none';

        // Create visual clone
        createClone(e);

        timerRef.current = null;
      }, longPressMs);
    },
    [longPressMs, createClone],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!startPosRef.current) return;

      const dx = e.clientX - startPosRef.current.x;
      const dy = e.clientY - startPosRef.current.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // If not yet in drag mode, check if movement exceeds threshold (scroll gesture)
      if (!isDraggingRef.current) {
        if (distance > MOVE_THRESHOLD_PX) {
          // Cancel — this is a scroll gesture
          clearTimer();
          startPosRef.current = null;
          taskIdRef.current = null;
        }
        return;
      }

      // In drag mode — update clone position
      if (cloneRef.current) {
        const clone = cloneRef.current;
        const width = clone.offsetWidth;
        const height = clone.offsetHeight;
        clone.style.left = `${e.clientX - width / 2}px`;
        clone.style.top = `${e.clientY - height / 2}px`;
      }

      // Detect column under finger
      const column = detectColumnUnderPoint(e.clientX, e.clientY);
      setTouchDragOverColumn(column);
    },
    [clearTimer, detectColumnUnderPoint],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!isDraggingRef.current || taskIdRef.current === null) {
        resetState();
        return;
      }

      // Detect column under finger at drop point
      const column = detectColumnUnderPoint(e.clientX, e.clientY);

      if (column) {
        // Find the task to check if it's a different column
        const task = tasks.find((t) => t.id === taskIdRef.current);
        if (task && task.status !== column) {
          onDrop(taskIdRef.current, column);
        }
      }

      resetState();
    },
    [tasks, onDrop, detectColumnUnderPoint, resetState],
  );

  const handlePointerCancel = useCallback(() => {
    resetState();
  }, [resetState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimer();
      removeClone();
      document.body.style.touchAction = '';
    };
  }, [clearTimer, removeClone]);

  return {
    touchDragTaskId,
    touchDragOverColumn,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
  };
}
