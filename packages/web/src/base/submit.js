/**
 * Submits like a native submit button. A custom element cannot be the submitter, so a hidden native button
 * stands in for it while the form submits: `event.submitter` and `new FormData(form, event.submitter)` work.
 * @param {HTMLFormElement} form
 * @param {{ name: string, value: string }} data
 */
export function submitWith(form, { name, value }) {
  const button = document.createElement('button');
  button.type = 'submit';
  button.hidden = true;
  if (name) button.name = name;
  button.value = value;

  // `new FormData(form)`, without the submitter, also includes the pressed button.
  const includeButton = ({ formData }) => {
    if (name && !formData.getAll(name).includes(value)) formData.append(name, value);
  };

  form.append(button);
  form.addEventListener('formdata', includeButton);
  try {
    form.requestSubmit(button);
  } finally {
    form.removeEventListener('formdata', includeButton);
    button.remove();
  }
}

/** Types of `<input>` in which Enter submits the form. */
const TEXT_TYPES = new Set([
  'text', 'search', 'tel', 'url', 'email', 'password', 'number', 'date', 'month', 'week', 'time', 'datetime-local',
]);
const isTextField = (el) => TEXT_TYPES.has(el.type) && (el.localName === 'input' || 'select' in el);
const isSubmitButton = (el) => (el.type === 'submit' || el.type === 'image') && el.href == null;

/**
 * What browsers do when Enter is pressed in a text field: press the first submit button. Without one, the
 * form is submitted only if it has a single text field.
 * @param {HTMLFormElement | null} form
 */
export function submitImplicitly(form) {
  if (!form) return;
  const elements = /** @type {any[]} */ ([...form.elements]);
  const button = elements.find(isSubmitButton);
  if (button) {
    if (!button.matches(':disabled')) button.click();
  } else if (elements.filter(isTextField).length <= 1) {
    form.requestSubmit();
  }
}
