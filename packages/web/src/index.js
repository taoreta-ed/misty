import { MistySurface } from './components/misty-surface.js';
import { MistyButton } from './components/misty-button.js';
import { MistyInput } from './components/misty-input.js';
import { MistyToggle } from './components/misty-toggle.js';
import { MistyCheckbox } from './components/misty-checkbox.js';
import { MistyBadge } from './components/misty-badge.js';
import { MistySelect } from './components/misty-select.js';
import { MistyDialog } from './components/misty-dialog.js';

const COMPONENTS = {
  'misty-surface': MistySurface,
  'misty-button': MistyButton,
  'misty-input': MistyInput,
  'misty-toggle': MistyToggle,
  'misty-checkbox': MistyCheckbox,
  'misty-badge': MistyBadge,
  'misty-select': MistySelect,
  'misty-dialog': MistyDialog,
};

/** Defines every Misty custom element (idempotent). */
export function registerMistyComponents() {
  for (const [tag, ctor] of Object.entries(COMPONENTS)) {
    if (!customElements.get(tag)) customElements.define(tag, ctor);
  }
}

registerMistyComponents();

export { MistySurface, MistyButton, MistyInput, MistyToggle, MistyCheckbox, MistyBadge, MistySelect, MistyDialog };
export { MistyFormControl } from './base/form-control.js';
export { MistyCheckable } from './base/checkable.js';
