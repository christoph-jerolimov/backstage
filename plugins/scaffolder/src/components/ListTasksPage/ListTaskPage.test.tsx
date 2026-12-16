/*
 * Copyright 2022 The Backstage Authors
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

import {
  renderInTestApp,
  TestApiProvider,
  mockApis,
} from '@backstage/test-utils';
import { catalogApiRef, entityRouteRef } from '@backstage/plugin-catalog-react';
import { catalogApiMock } from '@backstage/plugin-catalog-react/testUtils';
import { identityApiRef } from '@backstage/core-plugin-api';
import { ListTasksPage } from './ListTasksPage';
import {
  ScaffolderApi,
  scaffolderApiRef,
} from '@backstage/plugin-scaffolder-react';
import { act, fireEvent, screen } from '@testing-library/react';
import { rootRouteRef } from '../../routes';
import { permissionApiRef } from '@backstage/plugin-permission-react';
import { signalApiRef } from '@backstage/plugin-signals-react';
import { ScaffolderTaskSignal } from '@backstage/plugin-scaffolder-common';

describe('<ListTasksPage />', () => {
  const catalogApi = catalogApiMock.mock();

  const identityApi = mockApis.identity();

  const scaffolderApiMock: jest.Mocked<Required<ScaffolderApi>> = {
    scaffold: jest.fn(),
    getTemplateParameterSchema: jest.fn(),
    listTasks: jest.fn(),
    getTask: jest.fn(),
  } as any;

  const mockPermissionApi = { authorize: jest.fn() };

  it('should render the page', async () => {
    scaffolderApiMock.listTasks.mockResolvedValue({ tasks: [], totalTasks: 0 });

    const { getByText } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [identityApiRef, identityApi],
          [scaffolderApiRef, scaffolderApiMock],
          [permissionApiRef, mockPermissionApi],
        ]}
      >
        <ListTasksPage />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
          '/root': rootRouteRef,
        },
      },
    );

    expect(getByText('List template tasks')).toBeInTheDocument();
    expect(getByText('All tasks that have been started')).toBeInTheDocument();
    expect(getByText('Tasks')).toBeInTheDocument();
  });

  it('should render the task I am owner', async () => {
    scaffolderApiMock.listTasks.mockResolvedValue({
      tasks: [
        {
          id: 'a-random-id',
          spec: {
            user: { ref: 'user:default/foo' },
            templateInfo: {
              entityRef: 'template:default/test',
            },
          } as any,
          status: 'completed',
          createdAt: '',
          lastHeartbeatAt: '',
        },
      ],
      totalTasks: 1,
    });

    scaffolderApiMock.getTemplateParameterSchema.mockResolvedValue({
      title: 'One Template',
      steps: [],
    });

    const { getByText, findByText } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [identityApiRef, identityApi],
          [scaffolderApiRef, scaffolderApiMock],
          [permissionApiRef, mockPermissionApi],
        ]}
      >
        <ListTasksPage />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
          '/root': rootRouteRef,
        },
      },
    );

    expect(scaffolderApiMock.listTasks).toHaveBeenCalledWith({
      filterByOwnership: 'owned',
      limit: 5,
      offset: 0,
    });
    expect(getByText('List template tasks')).toBeInTheDocument();
    expect(getByText('All tasks that have been started')).toBeInTheDocument();
    expect(getByText('Tasks')).toBeInTheDocument();
    expect(await findByText('One Template')).toBeInTheDocument();
    expect(await findByText('foo')).toBeInTheDocument();
  });

  it('should render all tasks', async () => {
    scaffolderApiMock.listTasks
      .mockResolvedValue({
        tasks: [
          {
            id: 'a-random-id',
            spec: {
              user: { ref: 'user:default/foo' },
              templateInfo: {
                entityRef: 'template:default/mock',
              },
            } as any,
            status: 'completed',
            createdAt: '',
            lastHeartbeatAt: '',
          },
        ],
        totalTasks: 1,
      })
      .mockResolvedValue({
        tasks: [
          {
            id: 'b-random-id',
            spec: {
              templateInfo: {
                entityRef: 'template:default/mock',
              },
              user: {
                ref: 'user:default/boo',
              },
            } as any,
            status: 'completed',
            createdAt: '',
            lastHeartbeatAt: '',
          },
        ],
        totalTasks: 1,
      });

    scaffolderApiMock.getTemplateParameterSchema.mockResolvedValue({
      title: 'One Template',
      steps: [],
    });

    const { getByText, findByText } = await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [identityApiRef, identityApi],
          [scaffolderApiRef, scaffolderApiMock],
          [permissionApiRef, mockPermissionApi],
        ]}
      >
        <ListTasksPage />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
          '/root': rootRouteRef,
        },
      },
    );

    await act(async () => {
      const allButton = getByText('All');
      fireEvent.click(allButton);
    });

    expect(scaffolderApiMock.listTasks).toHaveBeenCalledWith({
      filterByOwnership: 'all',
      limit: 5,
      offset: 0,
    });
    expect(await findByText('One Template')).toBeInTheDocument();
    expect(await findByText('boo')).toBeInTheDocument();
  });

  it('should keep the tasks up to date with signals', async () => {
    const createTask = (id: string, status: 'open' | 'processing') => ({
      id,
      spec: {
        user: { ref: 'user:default/foo' },
        templateInfo: { entityRef: 'template:default/test' },
      } as any,
      status,
      createdAt: '',
      lastHeartbeatAt: '',
    });
    scaffolderApiMock.listTasks.mockReset();
    scaffolderApiMock.listTasks
      .mockResolvedValueOnce({
        tasks: [createTask('first-task', 'processing')],
        totalTasks: 1,
      })
      .mockResolvedValue({
        tasks: [
          createTask('second-task', 'open'),
          createTask('first-task', 'processing'),
        ],
        totalTasks: 2,
      });
    scaffolderApiMock.getTemplateParameterSchema.mockResolvedValue({
      title: 'One Template',
      steps: [],
    });

    const subscribers = new Set<(message: ScaffolderTaskSignal) => void>();
    const signalApi = {
      subscribe: jest.fn((_channel: string, onMessage: any) => {
        subscribers.add(onMessage);
        return { unsubscribe: () => subscribers.delete(onMessage) };
      }),
    };
    const emit = (message: ScaffolderTaskSignal) =>
      act(() => subscribers.forEach(onMessage => onMessage(message)));

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [identityApiRef, identityApi],
          [scaffolderApiRef, scaffolderApiMock],
          [permissionApiRef, mockPermissionApi],
          [signalApiRef, signalApi],
        ]}
      >
        <ListTasksPage />
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
          '/root': rootRouteRef,
        },
      },
    );

    expect(await screen.findByText('processing')).toBeInTheDocument();
    expect(signalApi.subscribe).toHaveBeenCalledWith(
      'scaffolder:task',
      expect.any(Function),
    );

    // Status changes of visible tasks are applied without fetching the tasks
    await emit({ type: 'updated', taskId: 'first-task', status: 'completed' });
    expect(await screen.findByText('completed')).toBeInTheDocument();
    expect(screen.queryByText('processing')).not.toBeInTheDocument();

    // Status changes of tasks that are not shown are ignored
    await emit({ type: 'updated', taskId: 'unknown-task', status: 'failed' });
    expect(screen.queryByText('failed')).not.toBeInTheDocument();
    expect(scaffolderApiMock.listTasks).toHaveBeenCalledTimes(1);

    // New tasks are fetched while the first page is shown
    await emit({ type: 'created', taskId: 'second-task', status: 'open' });
    expect(
      await screen.findByText('second-task', undefined, { timeout: 2000 }),
    ).toBeInTheDocument();
    expect(scaffolderApiMock.listTasks).toHaveBeenCalledTimes(2);
  });
});
