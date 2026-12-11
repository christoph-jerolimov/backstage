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

import { TestApiProvider } from '@backstage/test-utils';
import { ScaffolderTask } from '@backstage/plugin-scaffolder-react';
import { act, renderHook } from '@testing-library/react';
import { PropsWithChildren } from 'react';
import { TaskList, useLiveTaskList } from './useLiveTaskList';

const createTask = (
  id: string,
  status: ScaffolderTask['status'],
): ScaffolderTask => ({
  id,
  spec: {} as ScaffolderTask['spec'],
  status,
  createdAt: '',
});

const wrapper = ({ children }: PropsWithChildren<{}>) => (
  <TestApiProvider apis={[]}>{children}</TestApiProvider>
);

describe('useLiveTaskList', () => {
  let visibilityState: DocumentVisibilityState = 'visible';

  beforeAll(() => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibilityState,
    });
  });

  beforeEach(() => {
    jest.useFakeTimers();
    visibilityState = 'visible';
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

  it('reloads the page and the running tasks a limited number of times', async () => {
    const tasks: TaskList = {
      tasks: [
        createTask('running-task', 'processing'),
        createTask('done-task', 'completed'),
      ],
      totalTasks: 2,
    };
    const fetchTasks = jest.fn().mockResolvedValue(tasks);
    const fetchTask = jest
      .fn()
      .mockResolvedValue(createTask('running-task', 'processing'));

    const { result } = renderHook(
      () => useLiveTaskList({ tasks, page: 0, fetchTasks, fetchTask }),
      { wrapper },
    );
    expect(result.current).toBe(tasks);

    // The running task is reloaded after 2, 3, 5, 5 and 5 seconds
    await advance(2_000);
    expect(fetchTask).toHaveBeenCalledTimes(1);
    expect(fetchTask).toHaveBeenCalledWith('running-task');
    await advance(3_000);
    expect(fetchTask).toHaveBeenCalledTimes(2);
    await advance(15_000);
    expect(fetchTask).toHaveBeenCalledTimes(5);

    // The page is reloaded every 10 seconds for a minute, 6 times
    expect(fetchTasks).toHaveBeenCalledTimes(2);
    await advance(40_000);
    expect(fetchTasks).toHaveBeenCalledTimes(6);

    // And then nothing is reloaded anymore
    await advance(120_000);
    expect(fetchTasks).toHaveBeenCalledTimes(6);
    expect(fetchTask).toHaveBeenCalledTimes(5);

    // Focusing the tab reloads the page right away and starts over, and a
    // task that is done is no longer reloaded
    fetchTask.mockResolvedValue(createTask('running-task', 'completed'));
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(fetchTasks).toHaveBeenCalledTimes(7);
    await advance(2_000);
    expect(fetchTask).toHaveBeenCalledTimes(6);
    expect(result.current?.tasks[0].status).toBe('completed');
    // Also not when a page reload still returns the older status
    await advance(10_000);
    await advance(10_000);
    await advance(10_000);
    expect(fetchTask).toHaveBeenCalledTimes(6);
    expect(fetchTasks).toHaveBeenCalledTimes(10);

    // Nothing is reloaded while the tab is hidden
    await act(async () => {
      visibilityState = 'hidden';
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await advance(120_000);
    expect(fetchTasks).toHaveBeenCalledTimes(10);

    // Showing the tab again reloads the page right away and starts over
    await act(async () => {
      visibilityState = 'visible';
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(fetchTasks).toHaveBeenCalledTimes(11);
    await advance(10_000);
    expect(fetchTasks).toHaveBeenCalledTimes(12);
  });

  it('starts over when the tasks are loaded again', async () => {
    const firstPage: TaskList = {
      tasks: [createTask('first-task', 'processing')],
    };
    const secondPage: TaskList = {
      tasks: [createTask('second-task', 'open')],
    };
    const fetchTasks = jest.fn().mockResolvedValue(firstPage);
    const fetchTask = jest.fn(async (id: string) => createTask(id, 'open'));

    const { rerender, result } = renderHook(
      ({ tasks }) => useLiveTaskList({ tasks, page: 0, fetchTasks, fetchTask }),
      { wrapper, initialProps: { tasks: firstPage } },
    );

    await advance(8_000);
    expect(fetchTasks).toHaveBeenCalledTimes(0);
    expect(fetchTask.mock.calls).toEqual([['first-task'], ['first-task']]);

    // For example after a filter change, the reloads start over for the new
    // tasks, and the old tasks are no longer reloaded
    fetchTask.mockClear();
    rerender({ tasks: secondPage });
    expect(result.current).toBe(secondPage);
    await advance(8_000);
    expect(fetchTasks).toHaveBeenCalledTimes(0);
    expect(fetchTask.mock.calls).toEqual([['second-task'], ['second-task']]);
    await advance(2_000);
    expect(fetchTasks).toHaveBeenCalledTimes(1);
  });
});
