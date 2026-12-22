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

import { LoggerService } from '@backstage/backend-plugin-api';
import {
  SCAFFOLDER_TASK_SIGNAL_CHANNEL,
  ScaffolderTaskSignal,
} from '@backstage/plugin-scaffolder-common';
import { SignalsService } from '@backstage/plugin-signals-node';

/**
 * Publishes task status changes as signals to the user that created the task,
 * so that open scaffolder pages can update without polling.
 *
 * @internal
 */
export class TaskSignalPublisher {
  private readonly signals: SignalsService;
  private readonly logger: LoggerService;

  constructor(options: { signals: SignalsService; logger: LoggerService }) {
    this.signals = options.signals;
    this.logger = options.logger;
  }

  /**
   * Publishes a signal for a task status change. Tasks without a creator are
   * skipped, as there is nobody to send the signal to.
   *
   * Publishing is not awaited and failures are only logged, so that signals
   * never delay or fail the processing of a task.
   */
  publish(options: ScaffolderTaskSignal & { createdBy?: string | null }): void {
    const { createdBy, type, taskId, status } = options;
    if (!createdBy) {
      return;
    }

    Promise.resolve()
      .then(() =>
        this.signals.publish<ScaffolderTaskSignal>({
          channel: SCAFFOLDER_TASK_SIGNAL_CHANNEL,
          recipients: { type: 'user', entityRef: createdBy },
          message: { type, taskId, status },
        }),
      )
      .catch(error => {
        this.logger.warn(
          `Failed to publish signal for task '${taskId}' with status '${status}', ${error}`,
        );
      });
  }
}
