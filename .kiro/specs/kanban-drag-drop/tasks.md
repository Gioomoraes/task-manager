# Implementation Plan: Kanban Drag and Drop

## Overview

This plan implements a production-quality drag-and-drop experience for the Kanban board. The approach is incremental: first establish types and pure validation logic, then build custom hooks (useDragDrop, useTouchDrag, useNotification), then integrate into existing components (App.tsx, KanbanBoard.tsx, TaskCard.tsx), and finally wire everything together with accessibility and visual feedback. No backend changes are required — the existing PATCH /api/tasks/:id/status endpoint is sufficient.

## Tasks

- [x] 1. Add types, validation logic, and update API layer
  - [x] 1.1 Add new types and column configuration to `src/client/types.ts`
    - Add `Status` type alias (`'todo' | 'in_progress' | 'done'`)
    - Add `DragDropState` interface
    - Add `NotificationState` interface
    - Add `COLUMN_CONFIG` constant with title, accentColor, and glowColor per status
    - _Requirements: 2.4, 3.1_

  - [x] 1.2 Implement `validateDragData` pure function in `src/client/utils/validateDragData.ts`
    - Create the file with the pure validation function as specified in the design
    - Reject empty, whitespace-only, non-integer, non-positive, unknown task IDs, and same-column drops
    - Return discriminated union `{ valid: false } | { valid: true; taskId: number }`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 1.3 Update `updateTaskStatus` in `src/client/api.ts` to accept an optional `AbortSignal`
    - Add `signal?: AbortSignal` parameter
    - Pass signal to the fetch options
    - Add `!res.ok` check that throws an Error with the status code
    - _Requirements: 3.1, 4.3, 4.4_

  - [x]* 1.4 Write property tests for `validateDragData` in `test/kanban-drag-drop/validateDragData.property.test.ts`
    - **Property 1: Invalid drag data is always rejected**
    - **Validates: Requirements 6.1, 6.2, 6.4**
    - Use fast-check to generate arbitrary strings (empty, whitespace, non-numeric, negative, unknown IDs)
    - Verify all return `{ valid: false }`

  - [x]* 1.5 Write property test for same-column no-op in `test/kanban-drag-drop/validateDragData.property.test.ts`
    - **Property 2: Same-column drop is a no-op**
    - **Validates: Requirements 2.6, 3.4, 6.3**
    - Use fast-check to generate a task and a target status matching the task's current status
    - Verify returns `{ valid: false }`

- [x] 2. Implement custom hooks
  - [x] 2.1 Implement `useNotification` hook in `src/client/hooks/useNotification.ts`
    - Manage single notification state with message, type, and auto-dismiss timer (5 seconds)
    - Expose `showNotification`, `dismissNotification`, and current `notification`
    - New notification replaces any existing one and resets the timer
    - _Requirements: 4.2, 8.2, 8.4_

  - [x] 2.2 Implement `useDragDrop` hook in `src/client/hooks/useDragDrop.ts`
    - Accept tasks array, onTasksChange callback, onError callback, onStatusAnnounce callback
    - Implement `handleDragOver`, `handleDragLeave`, `handleDrop`
    - On drop: validate with `validateDragData`, optimistically update tasks, call API with 10s AbortController timeout
    - On success: confirm with server data
    - On failure/timeout: revert to pre-drop state, call onError with appropriate message
    - Call onStatusAnnounce with task title and column name on success
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 4.1, 4.3, 4.4, 6.1, 6.2, 6.3, 6.4, 8.1, 8.2, 8.4_

  - [x] 2.3 Implement `useTouchDrag` hook in `src/client/hooks/useTouchDrag.ts`
    - Handle `pointerdown` with 500ms long-press timer
    - Cancel if pointer moves > 10px before timer fires (scroll gesture)
    - On timer fire: enter drag mode, prevent scrolling, create visual clone
    - On `pointermove`: update clone position, detect column via `elementFromPoint`
    - On `pointerup`: trigger drop if over valid column, otherwise cancel
    - On `pointercancel`: reset state
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x]* 2.4 Write property tests for optimistic update logic in `test/kanban-drag-drop/optimisticUpdate.property.test.ts`
    - **Property 3: Optimistic update moves task synchronously**
    - **Validates: Requirements 8.1**
    - Use fast-check to generate a task with status S1 and a different target status S2
    - Verify that after drop handler executes, local tasks array has the task with status S2

  - [x]* 2.5 Write property test for rollback in `test/kanban-drag-drop/optimisticUpdate.property.test.ts`
    - **Property 5: API failure triggers rollback to original state**
    - **Validates: Requirements 3.3, 4.1, 4.3, 8.2, 8.4**
    - Use fast-check to generate a task moved to a different status with a simulated API error
    - Verify the tasks array reverts to its pre-drop state

- [x] 3. Checkpoint - Validate hooks and validation logic
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement new UI components
  - [x] 4.1 Create `Notification.tsx` component in `src/client/components/Notification.tsx`
    - Accept `message`, `type` ('error' | 'success'), `onDismiss`, optional `autoDismissMs` (default 5000)
    - Render dismissible toast at top-right of board area
    - Use `role="alert"` for screen reader announcement
    - Style with red accent for errors, green for success
    - Include X button for manual dismiss
    - _Requirements: 4.2, 8.2_

  - [x] 4.2 Create `StatusAnnouncer.tsx` component in `src/client/components/StatusAnnouncer.tsx`
    - Accept `announcement: string | null`
    - Render visually-hidden `aria-live="assertive"` region
    - Update text content when announcement changes
    - _Requirements: 5.3_

  - [x]* 4.3 Write property test for announcement content in `test/kanban-drag-drop/announcement.property.test.ts`
    - **Property 6: Status announcement contains task title and destination column name**
    - **Validates: Requirements 5.3**
    - Use fast-check to generate arbitrary task titles and target statuses
    - Verify the announcement string contains both the title and the human-readable column name from COLUMN_CONFIG

- [x] 5. Integrate into existing components
  - [x] 5.1 Update `TaskCard.tsx` with accessibility attributes
    - Add `aria-roledescription="draggable item"` to the card root element
    - Ensure focus-visible ring on status-change arrow buttons has 3:1 contrast ratio
    - No structural changes to existing drag start/end logic
    - _Requirements: 5.1, 5.2, 5.4, 1.1, 1.2, 1.3, 1.4_

  - [x] 5.2 Update `KanbanBoard.tsx` to use `useDragDrop` and `useTouchDrag` hooks
    - Replace inline drag handlers with `useDragDrop` hook
    - Integrate `useTouchDrag` for mobile support
    - Render `StatusAnnouncer` component
    - Render `Notification` component when notification state is present
    - Add column `data-status` attributes for touch drag target detection
    - Pass touch event handlers to card containers
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 7.1, 7.2, 7.3, 7.4_

  - [x] 5.3 Update `App.tsx` with optimistic status change flow
    - Replace `handleStatusChange` with optimistic version using `useDragDrop` pattern
    - Integrate `useNotification` hook for error/success feedback
    - Pass optimistic handler and notification state to KanbanBoard
    - Update tasks state locally before awaiting API, revert on failure
    - _Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 8.1, 8.2, 8.3, 8.4_

- [x] 6. Checkpoint - Full integration validation
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Add unit and integration tests
  - [x]* 7.1 Write unit tests for UI behavior in `test/kanban-drag-drop/dragDrop.unit.test.ts`
    - Test drag initiation sets correct dataTransfer data and effectAllowed
    - Test visual feedback CSS classes toggle for drag states
    - Test column highlight colors per status
    - Test empty column "Solte aqui" placeholder during drag
    - Test notification auto-dismiss after 5 seconds
    - Test notification manual dismiss via X button
    - Test keyboard activation (Enter/Space) on arrow buttons
    - Test aria-roledescription attribute presence
    - Test focus-visible ring classes on arrow buttons
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 4.2, 5.1, 5.2, 5.4_

  - [x]* 7.2 Write unit tests for touch drag in `test/kanban-drag-drop/touchDrag.unit.test.ts`
    - Test 500ms long-press threshold activates drag
    - Test shorter press does not activate drag
    - Test scroll prevention (touch-action: none) during active drag
    - Test cancel on pointer move > 10px before timer
    - Test drop outside valid column cancels operation
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [x]* 7.3 Write integration tests in `test/kanban-drag-drop/kanbanBoard.integration.test.ts`
    - Test full drop flow with mocked API success: task moves to target column
    - Test full drop flow with mocked API failure: task reverts, notification appears
    - Test 10-second timeout triggers abort and revert
    - Test status change via keyboard arrow buttons with mocked API
    - _Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.1, 8.1, 8.2, 8.4_

- [x] 8. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document using fast-check
- Unit tests validate specific examples and edge cases
- No backend changes are needed — the existing PATCH /api/tasks/:id/status endpoint is used as-is
- The project uses Bun's test runner (`bun test`) — no additional test framework setup required
- fast-check must be installed as a dev dependency for property-based tests

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["1.4", "1.5", "2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3"] },
    { "id": 3, "tasks": ["2.4", "2.5", "4.1", "4.2"] },
    { "id": 4, "tasks": ["4.3", "5.1"] },
    { "id": 5, "tasks": ["5.2", "5.3"] },
    { "id": 6, "tasks": ["7.1", "7.2", "7.3"] }
  ]
}
```
