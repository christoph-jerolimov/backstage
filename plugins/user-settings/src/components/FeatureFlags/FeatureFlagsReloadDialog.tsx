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

import {
  DialogApiDialog,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from '@backstage/ui';
import { userSettingsTranslationRef } from '../../translation';

/**
 * Asks the user whether the page should be reloaded to apply changed feature
 * flags. Closes with `true` if the user chose to reload.
 */
export function FeatureFlagsReloadDialog(props: {
  dialog: DialogApiDialog<boolean>;
}) {
  const { dialog } = props;
  const { t } = useTranslationRef(userSettingsTranslationRef);

  return (
    <Dialog isOpen onOpenChange={isOpen => !isOpen && dialog.close(false)}>
      <DialogHeader>{t('featureFlags.reloadDialog.title')}</DialogHeader>
      <DialogBody>{t('featureFlags.reloadDialog.description')}</DialogBody>
      <DialogFooter>
        <Button variant="secondary" onPress={() => dialog.close(false)}>
          {t('featureFlags.reloadDialog.cancelButtonTitle')}
        </Button>
        <Button variant="primary" onPress={() => dialog.close(true)}>
          {t('featureFlags.reloadDialog.reloadButtonTitle')}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
