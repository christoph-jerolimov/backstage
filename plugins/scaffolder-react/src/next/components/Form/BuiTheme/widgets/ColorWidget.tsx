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
import { useEffect, useState } from 'react';
import {
  ariaDescribedByIds,
  FormContextType,
  RJSFSchema,
  StrictRJSFSchema,
  WidgetProps,
} from '@rjsf/utils';
import { FieldLabel, Popover } from '@backstage/ui';
import {
  Button,
  Color,
  ColorArea,
  ColorField,
  ColorPicker,
  ColorSlider,
  ColorSwatch,
  ColorThumb,
  Dialog,
  DialogTrigger,
  Input,
  parseColor,
  SliderTrack,
} from 'react-aria-components';
import styles from './ColorWidget.module.css';

const FALLBACK_COLOR = '#000000';

function tryParseColor(value: unknown): Color | undefined {
  if (typeof value !== 'string' || value === '') {
    return undefined;
  }
  try {
    return parseColor(value);
  } catch {
    return undefined;
  }
}

// Matches the lowercase `#rrggbb` format produced by a native color input.
function toHex(color: Color): string {
  return color.toString('hex').toLowerCase();
}

// Native fallback replaced with React Aria color components until BUI ships a
// ColorPicker component.
export default function ColorWidget<
  T = any,
  S extends StrictRJSFSchema = RJSFSchema,
  F extends FormContextType = any,
>({
  id,
  label,
  placeholder,
  required,
  disabled,
  readonly,
  value,
  autofocus,
  schema,
  onChange: onFieldChange,
  onBlur: onFieldBlur,
  onFocus: onFieldFocus,
  rawErrors = [],
}: WidgetProps<T, S, F>) {
  // The picker keeps its own color object so that the hue is preserved while
  // dragging through fully desaturated or dark colors, which a hex string
  // cannot represent.
  const [color, setColor] = useState<Color>(
    () => tryParseColor(value) ?? parseColor(FALLBACK_COLOR),
  );

  useEffect(() => {
    const parsed = tryParseColor(value);
    if (parsed) {
      setColor(current =>
        toHex(current) === toHex(parsed) ? current : parsed,
      );
    }
  }, [value]);

  const handleChange = (newColor: Color) => {
    setColor(newColor);
    const hex = toHex(newColor);
    if (hex !== value) {
      onFieldChange(hex);
    }
  };
  const handleBlur = () => onFieldBlur(id, value);
  const handleFocus = () => onFieldFocus(id, value);

  const fieldLabel = label || schema.title;
  const isDisabled = disabled || readonly;
  const hasError = rawErrors.length > 0;

  return (
    <>
      {fieldLabel && (
        <FieldLabel
          label={fieldLabel}
          secondaryLabel={required ? 'Required' : undefined}
          htmlFor={id}
        />
      )}
      <ColorPicker value={color} onChange={handleChange}>
        <div className={styles.root}>
          <DialogTrigger>
            <Button
              className={styles.trigger}
              isDisabled={isDisabled}
              aria-label={
                fieldLabel
                  ? `Open color picker for ${fieldLabel}`
                  : 'Open color picker'
              }
            >
              <ColorSwatch className={styles.swatch} />
            </Button>
            <Popover placement="bottom start">
              <Dialog
                className={styles.dialog}
                aria-label={fieldLabel || 'Color picker'}
              >
                <ColorArea
                  className={styles.area}
                  colorSpace="hsb"
                  xChannel="saturation"
                  yChannel="brightness"
                >
                  <ColorThumb className={styles.thumb} />
                </ColorArea>
                <ColorSlider
                  className={styles.slider}
                  colorSpace="hsb"
                  channel="hue"
                >
                  <SliderTrack className={styles.sliderTrack}>
                    <ColorThumb className={styles.thumb} />
                  </SliderTrack>
                </ColorSlider>
              </Dialog>
            </Popover>
          </DialogTrigger>
          <ColorField
            className={styles.field}
            name={id}
            aria-label={fieldLabel || undefined}
            aria-describedby={ariaDescribedByIds<T>(id)}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus={autofocus}
            isRequired={required}
            isDisabled={disabled}
            isReadOnly={readonly}
            isInvalid={hasError}
            onBlur={handleBlur}
            onFocus={handleFocus}
          >
            <Input id={id} className={styles.input} placeholder={placeholder} />
          </ColorField>
        </div>
      </ColorPicker>
    </>
  );
}
