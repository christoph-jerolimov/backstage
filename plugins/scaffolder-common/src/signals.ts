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

import type { ScaffolderTaskStatus } from './api';

/**
 * The signals channel that the scaffolder backend publishes task status
 * changes to. Signals are only sent to the user who created the task.
 *
 * @public
 */
export const SCAFFOLDER_TASK_SIGNAL_CHANNEL = 'scaffolder:task';

/**
 * The message sent on the {@link SCAFFOLDER_TASK_SIGNAL_CHANNEL} signals
 * channel whenever a task is created or changes its status.
 *
 * @remarks
 *
 * The message only carries the task id and its new status. Use the scaffolder
 * API to fetch any further details about the task.
 *
 * @public
 */
export type ScaffolderTaskSignal = {
  /**
   * `created` when a new task was created, `updated` when the status of an
   * existing task changed.
   */
  type: 'created' | 'updated';
  /**
   * The id of the task.
   */
  taskId: string;
  /**
   * The new status of the task.
   */
  status: ScaffolderTaskStatus;
};
