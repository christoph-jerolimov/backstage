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

import { useCallback, useEffect, useRef, useState } from 'react';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';

const PAGE_SIZE = 50;
const SEARCH_DEBOUNCE_MS = 300;

/** @internal */
export type UserOption = {
  id: string;
  label: string;
  description?: string;
};

type State = {
  options: UserOption[];
  loadingState: 'idle' | 'loading' | 'filtering' | 'loadingMore' | 'error';
  nextCursor?: string;
  error?: Error;
};

/**
 * Loads users from the catalog as options for a select. Nothing is loaded
 * until the select is opened for the first time.
 *
 * @internal
 */
export function useUserOptions() {
  const catalogApi = useApi(catalogApiRef);
  const [state, setState] = useState<State>({
    options: [],
    loadingState: 'idle',
  });
  const [searchText, setSearchText] = useState('');
  const [hasOpened, setHasOpened] = useState(false);
  const latestRequest = useRef(0);

  const load = useCallback(
    async (
      loadingState: 'loading' | 'filtering' | 'loadingMore',
      request: { term: string } | { cursor: string },
    ) => {
      latestRequest.current += 1;
      const requestId = latestRequest.current;
      setState(current => ({ ...current, loadingState, error: undefined }));

      try {
        const fields = [
          'kind',
          'metadata.name',
          'metadata.namespace',
          'metadata.title',
          'spec.profile.displayName',
          'spec.profile.email',
        ];
        const response = await catalogApi.queryEntities(
          'cursor' in request
            ? { cursor: request.cursor, limit: PAGE_SIZE, fields }
            : {
                filter: { kind: 'User' },
                orderFields: [{ field: 'metadata.name', order: 'asc' }],
                limit: PAGE_SIZE,
                fields,
                ...(request.term && {
                  fullTextFilter: {
                    term: request.term,
                    fields: [
                      'metadata.name',
                      'metadata.title',
                      'spec.profile.displayName',
                      'spec.profile.email',
                    ],
                  },
                }),
              },
        );
        if (requestId !== latestRequest.current) {
          return;
        }

        const loaded = response.items.map(entity => {
          const profile = entity.spec?.profile as
            | { displayName?: string; email?: string }
            | undefined;
          const entityRef = stringifyEntityRef(entity);
          return {
            id: entityRef,
            label:
              profile?.displayName ??
              entity.metadata.title ??
              entity.metadata.name,
            description: profile?.email ?? entityRef,
          };
        });
        setState(current => ({
          options:
            loadingState === 'loadingMore'
              ? [...current.options, ...loaded]
              : loaded,
          loadingState: 'idle',
          nextCursor: response.pageInfo.nextCursor,
        }));
      } catch (error) {
        if (requestId !== latestRequest.current) {
          return;
        }
        setState(current => ({
          ...current,
          loadingState: 'error',
          error: error instanceof Error ? error : new Error(String(error)),
        }));
      }
    },
    [catalogApi],
  );

  // Reload when the search text changes, but only once the select has been
  // opened. Opening the select for the first time loads without a delay.
  const isFirstLoad = useRef(true);
  useEffect(() => {
    if (!hasOpened) {
      return undefined;
    }
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      load('loading', { term: searchText });
      return undefined;
    }
    const timeout = setTimeout(
      () => load('filtering', { term: searchText }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timeout);
  }, [hasOpened, searchText, load]);

  const { nextCursor, loadingState } = state;
  const onLoadMore = useCallback(() => {
    if (nextCursor && loadingState === 'idle') {
      load('loadingMore', { cursor: nextCursor });
    }
  }, [nextCursor, loadingState, load]);

  const onOpenChange = useCallback((isOpen: boolean) => {
    if (isOpen) {
      setHasOpened(true);
    }
  }, []);

  return {
    options: state.options,
    error: state.error,
    loading: {
      state: state.loadingState,
      onLoadMore: nextCursor ? onLoadMore : undefined,
    },
    searchText,
    setSearchText,
    onOpenChange,
  };
}
