# Design Document: Kanban Drag and Drop

## Overview

This design enhances the existing Kanban board with a production-quality drag-and-drop experience. The current implementation already uses the HTML5 Drag and Drop API with basic event handling in `KanbanBoard.tsx` and `TaskCard.tsx`. This feature builds on that foundation to add:

1. **Optimistic UI updates** — move the card immediately on drop, revert on failure
2. **Robust validation** — reject invalid, external, or malformed drag data
3. **Touch device support** — long-press gesture to initiate drag on mobile/tablet
4. **Error handling with notifications** — dismissible toast messages on failure with auto-dismiss
5. **Keyboard accessibility** — aria-live announcements and focus indicators for status changes
6. **Enhanced visual feedback** — column highlight rings, empty-column placeholders, drag-source styling

The backend already exposes `PATCH /api/tasks/:id/status` which accepts `{ status: string }` and returns the full task entity. No backend changes are required.

## Architecture

```mermaid
graph TD
    subgraph Frontend
        A[App.tsx] -->|tasks state + handlers| B[KanbanBoard.tsx]
        B -->|per-card props| C[TaskCard.tsx]
        B -->|drag state| D[useDragDrop hook]
        D -->|optimistic update| A
        D -->|API call| E[api.ts]
        B -->|touch events| F[useTouchDrag hook]
        F -->|synthetic drag| D
        B -->|error/success| G[useNotification hook]
        G -->|renders| H[Notification Toast]
        B -->|aria-live| I[StatusAnnouncer]
    end

    subgraph Backend
        E -->|PATCH /api/tasks/:id/status| J[Elysia Route]
        J -->|UPDATE| K[SQLite DB]
        J -->|200 + Task| E
    end
```

### Key Architectural Decisions

1. **Optimistic updates at the App level**: The `App.tsx` component owns the `tasks` state. On drop, we immediately update local state (moving the task to the target column), fire the API call, and revert on failure. This avoids prop-drilling loading states and keeps the board responsive.

2. **Custom hooks for separation of concerns**:
   - `useDragDrop` — encapsulates drag data validation, optimistic state mutation, API call, and rollback logic
   - `useTouchDrag` — handles long-press detection, synthetic drag events for touch, and scroll prevention
   - `useNotification` — manages toast notification queue with auto-dismiss and manual dismiss

3. **No external drag-and-drop library**: The HTML5 Drag and Drop API is already in use and sufficient for this feature. Adding a library (e.g., dnd-kit, react-beautiful-dnd) would increase bundle size without proportional benefit for a 3-column board with no reordering within columns.

4. **Touch fallback via pointer events**: Since HTML5 DnD has poor mobile support, the touch implementation uses `pointerdown`/`pointermove`/`pointerup` with a long-press timer, creating a visual clone element that follows the finger and detecting drop targets via `document.elementFromPoint`.

## Components and Interfaces

### Modified Components

#### `App.tsx`
- Replaces `handleStatusChange` with an optimistic version that updates local state before awaiting the API
- Adds notification state and passes dismiss handler to KanbanBoard
- Adds an `aria-live="assertive"` region for status change announcements

#### `KanbanBoard.tsx`
- Receives new props: `onOptimisticStatusChange`, `notification`, `onDismissNotification`
- Integrates `useTouchDrag` for mobile support
- Renders `StatusAnnouncer` component for screen reader announcements
- Renders `Notification` toast when errors occur
- Enhanced drop handler with full validation (see Requirement 6)

#### `TaskCard.tsx`
- Adds `aria-roledescription="draggable item"` attribute
- Adds visible focus indicator on status-change arrow buttons (ring-2 with 3:1 contrast)
- No structural changes to drag start/end logic (already correct)

### New Components

#### `Notification.tsx`
```typescript
interface NotificationProps {
  message: string;
  type: 'error' | 'success';
  onDismiss: () => void;
  autoDismissMs?: number; // default 5000
}
```
A dismissible toast rendered at the top-right of the board area. Auto-dismisses after `autoDismissMs` but can be closed early via an X button.

#### `StatusAnnouncer.tsx`
```typescript
interface StatusAnnouncerProps {
  announcement: string | null;
}
```
An `aria-live="assertive"` visually-hidden region that announces status changes to screen readers.

### New Hooks

#### `useDragDrop`
```typescript
interface UseDragDropOptions {
  tasks: Task[];
  onTasksChange: (tasks: Task[]) => void;
  onError: (message: string) => void;
  onStatusAnnounce: (message: string) => void;
}

interface UseDragDropReturn {
  dragOverColumn: Status | null;
  handleDragOver: (e: React.DragEvent, status: Status) => void;
  handleDragLeave: (e: React.DragEvent) => void;
  handleDrop: (e: React.DragEvent, targetStatus: Status) => void;
}
```

Core logic:
1. On drop, validate drag data (Requirement 6)
2. If valid and different column, optimistically update tasks array
3. Call `updateTaskStatus` API with 10-second AbortController timeout
4. On success, update task with server response data
5. On failure/timeout, revert to pre-drop state and call `onError`
6. Call `onStatusAnnounce` with the task title and new column name

#### `useTouchDrag`
```typescript
interface UseTouchDragOptions {
  tasks: Task[];
  longPressMs?: number; // default 500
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
```

Core logic:
1. On `pointerdown` (touch only), start a 500ms timer
2. If pointer moves > 10px before timer fires, cancel (it's a scroll)
3. On timer fire, enter drag mode: prevent scrolling (`touch-action: none`), show visual clone
4. On `pointermove`, update clone position and detect column under finger via `elementFromPoint`
5. On `pointerup`, if over a valid column, trigger drop; otherwise cancel
6. On `pointercancel` or finger lift outside columns, cancel and reset

#### `useNotification`
```typescript
interface UseNotificationReturn {
  notification: { message: string; type: 'error' | 'success' } | null;
  showNotification: (message: string, type: 'error' | 'success') => void;
  dismissNotification: () => void;
}
```

Manages a single notification with auto-dismiss timer (5 seconds). Calling `showNotification` replaces any existing notification.

### Modified API Function

#### `api.ts` — `updateTaskStatus`
Enhanced with:
- AbortSignal parameter for timeout support
- Response status checking (throw on non-2xx)
- Typed error for network failures

```typescript
export async function updateTaskStatus(
  id: number,
  status: string,
  signal?: AbortSignal,
): Promise<Task> {
  const res = await fetch(`${BASE}/tasks/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
    signal,
  });
  if (!res.ok) {
    throw new Error(`Status update failed: ${res.status}`);
  }
  return res.json();
}
```

## Data Models

### Existing Types (unchanged)

```typescript
// src/client/types.ts
export interface Task {
  id: number;
  title: string;
  description: string;
  status: 'todo' | 'in_progress' | 'done';
  priority_id: number;
  category_id: number;
  due_date: string | null;
  created_at: string;
  updated_at: string;
  priority_name: string;
  priority_color: string;
  priority_level: number;
  category_name: string;
  category_color: string;
}
```

### New Types

```typescript
// Added to src/client/types.ts
export type Status = 'todo' | 'in_progress' | 'done';

export interface DragDropState {
  dragOverColumn: Status | null;
  isDragging: boolean;
  draggedTaskId: number | null;
}

export interface NotificationState {
  message: string;
  type: 'error' | 'success';
  id: number; // for key-based re-render on repeated errors
}
```

### Validation Logic (Requirement 6)

The drag data validation is a pure function suitable for unit testing:

```typescript
export function validateDragData(
  raw: string | undefined,
  taskIds: Set<number>,
  targetStatus: Status,
  tasks: Task[],
): { valid: false } | { valid: true; taskId: number } {
  // 1. Must have data
  if (raw === undefined || raw === null) return { valid: false };

  // 2. Must not be empty or whitespace-only
  if (raw.trim() === '') return { valid: false };

  // 3. Must parse as a positive integer
  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || parsed <= 0 || String(parsed) !== raw.trim()) return { valid: false };

  // 4. Must match a known task
  if (!taskIds.has(parsed)) return { valid: false };

  // 5. Must not already be in target column
  const task = tasks.find((t) => t.id === parsed);
  if (!task || task.status === targetStatus) return { valid: false };

  return { valid: true, taskId: parsed };
}
```

### Column Configuration (existing pattern, formalized)

```typescript
export const COLUMN_CONFIG: Record<Status, {
  title: string;
  accentColor: string;
  glowColor: string;
}> = {
  todo: { title: 'A Fazer', accentColor: 'border-surface-400', glowColor: 'ring-surface-400/30' },
  in_progress: { title: 'Em Progresso', accentColor: 'border-accent-secondary', glowColor: 'ring-accent-secondary/30' },
  done: { title: 'Concluída', accentColor: 'border-accent-primary', glowColor: 'ring-accent-primary/30' },
};
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Invalid drag data is always rejected

*For any* string that is empty, contains only whitespace, cannot be parsed as a positive integer, or parses to an integer not present in the current task list, `validateDragData` SHALL return `{ valid: false }` and the task list SHALL remain unchanged.

**Validates: Requirements 6.1, 6.2, 6.4**

### Property 2: Same-column drop is a no-op

*For any* task and target status where `task.status === targetStatus`, dropping the task on that column SHALL result in no API call, no state mutation, and the task list SHALL remain identical to its state before the drop.

**Validates: Requirements 2.6, 3.4, 6.3**

### Property 3: Optimistic update moves task synchronously

*For any* task with status S1 dropped on a valid column with status S2 (where S1 ≠ S2), immediately after the drop handler executes (before any async resolution), the local tasks array SHALL contain the task with `status === S2`.

**Validates: Requirements 8.1**

### Property 4: Successful API response confirms task in target column

*For any* task that is dropped on a valid different column and receives an HTTP 200 response from the Status_API, the task in local state SHALL have its status equal to the target column's status and its data SHALL reflect the server response.

**Validates: Requirements 3.1, 3.2**

### Property 5: API failure triggers rollback to original state

*For any* task with original status S1 that is optimistically moved to status S2, if the Status_API returns a non-success response (4xx, 5xx) or the request fails (network error, timeout), the task in local state SHALL revert to status S1 and the tasks array SHALL be identical to its pre-drop state.

**Validates: Requirements 3.3, 4.1, 4.3, 8.2, 8.4**

### Property 6: Status announcement contains task title and destination column name

*For any* task with title T that successfully changes status to column C, the aria-live announcement string SHALL contain both T and the human-readable name of column C (from COLUMN_CONFIG).

**Validates: Requirements 5.3**

## Error Handling

### Error Categories

| Error Type | Detection | User Feedback | Recovery |
|---|---|---|---|
| API 4xx/5xx | `!res.ok` check | Toast: "Falha ao mover tarefa. Tente novamente." | Revert to original column |
| Network failure | `fetch` throws TypeError | Toast: "Erro de conexão. Verifique sua rede." | Revert to original column |
| Timeout (10s) | AbortController signal | Toast: "Tempo esgotado. Tente novamente." | Revert to original column, abort request |
| Invalid drag data | `validateDragData` returns invalid | Silent — no toast, no state change | No action needed |

### Error Flow

```mermaid
sequenceDiagram
    participant User
    participant UI as KanbanBoard
    participant State as App State
    participant API as Status API

    User->>UI: Drop task on column
    UI->>UI: validateDragData()
    alt Invalid data
        UI->>UI: Ignore drop (no-op)
    else Valid data
        UI->>State: Optimistic update (move task)
        UI->>API: PATCH /api/tasks/:id/status
        alt Success (200)
            API->>State: Update task with server data
        else Failure (4xx/5xx/network/timeout)
            API->>State: Revert to pre-drop state
            State->>UI: Show error notification
            Note over UI: Auto-dismiss after 5s<br/>User can dismiss early
        end
    end
```

### Notification Behavior

- Only one notification visible at a time (new replaces old)
- Auto-dismiss after 5 seconds via `setTimeout`
- Dismissible via X button before auto-dismiss
- Positioned at top-right of the board area
- Uses `role="alert"` for screen reader announcement
- Error notifications use red accent; success uses green accent

### Timeout Implementation

```typescript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 10_000);

try {
  const updatedTask = await updateTaskStatus(task.id, targetStatus, controller.signal);
  clearTimeout(timeoutId);
  // confirm optimistic update with server data
} catch (error) {
  clearTimeout(timeoutId);
  // revert optimistic update
  if (error instanceof DOMException && error.name === 'AbortError') {
    showNotification('Tempo esgotado. Tente novamente.', 'error');
  } else {
    showNotification('Falha ao mover tarefa. Tente novamente.', 'error');
  }
}
```

## Testing Strategy

### Property-Based Tests

This feature is well-suited for property-based testing on the **validation logic** and **state transition logic**, which are pure functions with clear input/output behavior and large input spaces.

**Library**: `fast-check` (TypeScript-native, works with Bun's test runner)

**Configuration**: Minimum 100 iterations per property test.

**Tag format**: `Feature: kanban-drag-drop, Property {number}: {property_text}`

Properties to implement as PBT:
- Property 1 (validation rejects invalid data) — generate arbitrary strings, verify rejection
- Property 2 (same-column no-op) — generate task + matching status, verify no change
- Property 3 (optimistic update is synchronous) — generate task + different status, verify immediate state change
- Property 5 (failure rollback) — generate task + different status + error, verify revert
- Property 6 (announcement content) — generate task title + target status, verify string contains both

Property 4 (successful API confirms state) is better tested as an integration test since it depends on the actual API response shape.

### Unit Tests (Example-Based)

Focus on specific scenarios and edge cases not covered by property tests:

- **Drag initiation**: Verify `dataTransfer.setData('text/plain', id)` and `effectAllowed = 'move'`
- **Visual feedback**: Verify CSS classes toggle correctly for drag states
- **Column highlights**: Verify each column gets its specific glow color
- **Empty column placeholder**: Verify "Solte aqui" appears when dragging over empty column
- **Notification auto-dismiss**: Verify 5-second timer and manual dismiss
- **Touch long-press**: Verify 500ms threshold activates drag, shorter does not
- **Touch scroll prevention**: Verify `touch-action: none` during active touch drag
- **Keyboard activation**: Verify Enter/Space on arrow buttons triggers status change
- **Aria attributes**: Verify `aria-roledescription="draggable item"` is present
- **Focus indicators**: Verify `focus-visible:ring-2` classes on arrow buttons
- **Timeout abort**: Verify AbortController fires at 10 seconds

### Integration Tests

- Full drop flow with mocked API success → task moves to target column
- Full drop flow with mocked API failure → task reverts, notification appears
- Touch drag flow end-to-end with mocked API
- Status change via keyboard arrow buttons with mocked API

### Test File Structure

```
test/
├── kanban-drag-drop/
│   ├── validateDragData.property.test.ts   # Property tests for validation
│   ├── optimisticUpdate.property.test.ts   # Property tests for state transitions
│   ├── announcement.property.test.ts       # Property tests for announcements
│   ├── dragDrop.unit.test.ts               # Unit tests for UI behavior
│   ├── touchDrag.unit.test.ts              # Unit tests for touch support
│   └── kanbanBoard.integration.test.ts     # Integration tests
```

