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

import { ReactNode, useEffect, useState } from 'react';
import { useApi } from '@backstage/frontend-plugin-api';
import { impersonateUserPermission } from '@backstage/plugin-impersonation-common';
import { usePermission } from '@backstage/plugin-permission-react';
import { Button, Select, Text } from '@backstage/ui';
import { RiUserSharedLine } from '@remixicon/react';
import {
  impersonationApiRef,
  ImpersonationSession,
  ImpersonationStatus,
} from '../api';
import { useUserOptions } from './useUserOptions';
import styles from './ImpersonationHeader.module.css';

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

// Errors from the backend carry the reason for the failure as their cause
function describeError(error: Error): string {
  const { cause } = error as { cause?: unknown };
  return cause instanceof Error && cause.message
    ? cause.message
    : error.message;
}

/**
 * Shown while acting as another user, with options to switch back to the
 * signed in user or to sign out.
 */
function ActiveImpersonationHeader(props: { session: ImpersonationSession }) {
  const { session } = props;
  const impersonationApi = useApi(impersonationApiRef);
  const [error, setError] = useState<Error>();
  const [pendingAction, setPendingAction] = useState<'switch' | 'signOut'>();

  const run = (action: 'switch' | 'signOut', fn: () => Promise<void>) => {
    setPendingAction(action);
    setError(undefined);
    fn().catch(e => {
      setError(toError(e));
      setPendingAction(undefined);
    });
  };

  const { displayName } = session.profile;

  return (
    <div
      className={`${styles.header} ${styles.active}`}
      role="region"
      aria-label="Impersonation"
    >
      <RiUserSharedLine size={16} aria-hidden />
      <Text variant="body-medium">
        You are signed in as{' '}
        <strong>{displayName ?? session.userEntityRef}</strong>
        {displayName && <> ({session.userEntityRef})</>}
      </Text>
      {error && (
        <Text variant="body-medium" color="danger">
          {describeError(error)}
        </Text>
      )}
      <div className={styles.spacer} />
      <Button
        variant="primary"
        size="small"
        isPending={pendingAction === 'switch'}
        isDisabled={pendingAction !== undefined}
        onPress={() =>
          run('switch', () => impersonationApi.stopImpersonating())
        }
      >
        Switch back to {session.actorUserEntityRef}
      </Button>
      <Button
        variant="secondary"
        size="small"
        isPending={pendingAction === 'signOut'}
        isDisabled={pendingAction !== undefined}
        onPress={() => run('signOut', () => impersonationApi.signOut())}
      >
        Sign out
      </Button>
    </div>
  );
}

/**
 * Shown to users that are allowed to impersonate, with a select for picking
 * the user to switch to.
 */
function StartImpersonationHeader(props: { initialError?: Error }) {
  const impersonationApi = useApi(impersonationApiRef);
  const { allowed } = usePermission({ permission: impersonateUserPermission });
  const users = useUserOptions();
  const [selected, setSelected] = useState<string>();
  const [isPending, setPending] = useState(false);
  const [error, setError] = useState(props.initialError);

  if (!allowed) {
    if (!error) {
      return null;
    }
    return (
      <div className={styles.header} role="region" aria-label="Impersonation">
        <Text variant="body-medium" color="danger">
          Could not continue as another user: {describeError(error)}
        </Text>
      </div>
    );
  }

  const handleImpersonate = () => {
    if (!selected) {
      return;
    }
    setPending(true);
    setError(undefined);
    impersonationApi.impersonate(selected).catch(e => {
      setError(toError(e));
      setPending(false);
    });
  };

  const shownError = error ?? users.error;

  return (
    <div className={styles.header} role="region" aria-label="Impersonation">
      <RiUserSharedLine size={16} aria-hidden />
      <div className={styles.select}>
        <Select
          aria-label="User to impersonate"
          placeholder="Select a user to impersonate"
          size="small"
          options={users.options}
          loading={users.loading}
          search={{
            mode: 'server',
            inputValue: users.searchText,
            onInputChange: users.setSearchText,
            placeholder: 'Search users',
          }}
          onOpenChange={users.onOpenChange}
          value={selected ?? null}
          onChange={key => setSelected(key === null ? undefined : String(key))}
          isDisabled={isPending}
        />
      </div>
      <Button
        variant="primary"
        size="small"
        isDisabled={!selected}
        isPending={isPending}
        onPress={handleImpersonate}
      >
        Sign in as user
      </Button>
      {shownError && (
        <Text variant="body-medium" color="danger">
          {describeError(shownError)}
        </Text>
      )}
    </div>
  );
}

/**
 * A header for switching to another user, and for switching back again.
 *
 * @internal
 */
export function ImpersonationHeader() {
  const impersonationApi = useApi(impersonationApiRef);
  const [status, setStatus] = useState<ImpersonationStatus>();

  useEffect(() => {
    let cancelled = false;
    impersonationApi.getStatus().then(
      result => {
        if (!cancelled) {
          setStatus(result);
        }
      },
      error => {
        if (!cancelled) {
          setStatus({ error: toError(error) });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [impersonationApi]);

  if (!status) {
    return null;
  }
  if (status.session) {
    return <ActiveImpersonationHeader session={status.session} />;
  }
  return <StartImpersonationHeader initialError={status.error} />;
}

/**
 * Renders the {@link ImpersonationHeader} above the app.
 *
 * @internal
 */
export function ImpersonationRootWrapper(props: { children: ReactNode }) {
  return (
    <div className={styles.root}>
      <ImpersonationHeader />
      <div className={styles.content}>
        <div className={styles.scroller}>{props.children}</div>
      </div>
    </div>
  );
}
