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

import { Routes, Route, useParams } from 'react-router-dom';
import { Content } from '@backstage/core-components';
import { BreadcrumbEntry } from '@backstage/frontend-plugin-api';
import { OngoingTaskBody } from '../../components/OngoingTask';
import { ListTaskPageContent } from '../../components/ListTasksPage';
import { ScaffolderTemplateOutputsBlueprintParams } from '@backstage/plugin-scaffolder-react/alpha';
import { useTaskEventStream } from '@backstage/plugin-scaffolder-react';

/**
 * Props for {@link ScaffolderTaskListContent}.
 *
 * @alpha
 */
export type ScaffolderTaskListContentProps = {
  /**
   * The owner filter that is selected when the list is first shown.
   * Defaults to `owned`.
   */
  initiallySelectedFilter?: 'owned' | 'all';
};

/**
 * The list of scaffolder tasks, as shown at the index route of the
 * `sub-page:scaffolder/tasks` extension.
 *
 * @remarks
 *
 * Use this component to keep the default task list when replacing the tasks
 * sub-page with your own extension.
 *
 * @alpha
 */
export function ScaffolderTaskListContent(
  props: ScaffolderTaskListContentProps,
) {
  return (
    <Content>
      <ListTaskPageContent {...props} />
    </Content>
  );
}

/**
 * Props for {@link ScaffolderTaskDetailsContent}.
 *
 * @alpha
 */
export type ScaffolderTaskDetailsContentProps = {
  /**
   * Custom components for rendering the task output, each used for tasks
   * created from one of the listed template entity refs. Tasks of all other
   * templates use the default output rendering.
   */
  templateOutputsComponents?: ScaffolderTemplateOutputsBlueprintParams[];
};

/**
 * The details of a single scaffolder task, as shown at the `:taskId` route of
 * the `sub-page:scaffolder/tasks` extension.
 *
 * @remarks
 *
 * Use this component to keep the default task details view when replacing the
 * tasks sub-page with your own extension. It reads the task ID from the
 * `taskId` route parameter, so it must be rendered in a route with a `:taskId`
 * path segment.
 *
 * @alpha
 */
export function ScaffolderTaskDetailsContent(
  props: ScaffolderTaskDetailsContentProps,
) {
  const { taskId } = useParams<{ taskId: string }>();
  const taskStream = useTaskEventStream(taskId!);
  const templateRef = taskStream.task?.spec.templateInfo?.entityRef;
  const TemplateOutputsComponent = props.templateOutputsComponents?.find(
    registration => registration.templateRefs.includes(templateRef ?? ''),
  )?.component;

  if (!taskId) {
    return (
      <OngoingTaskBody TemplateOutputsComponent={TemplateOutputsComponent} />
    );
  }
  return (
    <BreadcrumbEntry entry={{ label: taskId, href: taskId }}>
      <OngoingTaskBody TemplateOutputsComponent={TemplateOutputsComponent} />
    </BreadcrumbEntry>
  );
}

/**
 * Sub-page for the tasks tab. Renders the task list at the index route
 * and the ongoing task detail at the parameterized route.
 *
 * @internal
 */
export function TasksSubPage(props: ScaffolderTaskDetailsContentProps) {
  return (
    <Routes>
      <Route index element={<ScaffolderTaskListContent />} />
      <Route
        path=":taskId"
        element={
          <ScaffolderTaskDetailsContent
            templateOutputsComponents={props.templateOutputsComponents}
          />
        }
      />
    </Routes>
  );
}
