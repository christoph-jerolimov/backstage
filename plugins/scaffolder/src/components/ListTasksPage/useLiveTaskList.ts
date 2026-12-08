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
import { useEffect, useMemo, useRef, useState } from 'react';

/** @internal */
export type TaskList = { tasks: ScaffolderTask[]; totalTasks?: number };

/** Delay used to batch several created tasks into a single refetch. */
const REFRESH_DELAY_MS = 500;

/**
 * Keeps a page of tasks up to date using the scaffolder task signals.
 *
 * Status changes of the visible tasks are applied in place, without fetching
 * anything. New tasks only trigger a refetch while the first page is shown,
 * as other pages would just shift by one row; on those pages only the total
 * count is updated. Refetches are debounced and postponed while the browser
 * tab is hidden.
 *
 * Without the signals plugin installed in the app, the given tasks are
 * returned unchanged.
 *
 * @internal
 */
export function useLiveTaskList(options: {
  tasks: TaskList | undefined;
  page: number;
  fetchTasks: () => Promise<TaskList>;
}): TaskList | undefined {
  const { tasks, page, fetchTasks } = options;
  const signalApi = useApiHolder().get(signalApiRef);

  // Start over from the fetched tasks whenever they are loaded again
  const [liveTasks, setLiveTasks] = useState(tasks);
  const [loadedTasks, setLoadedTasks] = useState(tasks);
  if (tasks !== loadedTasks) {
    setLoadedTasks(tasks);
    setLiveTasks(tasks);
  }

  // Used to drop refetch results that arrive after the page, page size or
  // filter has changed.
  const fetchTasksRef = useRef(fetchTasks);
  fetchTasksRef.current = fetchTasks;

  const refresh = useMemo(() => {
    let isStale = false;

    const run = debounce(() => {
      if (document.visibilityState === 'hidden') {
        isStale = true;
        return;
      }
      fetchTasks().then(
        result => {
          if (fetchTasksRef.current === fetchTasks) {
            setLiveTasks(result);
          }
        },
        () => {
          // Keep showing the current tasks, the next signal or page change
          // will try again.
        },
      );
    }, REFRESH_DELAY_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isStale) {
        isStale = false;
        run();
      }
    };

    return { run, onVisibilityChange };
  }, [fetchTasks]);

  useEffect(() => {
    document.addEventListener('visibilitychange', refresh.onVisibilityChange);
    return () => {
      refresh.run.cancel();
      document.removeEventListener(
        'visibilitychange',
        refresh.onVisibilityChange,
      );
    };
  }, [refresh]);

  // The latest handler is kept in a ref so that the subscription does not need
  // to be renewed whenever the page changes.
  const onSignalRef = useRef<(signal: ScaffolderTaskSignal) => void>();
  onSignalRef.current = signal => {
    if (signal.type === 'created') {
      if (page === 0) {
        refresh.run();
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
