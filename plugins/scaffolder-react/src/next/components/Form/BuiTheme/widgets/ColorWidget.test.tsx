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
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import validator from '@rjsf/validator-ajv8';
import { Form } from '../../Form';

describe('BUI ColorWidget', () => {
  const schema = {
    type: 'object' as const,
    properties: {
      colour: { type: 'string' as const, title: 'Favourite colour' },
    },
  };
  const uiSchema = { colour: { 'ui:widget': 'color' } };

  it('should render a color field and update the form data', async () => {
    const onChange = jest.fn();
    render(
      <Form
        EXPERIMENTAL_theme="bui"
        validator={validator}
        schema={schema}
        uiSchema={uiSchema}
        formData={{ colour: '#FF0000' }}
        onChange={onChange}
      />,
    );

    const input = screen.getByRole('textbox', { name: 'Favourite colour' });
    expect(input).toHaveValue('#FF0000');
    expect(input).toHaveAttribute('id', 'root_colour');

    await userEvent.clear(input);
    await userEvent.type(input, '00ff00');
    await userEvent.tab();

    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(lastCall.formData).toEqual({ colour: '#00ff00' });
    expect(input).toHaveValue('#00FF00');
  });

  it('should open the picker and change the hue with the keyboard', async () => {
    const onChange = jest.fn();
    render(
      <Form
        EXPERIMENTAL_theme="bui"
        validator={validator}
        schema={schema}
        uiSchema={uiSchema}
        formData={{ colour: '#ff0000' }}
        onChange={onChange}
      />,
    );

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Open color picker for Favourite colour',
      }),
    );

    expect(
      await screen.findByRole('dialog', { name: 'Favourite colour' }),
    ).toBeInTheDocument();

    const hue = screen.getByRole('slider', { name: 'Hue' });
    act(() => hue.focus());
    await userEvent.keyboard('{PageUp}');

    const lastCall = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(lastCall.formData.colour).toMatch(/^#[0-9a-f]{6}$/);
    expect(lastCall.formData.colour).not.toBe('#ff0000');
  });

  it('should disable the picker when the field is disabled', () => {
    render(
      <Form
        EXPERIMENTAL_theme="bui"
        validator={validator}
        schema={schema}
        uiSchema={{ colour: { 'ui:widget': 'color', 'ui:disabled': true } }}
        formData={{ colour: '#ff0000' }}
      />,
    );

    expect(
      screen.getByRole('button', {
        name: 'Open color picker for Favourite colour',
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole('textbox', { name: 'Favourite colour' }),
    ).toBeDisabled();
  });
});
