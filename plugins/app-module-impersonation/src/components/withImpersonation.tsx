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

import { ComponentType, useCallback } from 'react';
import { IdentityApi, useApiHolder } from '@backstage/frontend-plugin-api';
import { SignInPageProps } from '@backstage/plugin-app-react';
import { impersonationApiRef } from '../api';

/**
 * Wraps a sign-in page component so that the app can switch to another user
 * after sign-in.
 *
 * @remarks
 *
 * The app only accepts an identity from the sign-in page, so impersonation
 * has to be set up there. The wrapped sign-in page behaves exactly like the
 * original one, unless the app module from this package is installed and an
 * impersonation is active.
 *
 * @example
 *
 * ```tsx
 * const signInPage = SignInPageBlueprint.make({
 *   params: {
 *     loader: async () =>
 *       withImpersonation(props => (
 *         <SignInPage {...props} providers={['guest']} />
 *       )),
 *   },
 * });
 * ```
 *
 * @public
 */
export function withImpersonation(
  SignInPage: ComponentType<SignInPageProps>,
): ComponentType<SignInPageProps> {
  return function ImpersonationSignInPage(props: SignInPageProps) {
    const { onSignInSuccess } = props;
    const impersonationApi = useApiHolder().get(impersonationApiRef);

    const handleSignInSuccess = useCallback(
      (identityApi: IdentityApi) => {
        if (!impersonationApi) {
          onSignInSuccess(identityApi);
          return;
        }
        impersonationApi
          .createIdentityApi(identityApi)
          .then(onSignInSuccess, () => onSignInSuccess(identityApi));
      },
      [impersonationApi, onSignInSuccess],
    );

    return <SignInPage {...props} onSignInSuccess={handleSignInSuccess} />;
  };
}
