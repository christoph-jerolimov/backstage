/*
 * Copyright 2026 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useApiHolder } from '@backstage/core-plugin-api';
import {
  SCAFFOLDER_TASK_SIGNAL_CHANNEL,
  ScaffolderTaskSignal,
} from '@backstage/plugin-scaffolder-common';
import { ScaffolderTask } from '@backstage/plugin-scaffolder-react';
import { signalApiRef } from '@backstage/plugin-signals-react';
import debounce from 'lodash/debounce';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** @internal */
export type TaskList = { tasks: ScaffolderTask[]; totalTasks?: number };

/** Delay used to batch several created tasks into a single reload. */
const SIGNAL_RELOAD_DELAY_MS = 500;

/** The current page is reloaded every 10 seconds for a minute, 6 times. */
const PAGE_RELOAD_INTERVAL_MS = 10_000;
const PAGE_RELOAD_COUNT = 6;

/**
 * Open and processing tasks are reloaded after these delays, which covers
 * roughly the first 20 seconds after the tasks were loaded.
 */
const TASK_RELOAD_DELAYS_MS = [2_000, 3_000, 5_000, 5_000, 5_000];

/**
 * Coming back to the tab usually fires both a visibility change and a focus
 * event, which should only restart the reloads once.
 */
const RESTART_THROTTLE_MS = 1_000;

const isActive = (task: ScaffolderTask) =>
  task.status === 'open' || task.status === 'processing';

/**
 * Keeps a page of tasks up to date.
 *
 * Without any further interaction, the tasks are reloaded for a bounded amount
 * of time so that the page never polls endlessly:
 *
 * - The current page is reloaded every 10 seconds for a minute, 6 times.
 * - Each open or processing task is reloaded after 2, 3, 5, 5 and 5 seconds,
 *   until it is done.
 *
 * Both start over whenever the tasks are loaded again, for example when the
 * filter or page changes, and when the browser tab gets the focus again, which
 * also reloads the page right away. While the tab is hidden nothing is
 * reloaded.
 *
 * With the signals plugin installed, status changes of the visible tasks are
 * also applied as soon as they happen, and new tasks reload the first page.
 *
 * @internal
 */
export function useLiveTaskList(options: {
  tasks: TaskList | undefined;
  page: number;
  fetchTasks: () => Promise<TaskList>;
  fetchTask: (taskId: string) => Promise<ScaffolderTask>;
}): TaskList | undefined {
  const { tasks, page, fetchTasks, fetchTask } = options;
  const signalApi = useApiHolder().get(signalApiRef);

  // Start over from the fetched tasks whenever they are loaded again
  const [liveTasks, setLiveTasks] = useState(tasks);
  const [loadedTasks, setLoadedTasks] = useState(tasks);
  if (tasks !== loadedTasks) {
    setLoadedTasks(tasks);
    setLiveTasks(tasks);
  }

  // Used to drop reload results that arrive after the page, page size or
  // filter has changed.
  const fetchTasksRef = useRef(fetchTasks);
  fetchTasksRef.current = fetchTasks;
  const fetchTaskRef = useRef(fetchTask);
  fetchTaskRef.current = fetchTask;

  const reloadPage = useCallback(() => {
    const currentFetchTasks = fetchTasksRef.current;
    currentFetchTasks().then(
      result => {
        if (fetchTasksRef.current === currentFetchTasks) {
          setLiveTasks(result);
        }
      },
      () => {
        // Keep showing the current tasks, a later reload will try again
      },
    );
  }, []);

  const updateTask = useCallback((taskId: string, update: ScaffolderTask) => {
    setLiveTasks(prev => {
      if (!prev?.tasks.some(task => task.id === taskId)) {
        return prev;
      }
      return {
        ...prev,
        tasks: prev.tasks.map(task => (task.id === taskId ? update : task)),
      };
    });
  }, []);

  // Restart the reloads when the tab is shown or focused again
  const [isVisible, setVisible] = useState(
    () => document.visibilityState !== 'hidden',
  );
  const [restartCount, setRestartCount] = useState(0);
  const lastRestartRef = useRef(0);
  useEffect(() => {
    const restart = () => {
      if (Date.now() - lastRestartRef.current < RESTART_THROTTLE_MS) {
        return;
      }
      lastRestartRef.current = Date.now();
      reloadPage();
      setRestartCount(count => count + 1);
    };
    const onVisibilityChange = () => {
      const visible = document.visibilityState !== 'hidden';
      setVisible(visible);
      if (visible) {
        restart();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', restart);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', restart);
    };
  }, [reloadPage]);

  // Pending reloads of single tasks, by task id. A task stays in here once
  // its reloads are used up, so that they are not started again until the
  // next restart.
  const taskReloadsRef = useRef(new Map<string, number | undefined>());
  const isRunning = isVisible && tasks !== undefined;

  // Reload the current page, and reset the task reloads on every restart
  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }
    const taskReloads = taskReloadsRef.current;
    let pageReloadCount = 0;
    const pageTimer = window.setInterval(() => {
      pageReloadCount += 1;
      if (pageReloadCount >= PAGE_RELOAD_COUNT) {
        window.clearInterval(pageTimer);
      }
      reloadPage();
    }, PAGE_RELOAD_INTERVAL_MS);

    return () => {
      window.clearInterval(pageTimer);
      for (const timer of taskReloads.values()) {
        window.clearTimeout(timer);
      }
      taskReloads.clear();
    };
  }, [isRunning, tasks, restartCount, reloadPage]);

  // Reload the open and processing tasks of the current page
  const activeTaskIds = (liveTasks?.tasks ?? [])
    .filter(isActive)
    .map(task => task.id)
    .join(',');
  useEffect(() => {
    if (!isRunning) {
      return;
    }
    const taskReloads = taskReloadsRef.current;
    const activeIds = new Set(activeTaskIds ? activeTaskIds.split(',') : []);

    // Stop reloading tasks that are done or no longer shown. They are kept in
    // the map, so that a page reload that still returns an older status does
    // not start their reloads over.
    for (const [taskId, timer] of taskReloads) {
      if (!activeIds.has(taskId) && timer !== undefined) {
        window.clearTimeout(timer);
        taskReloads.set(taskId, undefined);
      }
    }

    const scheduleReload = (taskId: string, attempt: number) => {
      if (attempt >= TASK_RELOAD_DELAYS_MS.length) {
        taskReloads.set(taskId, undefined);
        return;
      }
      const timer = window.setTimeout(() => {
        const currentFetchTasks = fetchTasksRef.current;
        Promise.resolve()
          .then(() => fetchTaskRef.current(taskId))
          .then(
            task => {
              // Ignore results for a page that is no longer shown, or for a
              // task whose reloads were stopped in the meantime
              if (
                fetchTasksRef.current !== currentFetchTasks ||
                taskReloads.get(taskId) !== timer
              ) {
                return;
              }
              updateTask(taskId, task);
              if (isActive(task)) {
                scheduleReload(taskId, attempt + 1);
              } else {
                taskReloads.set(taskId, undefined);
              }
            },
            () => {
              if (taskReloads.get(taskId) === timer) {
                taskReloads.set(taskId, undefined);
              }
            },
          );
      }, TASK_RELOAD_DELAYS_MS[attempt]);
      taskReloads.set(taskId, timer);
    };

    for (const taskId of activeIds) {
      if (!taskReloads.has(taskId)) {
        scheduleReload(taskId, 0);
      }
    }
    // The task reloads are cleared by the page reload effect above, so that
    // tasks that stay active keep their remaining reloads.
  }, [isRunning, activeTaskIds, tasks, restartCount, updateTask]);

  // Signals: reload the first page when new tasks are created
  const reloadForNewTasks = useMemo(
    () =>
      debounce(() => {
        // A hidden tab reloads the page when it is shown again
        if (document.visibilityState !== 'hidden') {
          reloadPage();
        }
      }, SIGNAL_RELOAD_DELAY_MS),
    [reloadPage],
  );
  useEffect(() => () => reloadForNewTasks.cancel(), [reloadForNewTasks]);

  // The latest handler is kept in a ref so that the subscription does not need
  // to be renewed whenever the page changes.
  const onSignalRef = useRef<(signal: ScaffolderTaskSignal) => void>();
  onSignalRef.current = signal => {
    if (signal.type === 'created') {
      if (page === 0) {
        reloadForNewTasks();
      } else {
        setLiveTasks(
          prev => prev && { ...prev, totalTasks: (prev.totalTasks ?? 0) + 1 },
        );
      }
      return;
    }

    setLiveTasks(prev => {
      if (!prev?.tasks.some(task => task.id === signal.taskId)) {
        return prev;
      }
      return {
        ...prev,
        tasks: prev.tasks.map(task =>
          task.id === signal.taskId ? { ...task, status: signal.status } : task,
        ),
      };
    });
  };

  useEffect(() => {
    if (!signalApi) {
      return undefined;
    }
    // Subscribing directly rather than through useSignal, as that only keeps
    // the last message and could drop signals that arrive in quick succession.
    const { unsubscribe } = signalApi.subscribe<ScaffolderTaskSignal>(
      SCAFFOLDER_TASK_SIGNAL_CHANNEL,
      signal => onSignalRef.current?.(signal),
    );
    return unsubscribe;
  }, [signalApi]);

  return liveTasks;
}
