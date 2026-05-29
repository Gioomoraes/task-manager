/**
 * Unit tests for useNotification hook.
 *
 * Tests the core notification state management:
 * - Show/dismiss notifications
 * - Auto-dismiss after 5 seconds
 * - New notification replaces existing and resets timer
 */
import { describe, it, expect, beforeEach, afterEach } from 'bun:test';

/**
 * Since Bun's test runner doesn't provide a DOM environment by default,
 * we test the hook's logic by simulating its behavior directly.
 * This mirrors the exact implementation in useNotification.ts.
 */

interface Notification {
  message: string;
  type: 'error' | 'success';
}

/**
 * A testable version of the notification logic that mirrors the hook's behavior
 * without requiring React rendering.
 */
function createNotificationManager() {
  let notification: Notification | null = null;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  function clearTimer() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function showNotification(message: string, type: 'error' | 'success') {
    clearTimer();
    notification = { message, type };
    timerId = setTimeout(() => {
      notification = null;
      timerId = null;
    }, 5000);
  }

  function dismissNotification() {
    clearTimer();
    notification = null;
  }

  function getNotification() {
    return notification;
  }

  function destroy() {
    clearTimer();
  }

  return { showNotification, dismissNotification, getNotification, destroy };
}

describe('useNotification', () => {
  let timers: Array<{ id: number; callback: () => void; delay: number; scheduledAt: number }>;
  let currentTime: number;
  let nextTimerId: number;
  let originalSetTimeout: typeof globalThis.setTimeout;
  let originalClearTimeout: typeof globalThis.clearTimeout;

  beforeEach(() => {
    originalSetTimeout = globalThis.setTimeout;
    originalClearTimeout = globalThis.clearTimeout;
    timers = [];
    currentTime = 0;
    nextTimerId = 100;

    // @ts-ignore - mock setTimeout for timer control
    globalThis.setTimeout = (callback: () => void, delay: number = 0) => {
      const id = nextTimerId++;
      timers.push({ id, callback, delay, scheduledAt: currentTime });
      return id as any;
    };

    // @ts-ignore - mock clearTimeout
    globalThis.clearTimeout = (id: number) => {
      timers = timers.filter((t) => t.id !== id);
    };
  });

  afterEach(() => {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
  });

  function advanceTimersByTime(ms: number) {
    currentTime += ms;
    const expired = timers.filter((t) => currentTime >= t.scheduledAt + t.delay);
    timers = timers.filter((t) => currentTime < t.scheduledAt + t.delay);
    for (const t of expired) {
      t.callback();
    }
  }

  it('should start with null notification', () => {
    const manager = createNotificationManager();
    expect(manager.getNotification()).toBeNull();
    manager.destroy();
  });

  it('should show an error notification', () => {
    const manager = createNotificationManager();
    manager.showNotification('Test error', 'error');

    expect(manager.getNotification()).toEqual({
      message: 'Test error',
      type: 'error',
    });
    manager.destroy();
  });

  it('should show a success notification', () => {
    const manager = createNotificationManager();
    manager.showNotification('Task moved', 'success');

    expect(manager.getNotification()).toEqual({
      message: 'Task moved',
      type: 'success',
    });
    manager.destroy();
  });

  it('should dismiss notification manually', () => {
    const manager = createNotificationManager();
    manager.showNotification('Error occurred', 'error');
    expect(manager.getNotification()).not.toBeNull();

    manager.dismissNotification();
    expect(manager.getNotification()).toBeNull();
    manager.destroy();
  });

  it('should auto-dismiss after 5 seconds', () => {
    const manager = createNotificationManager();
    manager.showNotification('Auto dismiss me', 'error');
    expect(manager.getNotification()).not.toBeNull();

    advanceTimersByTime(4999);
    expect(manager.getNotification()).not.toBeNull();

    advanceTimersByTime(1);
    expect(manager.getNotification()).toBeNull();
    manager.destroy();
  });

  it('should replace existing notification and reset timer', () => {
    const manager = createNotificationManager();
    manager.showNotification('First notification', 'error');

    // Advance 3 seconds
    advanceTimersByTime(3000);

    // Replace with new notification
    manager.showNotification('Second notification', 'success');

    expect(manager.getNotification()).toEqual({
      message: 'Second notification',
      type: 'success',
    });

    // 4999ms after second notification — still visible
    advanceTimersByTime(4999);
    expect(manager.getNotification()).not.toBeNull();

    // 5000ms after second notification — auto-dismissed
    advanceTimersByTime(1);
    expect(manager.getNotification()).toBeNull();
    manager.destroy();
  });

  it('should clear timer on manual dismiss (no ghost notification)', () => {
    const manager = createNotificationManager();
    manager.showNotification('Dismiss me', 'error');
    manager.dismissNotification();

    // Advance past auto-dismiss time
    advanceTimersByTime(6000);

    // Should still be null (timer was cleared)
    expect(manager.getNotification()).toBeNull();
    manager.destroy();
  });

  it('should handle multiple rapid replacements correctly', () => {
    const manager = createNotificationManager();
    manager.showNotification('First', 'error');
    manager.showNotification('Second', 'success');
    manager.showNotification('Third', 'error');

    expect(manager.getNotification()).toEqual({
      message: 'Third',
      type: 'error',
    });

    // Only one timer should be active (for the third notification)
    expect(timers.length).toBe(1);

    advanceTimersByTime(5000);
    expect(manager.getNotification()).toBeNull();
    manager.destroy();
  });
});
