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

import { useEffect, useRef } from 'react';
import {
  featureFlagsApiRef,
  useApi,
  useApiHolder,
} from '@backstage/core-plugin-api';
import { coreApis, useTranslationRef } from '@backstage/frontend-plugin-api';
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Text,
} from '@backstage/ui';
import { userSettingsTranslationRef } from '../../translation';

/**
 * Asks the user to reload the page if any feature flag differs from the
 * provided initial state at the time the calling component is unmounted, for
 * example when navigating to a different tab or page.
 */
export function useReloadPromptOnLeave(
  initialFlagState: Record<string, boolean>,
) {
  const featureFlagsApi = useApi(featureFlagsApiRef);
  // The dialog API is only available in apps using the new frontend system
  const dialogApi = useApiHolder().get(coreApis.dialog);
  const { t } = useTranslationRef(userSettingsTranslationRef);

  // Only the latest values are needed when leaving, so keep them in a ref to
  // avoid re-running the effect below.
  const latest = useRef({ initialFlagState, featureFlagsApi, dialogApi, t });
  latest.current = {
    // The state when the component was first rendered is the one to compare to
    initialFlagState: latest.current.initialFlagState,
    featureFlagsApi,
    dialogApi,
    t,
  };

  useEffect(() => {
    return () => {
      const current = latest.current;
      const changed = Object.entries(current.initialFlagState).some(
        ([name, active]) => current.featureFlagsApi.isActive(name) !== active,
      );
      if (!changed) {
        return;
      }

      const title = current.t('featureFlags.reloadDialog.title');
      const description = current.t('featureFlags.reloadDialog.description');

      if (!current.dialogApi) {
        // Wait for the navigation to complete, so that the new page is the
        // one being reloaded.
        setTimeout(() => {
          // eslint-disable-next-line no-alert
          if (window.confirm(`${title}\n\n${description}`)) {
            window.location.reload();
          }
        });
        return;
      }

      current.dialogApi.open(({ dialog }) => (
        <Dialog
          isOpen
          onOpenChange={isOpen => {
            if (!isOpen) {
              dialog.close();
            }
          }}
        >
          <DialogHeader>{title}</DialogHeader>
          <DialogBody>
            <Text>{description}</Text>
          </DialogBody>
          <DialogFooter>
            <Button variant="secondary" onPress={() => dialog.close()}>
              {current.t('featureFlags.reloadDialog.dismissButtonTitle')}
            </Button>
            <Button variant="primary" onPress={() => window.location.reload()}>
              {current.t('featureFlags.reloadDialog.reloadButtonTitle')}
            </Button>
          </DialogFooter>
        </Dialog>
      ));
    };
  }, []);
}
