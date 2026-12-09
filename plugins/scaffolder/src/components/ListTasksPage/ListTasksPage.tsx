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
  Content,
  EmptyState,
  ErrorPanel,
  Header,
  Page,
} from '@backstage/core-components';
import { useApi, useRouteRef } from '@backstage/core-plugin-api';
import { CatalogFilterLayout } from '@backstage/plugin-catalog-react';
import { useMemo, useState } from 'react';
import {
  scaffolderApiRef,
  ScaffolderTask,
} from '@backstage/plugin-scaffolder-react';
import {
  Cell,
  CellText,
  ColumnConfig,
  Flex,
  Table,
  Text,
  useTable,
} from '@backstage/ui';
import { OwnerListPicker } from './OwnerListPicker';
import {
  CreatedAtColumn,
  OwnerEntityColumn,
  TaskStatusColumn,
  TemplateTitleColumn,
} from './columns';
import {
  actionsRouteRef,
  editRouteRef,
  rootRouteRef,
  templatingExtensionsRouteRef,
} from '../../routes';
import { ScaffolderPageContextMenu } from '@backstage/plugin-scaffolder-react/alpha';
import { useNavigate } from 'react-router-dom';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { scaffolderTranslationRef } from '../../translation';

export interface MyTaskPageProps {
  initiallySelectedFilter?: 'owned' | 'all';
  contextMenu?: {
    editor?: boolean;
    actions?: boolean;
    create?: boolean;
    templatingExtensions?: boolean;
  };
}

export const ListTaskPageContent = (props: MyTaskPageProps) => {
  const { initiallySelectedFilter = 'owned' } = props;
  const { t } = useTranslationRef(scaffolderTranslationRef);

  const scaffolderApi = useApi(scaffolderApiRef);
  const rootLink = useRouteRef(rootRouteRef);

  const [ownerFilter, setOwnerFilter] = useState(initiallySelectedFilter);

  const { tableProps } = useTable<ScaffolderTask, 'owned' | 'all'>({
    mode: 'offset',
    filter: ownerFilter,
    onFilterChange: setOwnerFilter,
    paginationOptions: { pageSize: 5, pageSizeOptions: [5, 10, 20] },
    getData: async ({ offset, pageSize, filter }) => {
      if (!scaffolderApi.listTasks) {
        // eslint-disable-next-line no-console
        console.warn(
          'listTasks is not implemented in the scaffolderApi, please make sure to implement this method.',
        );
        return { data: [], totalCount: 0 };
      }

      const { tasks, totalTasks } = await scaffolderApi.listTasks({
        filterByOwnership: filter ?? initiallySelectedFilter,
        limit: pageSize,
        offset,
      });
      return { data: tasks, totalCount: totalTasks ?? tasks.length };
    },
  });

  const columns = useMemo(
    (): ColumnConfig<ScaffolderTask>[] => [
      {
        id: 'id',
        label: t('listTaskPage.content.tableCell.taskID'),
        isRowHeader: true,
        cell: row => (
          <CellText title={row.id} href={`${rootLink()}/tasks/${row.id}`} />
        ),
      },
      {
        id: 'template',
        label: t('listTaskPage.content.tableCell.template'),
        cell: row => (
          <Cell>
            <TemplateTitleColumn entityRef={row.spec.templateInfo?.entityRef} />
          </Cell>
        ),
      },
      {
        id: 'createdAt',
        label: t('listTaskPage.content.tableCell.created'),
        cell: row => (
          <Cell>
            <CreatedAtColumn createdAt={row.createdAt} />
          </Cell>
        ),
      },
      {
        id: 'createdBy',
        label: t('listTaskPage.content.tableCell.owner'),
        cell: row => (
          <Cell>
            <OwnerEntityColumn entityRef={row.spec?.user?.ref} />
          </Cell>
        ),
      },
      {
        id: 'status',
        label: t('listTaskPage.content.tableCell.status'),
        cell: row => (
          <Cell>
            <TaskStatusColumn status={row.status} />
          </Cell>
        ),
      },
    ],
    [t, rootLink],
  );

  return (
    <CatalogFilterLayout>
      <CatalogFilterLayout.Filters>
        <OwnerListPicker
          filter={ownerFilter}
          onSelectOwner={id => setOwnerFilter(id)}
        />
      </CatalogFilterLayout.Filters>
      <CatalogFilterLayout.Content>
        {tableProps.error ? (
          <>
            <ErrorPanel error={tableProps.error} />
            <EmptyState
              missing="info"
              title={t('listTaskPage.content.emptyState.title')}
              description={t('listTaskPage.content.emptyState.description')}
            />
          </>
        ) : (
          <Flex direction="column" gap="3">
            <Text variant="title-small" as="h2">
              {t('listTaskPage.content.tableTitle')}
            </Text>
            <Table columnConfig={columns} {...tableProps} />
          </Flex>
        )}
      </CatalogFilterLayout.Content>
    </CatalogFilterLayout>
  );
};

export const ListTasksPage = (props: MyTaskPageProps) => {
  const navigate = useNavigate();
  const editorLink = useRouteRef(editRouteRef);
  const actionsLink = useRouteRef(actionsRouteRef);
  const createLink = useRouteRef(rootRouteRef);
  const { t } = useTranslationRef(scaffolderTranslationRef);
  const templatingExtensionsLink = useRouteRef(templatingExtensionsRouteRef);

  const scaffolderPageContextMenuProps = {
    onEditorClicked:
      props?.contextMenu?.editor !== false
        ? () => navigate(editorLink())
        : undefined,
    onActionsClicked:
      props?.contextMenu?.actions !== false
        ? () => navigate(actionsLink())
        : undefined,
    onTasksClicked: undefined,
    onCreateClicked:
      props?.contextMenu?.create !== false
        ? () => navigate(createLink())
        : undefined,
    onTemplatingExtensionsClicked:
      props?.contextMenu?.templatingExtensions !== false
        ? () => navigate(templatingExtensionsLink())
        : undefined,
  };
  return (
    <Page themeId="home">
      <Header
        pageTitleOverride={t('listTaskPage.pageTitle')}
        title={t('listTaskPage.title')}
        subtitle={t('listTaskPage.subtitle')}
      >
        <ScaffolderPageContextMenu {...scaffolderPageContextMenuProps} />
      </Header>
      <Content>
        <ListTaskPageContent {...props} />
      </Content>
    </Page>
  );
};
