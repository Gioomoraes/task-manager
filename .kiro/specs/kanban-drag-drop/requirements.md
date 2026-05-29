# Requirements Document

## Introduction

This feature enhances the Kanban board in the Task Manager application with a polished drag-and-drop experience. Users will be able to move task cards between columns (A Fazer, Em Progresso, Concluída) by dragging them, triggering a status change persisted to the backend. The implementation builds on the existing HTML5 Drag and Drop API foundation already present in the codebase, improving visual feedback, accessibility, error handling, and touch device support.

## Glossary

- **Kanban_Board**: The React component (`KanbanBoard.tsx`) that displays tasks organized in three status columns
- **Task_Card**: The React component (`TaskCard.tsx`) representing an individual task rendered inside a Kanban column
- **Column**: A vertical section of the Kanban_Board representing one of the three statuses: todo, in_progress, or done
- **Drag_Source**: The Task_Card currently being dragged by the user
- **Drop_Target**: The Column where the user intends to release the Drag_Source
- **Status_API**: The backend endpoint (PATCH `/api/tasks/:id/status`) responsible for persisting task status changes
- **Drag_Handle**: The visual grip indicator (six-dot icon) on a Task_Card that signals the card is draggable

## Requirements

### Requirement 1: Initiate Drag Operation

**User Story:** As a user, I want to grab a task card and start dragging it, so that I can move it to a different status column.

#### Acceptance Criteria

1. WHEN the user initiates a drag gesture on a Task_Card, THE Kanban_Board SHALL start a drag operation with the task numeric ID stored in the drag data transfer using the "text/plain" format
2. WHILE a drag operation is active, THE Drag_Source SHALL display at 50% opacity and 1 degree clockwise rotation to indicate it is being moved
3. WHEN a drag operation is initiated on a Task_Card, THE Task_Card SHALL set the drag data transfer effectAllowed property to "move" to communicate the intended operation to the browser
4. WHEN a drag operation ends, THE Task_Card SHALL revert to full opacity and zero rotation regardless of whether the drop was successful or cancelled

### Requirement 2: Visual Feedback During Drag

**User Story:** As a user, I want clear visual cues while dragging a task, so that I can see where the task will be dropped.

#### Acceptance Criteria

1. WHILE a Task_Card is dragged over a Column, THE Drop_Target SHALL display a 2px ring border using the column's glow color and a semi-transparent background (surface-700 at 30% opacity) to indicate it can accept the drop
2. WHEN the Drag_Source leaves a Column boundary, THE Column SHALL remove the drop highlight immediately (within the next render cycle, no visible delay to the user)
3. WHILE a Task_Card is dragged over an empty Column (zero tasks), THE Column SHALL display a "Solte aqui" placeholder message styled with the column's accent color and a dashed border to guide the user
4. THE Kanban_Board SHALL display distinct highlight ring colors per Column: surface-400 at 30% opacity for todo, accent-secondary at 30% opacity for in_progress, and accent-primary at 30% opacity for done
5. WHILE a Task_Card is being dragged, THE Drag_Source card SHALL reduce its opacity to 50% and apply a slight rotation (1 degree) and scale reduction (95%) to visually distinguish it from stationary cards
6. IF a Task_Card is dragged over the Column matching its current status, THEN THE Column SHALL still display the drop highlight but THE Kanban_Board SHALL NOT trigger a status change on drop

### Requirement 3: Drop and Persist Status Change

**User Story:** As a user, I want to drop a task card into a different column, so that its status is updated and saved.

#### Acceptance Criteria

1. WHEN a Task_Card is dropped on a Column with a different status, THE Kanban_Board SHALL call the Status_API (PATCH /api/tasks/:id/status) with the task numeric identifier and the new status value, where valid status values are "todo", "in_progress", or "done"
2. WHEN the Status_API returns an HTTP 200 response containing the updated task entity, THE Kanban_Board SHALL move the Task_Card to the Drop_Target Column in the UI and reflect the updated task data
3. IF the Status_API returns a non-success response (HTTP 4xx or 5xx) or the network request fails, THEN THE Kanban_Board SHALL keep the Task_Card in its original Column, preserve the task's previous status, and display an error indication to the user within 1 second of failure detection
4. WHEN a Task_Card is dropped on the same Column it originated from, THE Kanban_Board SHALL take no action and preserve the current state
5. WHEN a drag operation is completed, THE Kanban_Board SHALL remove the column drop-target highlight and the card drag-state styling regardless of whether the drop was successful or failed

### Requirement 4: Error Handling on Status Update Failure

**User Story:** As a user, I want to be informed if a drag-and-drop status change fails, so that I know the task was not moved.

#### Acceptance Criteria

1. IF the Status_API returns an error response, THEN THE Kanban_Board SHALL revert the Task_Card to its original Column and original position within that Column within 500 milliseconds of receiving the error response
2. IF the Status_API returns an error response, THEN THE Kanban_Board SHALL display an error notification indicating the status change failed, visible for at least 5 seconds, and the user SHALL be able to dismiss the notification before the auto-dismiss duration elapses
3. IF a network error occurs during the status update (connection failure, DNS resolution failure, or no response received within 10 seconds), THEN THE Kanban_Board SHALL treat the operation as failed and revert the Task_Card to its original Column and position
4. IF the Status_API request does not receive a response within 10 seconds, THEN THE Kanban_Board SHALL abort the request and treat the operation as a network error

### Requirement 5: Keyboard Accessibility for Drag and Drop

**User Story:** As a user relying on keyboard navigation, I want to move tasks between columns without a mouse, so that the Kanban board is accessible.

#### Acceptance Criteria

1. THE Task_Card status-change arrow buttons SHALL be focusable via Tab key and activatable via Enter or Space key without requiring mouse interaction
2. THE Task_Card SHALL include an aria-roledescription of "draggable item" to communicate drag capability to assistive technologies
3. WHEN a task status changes via arrow button or drag operation, THE Kanban_Board SHALL announce the new status to screen readers via an aria-live region with politeness level "assertive", including the task title and the destination column name
4. WHILE a Task_Card status-change arrow button has keyboard focus, THE Task_Card SHALL display a visible focus indicator with a minimum contrast ratio of 3:1 against adjacent colors

### Requirement 6: Drag Data Validation

**User Story:** As a developer, I want the drop handler to validate incoming drag data, so that invalid or external drags do not corrupt application state.

#### Acceptance Criteria

1. WHEN a drop event provides drag data of type "text/plain" that is empty, contains whitespace-only content, or cannot be parsed as a positive integer, THE Kanban_Board SHALL ignore the drop, leave the task list and column assignments unchanged, and apply no visual state changes
2. WHEN a drop event provides drag data of type "text/plain" containing a positive integer that does not match the id of any task in the currently loaded task list, THE Kanban_Board SHALL ignore the drop and leave the task list and column assignments unchanged
3. WHEN a drop event provides drag data of type "text/plain" containing a valid task identifier that matches a task already assigned to the target column, THE Kanban_Board SHALL ignore the drop and issue no status change request
4. IF a drop event does not contain data of type "text/plain", THEN THE Kanban_Board SHALL ignore the drop and leave the task list and column assignments unchanged
5. WHEN a valid drop event is processed, THE Kanban_Board SHALL read only the "text/plain" data transfer type and SHALL disregard all other data transfer types present in the event

### Requirement 7: Touch Device Support

**User Story:** As a mobile user, I want to drag tasks on a touch screen, so that I can use the Kanban board on tablets and phones.

#### Acceptance Criteria

1. WHEN a user performs a long-press of at least 500 milliseconds on a Task_Card on a touch device, THE Kanban_Board SHALL initiate a drag operation and provide a visual indication that drag mode is active (such as scaling or elevation change on the card)
2. WHILE a touch drag is active, THE Kanban_Board SHALL provide the same visual feedback as pointer-based drag operations: reduced opacity and scale on the dragged card, and a highlight ring on the target column
3. WHILE a touch drag operation is active, THE Kanban_Board SHALL prevent page scrolling to avoid conflicting gestures
4. IF a user lifts their finger outside any valid drop column during a touch drag, THEN THE Kanban_Board SHALL cancel the drag operation and return the Task_Card to its original position without changing its status

### Requirement 8: Optimistic UI Update

**User Story:** As a user, I want the task to move immediately when I drop it, so that the interface feels responsive without waiting for the server.

#### Acceptance Criteria

1. WHEN a Task_Card is dropped on a valid Drop_Target, THE Kanban_Board SHALL update local state to render the Task_Card in the target Column within 100ms of the drop event, before the Status_API response is received
2. IF the Status_API returns a non-success response, THEN THE Kanban_Board SHALL revert the Task_Card to its original Column and position, and display a dismissible error notification indicating the status change failed, visible for at least 5 seconds
3. WHILE the Status_API request is in flight, THE Task_Card SHALL remain clickable, draggable, and editable in its new Column without displaying loading indicators, opacity changes, or layout shifts on the card itself
4. IF the Status_API request does not respond within 10 seconds, THEN THE Kanban_Board SHALL treat the request as failed, revert the Task_Card to its original Column, and display a dismissible error notification indicating a timeout occurred
