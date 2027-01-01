import { html, css, nothing, isServer } from 'lit';
import { MistyFormControl } from '../base/form-control.js';
import { visibleArea } from '../base/viewport.js';
import { reset, motion, glass, focusRing } from '../styles/shared.js';

/** Space between the field and its list. It clears the focus ring. */
const GAP = 8;
const MAX_HEIGHT = 320;
/** Options that PageUp and PageDown skip. */
const PAGE = 10;
/** After this pause (ms), typing starts a new search. */
const TYPING_PAUSE = 600;
/** Without popovers, the list could be covered or cut off. The field is then a native select with the system's list. */
const HAS_POPOVER = isServer || 'popover' in HTMLElement.prototype;

/** Text as compared when typing to search: "alava" finds "Álava". */
const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

const CHEVRON = html`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>`;

let nativeMessage;

/** The browser's own "required select" message, in the browser's language. */
function nativeMissingMessage() {
  if (!nativeMessage) {
    const select = document.createElement('select');
    select.required = true;
    nativeMessage = select.validationMessage;
  }
  return nativeMessage;
}

/**
 * Field to choose one of several options, which open in a floating glass list. The list is Misty's own, so it
 * looks and works the same in every browser and on phones. Browsers without popovers open the system's list.
 * @element misty-select
 * @slot - `<option>` elements with `value`, `selected` and `disabled`, as in HTML
 * @fires {Event} input - when the user chooses another option
 * @fires {Event} change - when the user chooses another option
 * @csspart field - the glass wrapper
 * @csspart list - the floating list
 * @csspart option - each option in the list
 */
export class MistySelect extends MistyFormControl {
  /** @type {import('lit').PropertyDeclarations} */
  static properties = {
    label: {},
    placeholder: {},
    value: {},
    helper: {},
    error: { reflect: true },
    required: { type: Boolean, reflect: true },
    _open: { state: true },
    _active: { state: true },
  };

  /** @type {import('lit').CSSResultGroup} */
  static styles = [
    reset,
    motion,
    glass,
    focusRing,
    css`
      :host {
        display: block;
        --_text: var(--misty-font-size-md);
      }

      /* Same size as misty-input, which grows on iOS so that Safari does not zoom the page. */
      @supports (-webkit-touch-callout: none) {
        :host {
          --_text: max(16px, var(--misty-font-size-md));
        }
      }

      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .label {
        font-size: var(--misty-font-size-sm);
        font-weight: var(--misty-font-weight-medium);
        color: var(--misty-text-2);
        padding-left: 2px;
      }

      .required {
        color: var(--misty-danger-text);
        margin-left: 2px;
      }

      .wrap {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        border-radius: var(--misty-radius-sm);
        background: var(--misty-surface-field);
        -webkit-backdrop-filter: var(--misty-glass-effect-filter);
        backdrop-filter: var(--misty-glass-effect-filter);
        /* Barely visible by day and absent by night: the fill tells the field apart. Focus, errors and high contrast mark it. */
        --_line: var(--misty-border-field);
        border: 1px solid var(--_line);
        transition: var(--_transition);
      }

      @media (prefers-contrast: more) {
        .wrap { border-color: var(--misty-border-control); }
      }

      @media (hover: hover) {
        .wrap:hover { background: var(--misty-surface-field-focus); }
      }

      .wrap:focus-within {
        background: var(--misty-surface-field-focus);
        border-color: var(--misty-accent-6);
        outline: var(--_focus-ring);
        outline-offset: var(--_focus-gap);
      }

      :host([error]) .wrap {
        border-color: var(--misty-danger-6);
      }

      :host([error]) .wrap:focus-within {
        outline-color: color-mix(in srgb, var(--misty-danger-text) 80%, transparent);
      }

      :host(:disabled) .wrap {
        --_line: transparent;
        background: var(--misty-fill-1);
      }

      .control {
        display: flex;
        align-items: center;
        gap: var(--misty-space-2);
        height: 36px;
        padding: 0 var(--misty-space-3);
        outline: none;
        font-size: var(--_text);
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
      }

      .value {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .value.empty {
        color: var(--misty-text-3);
      }

      .icon {
        flex: none;
        width: 16px;
        height: 16px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.5;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .control .icon {
        color: var(--misty-text-3);
      }

      .control[aria-disabled='true'],
      .control[aria-disabled='true'] :is(.value, .icon) {
        color: var(--misty-text-4);
        cursor: not-allowed;
      }

      .native {
        grid-area: 1 / 1;
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        margin: 0;
        padding-right: calc(var(--misty-space-3) + 16px + var(--misty-space-2));
        border: 0;
        border-radius: inherit;
        background: transparent;
        color: var(--misty-text-1);
        font: inherit;
        font-size: var(--_text);
        text-overflow: ellipsis;
      }

      .native.empty {
        color: var(--misty-text-3);
      }

      .native:disabled {
        color: var(--misty-text-4);
        opacity: 1;
      }

      .native option {
        color: var(--misty-text-1);
      }

      .native option:disabled {
        color: var(--misty-text-4);
      }

      .native + .icon {
        grid-area: 1 / 1;
        place-self: center end;
        margin-right: var(--misty-space-3);
        color: var(--misty-text-3);
        pointer-events: none;
      }

      :host(:disabled) .native + .icon {
        color: var(--misty-text-4);
      }

      /* Every text, one per line and without height: the field is as wide as the longest one from the start, so
         choosing another option does not move what is next to it. */
      .sizer {
        height: 0;
        overflow: hidden;
        visibility: hidden;
        padding: 0 calc(var(--misty-space-3) + 16px + var(--misty-space-2)) 0 var(--misty-space-3);
        font-size: var(--_text);
        white-space: pre;
      }

      .message {
        font-size: var(--misty-font-size-xs);
        color: var(--misty-text-3);
        padding-left: 2px;
      }

      :host([error]) .message {
        color: var(--misty-danger-text);
        font-weight: var(--misty-font-weight-medium);
      }

      .list {
        /* The list floats over the page, also when the field is inside another glass layer. */
        --_misty-nested-alpha: initial;
        --_misty-nested-filter: initial;
        --_surface: var(--misty-surface-popup);
        --_shadow: 0 0 0 1px var(--misty-border-3), var(--misty-elevation-3);
        /* Not fixed: this way it scrolls with the page, without waiting for a script. */
        position: absolute;
        inset: auto;
        margin: 0;
        padding: var(--misty-space-1);
        overflow: hidden auto;
        overscroll-behavior: contain;
        border-radius: var(--misty-radius-md);
        color: var(--misty-text-1);
        font-size: var(--_text);
        text-align: start;
        white-space: normal;
        /* Room kept free at the edges of the window. It has no effect of its own here: _place() reads it. */
        scroll-margin: max(var(--misty-space-2), env(safe-area-inset-top)) max(var(--misty-space-2), env(safe-area-inset-right))
          max(var(--misty-space-2), env(safe-area-inset-bottom)) max(var(--misty-space-2), env(safe-area-inset-left));
      }

      .list:popover-open {
        animation: appear var(--_fast) var(--_ease);
      }

      @keyframes appear {
        from {
          opacity: 0;
        }
      }

      .option {
        display: flex;
        align-items: center;
        gap: var(--misty-space-2);
        min-height: 32px;
        /* The texts line up with the one in the field. */
        padding: 6px calc(var(--misty-space-3) - var(--misty-space-1));
        border-radius: calc(var(--misty-radius-md) - var(--misty-space-1));
        line-height: 20px;
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
      }

      .option .text {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }

      .option .icon {
        visibility: hidden;
      }

      .option[aria-selected='true'] {
        color: var(--misty-accent-text);
        font-weight: var(--misty-font-weight-medium);
      }

      .option[aria-selected='true'] .icon {
        visibility: visible;
      }

      .option.active {
        background: var(--misty-fill-2);
      }

      .option.active[aria-selected='true'] {
        background: var(--misty-accent-light-2);
      }

      .option[aria-disabled='true'] {
        color: var(--misty-text-4);
        cursor: not-allowed;
      }

      @media (pointer: coarse) {
        .option {
          min-height: 44px;
        }
      }

      @media (forced-colors: active) {
        :host(:disabled) .wrap { border-color: GrayText; }
        .control[aria-disabled='true'] :is(.value, .icon),
        .native:disabled,
        :host(:disabled) .native + .icon { color: GrayText; }
        .list { background: Canvas; border-color: CanvasText; }
        .option[aria-disabled='true'] { color: GrayText; }
        .option.active,
        .option.active[aria-selected='true'] { forced-color-adjust: none; background: Highlight; color: HighlightText; }
      }
    `,
  ];

  static shadowRootOptions = { ...MistyFormControl.shadowRootOptions, delegatesFocus: true };

  constructor() {
    super();
    /**
     * Visible label, linked to the field
     * @type {string}
     */
    this.label = '';
    /**
     * Text shown while nothing is chosen. Without it, the first option is chosen from the start.
     * @type {string}
     */
    this.placeholder = '';
    /**
     * Help text under the field
     * @type {string}
     */
    this.helper = '';
    /**
     * Error message. It replaces the help text and makes the field invalid.
     * @type {string | null}
     */
    this.error = null;
    /** @type {boolean} */
    this.required = false;
    /** @type {HTMLOptionElement[]} */
    this._options = [];
    /**
     * Chosen option. As in a native select, the choice belongs to the element: it stays if its value or text change.
     * @type {HTMLOptionElement | null}
     */
    this._chosen = null;
    /**
     * Value set from code that no option has yet
     * @type {string | null}
     */
    this._wanted = null;
    /** Whether the first option was chosen only for lack of another one. */
    this._byDefault = false;
    this._open = false;
    /**
     * Option the keyboard or the mouse is on
     * @type {HTMLOptionElement | null}
     */
    this._active = null;
    this._typed = '';
    if (isServer) return;
    this._observer = new MutationObserver((records) => this._readOptions(records));
    this._observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ['value', 'label', 'selected', 'disabled'],
    });
    // An external <label> clicks the host. A native select only gets the focus then, without opening.
    this.addEventListener('click', (e) => e.composedPath()[0] === this && this.focus());
  }

  /**
   * Value of the chosen option, or `''` with none. It can be set before the option exists.
   * @type {string}
   */
  get value() {
    this._readOptions();
    if (this._chosen) return this._chosen.value;
    return this._options.length ? '' : (this._wanted ?? '');
  }

  set value(value) {
    this._wanted = value == null ? null : String(value);
    this._chosen = null;
    this._readOptions();
    if (this.hasUpdated) this._syncForm();
  }

  get _control() {
    return /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('.control'));
  }

  get _list() {
    return /** @type {HTMLElement | null} */ (this.renderRoot?.querySelector('.list'));
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._close();
  }

  /** Reads the options again and settles which one is chosen. */
  _readOptions(records = this._observer?.takeRecords() ?? []) {
    if (isServer) return;
    this._options = /** @type {HTMLOptionElement[]} */ ([...this.children].filter((el) => el.localName === 'option'));

    // An option that is added as selected, or becomes so, is chosen. `value` goes first.
    const selected = records
      .flatMap((r) => (r.attributeName === 'selected' ? [r.target] : [...r.addedNodes]))
      .filter((node) => this._options.includes(node) && node.hasAttribute('selected'))
      .at(-1);
    if (selected && this._wanted === null) this._choose(selected);

    if (this._wanted !== null) {
      const match = this._options.find((option) => option.value === this._wanted);
      if (match) this._choose(match);
    } else if (!this._options.includes(this._chosen) || (this._byDefault && this.placeholder)) {
      this._choose(this._options.findLast((option) => option.hasAttribute('selected')) ?? null);
      if (!this._chosen && !this.placeholder) {
        this._chosen = this._options.find((option) => !option.disabled) ?? null;
        this._byDefault = true;
      }
    }
    if (records.length) this.requestUpdate();
  }

  _choose(option) {
    this._chosen = option;
    this._wanted = null;
    this._byDefault = false;
  }

  willUpdate(changed) {
    // Same as in misty-input: an empty message means no error.
    if (this.error === '') this.error = null;
    super.willUpdate(changed);
    this._readOptions();
    if (this._open && !this._options.includes(this._active)) this._active = this._chosen;
  }

  updated(changed) {
    super.updated(changed);
    // The visible label is referenced in the template.
    if (!this._labelledInside) this.linkLabels(this._control);
    if (!HAS_POPOVER) {
      const native = /** @type {HTMLSelectElement} */ (this._control);
      native.selectedIndex = this._options.indexOf(this._chosen) + (this.placeholder ? 1 : 0);
    }
    this._syncForm();
    if (this.isDisabled) this._close();
    if (this._open && changed.has('_active')) this._reveal();
  }

  /** `updateComplete` also covers the options that were just added or changed. */
  async getUpdateComplete() {
    this._readOptions();
    return super.getUpdateComplete();
  }

  /** Not only after rendering: the form already has the new value when `change` fires. */
  _syncForm() {
    const { value } = this;
    this.internals.setFormValue(this._chosen?.disabled ? null : value, value);
    const anchor = this._control ?? undefined;
    if (this.error) {
      this.internals.setValidity({ customError: true }, this.error, anchor);
    } else if (this.required && !value) {
      this.internals.setValidity({ valueMissing: true }, nativeMissingMessage(), anchor);
    } else {
      this.internals.setValidity({});
    }
  }

  formResetCallback() {
    this.value = this.getAttribute('value');
  }

  formStateRestoreCallback(state) {
    this.value = state ?? '';
  }

  /** @param {FocusOptions} [options] */
  focus(options) {
    if (!this.isDisabled) super.focus(options);
  }

  /** Clicks the field, which opens or closes the list. */
  click() {
    if (this._control) this._control.click();
    else super.click();
  }

  get _labelledInside() {
    return Boolean(this.label && !this.ariaLabel);
  }

  render() {
    const message = this.error || this.helper;
    return html`
      <div class="field" @mousedown=${(e) => this.isDisabled && e.preventDefault() /* disabled, it does not take the focus */}>
        <div class="label" id="label" ?hidden=${!this.label}>
          ${this.label}${this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing}
        </div>
        <div class="wrap" part="field">
          ${HAS_POPOVER ? this._renderControl(message) : this._renderNative(message)}
          <div class="sizer" aria-hidden="true">${[this.placeholder, ...this._options.map(({ label }) => label)].join('\n')}</div>
        </div>
        <div class="message" id="message" ?hidden=${!message}>${message}</div>
      </div>
      ${HAS_POPOVER ? this._renderList() : nothing}
    `;
  }

  /** @param {string} message - help or error text, if there is any */
  _renderControl(message) {
    const chosen = this._chosen;
    const off = this.isDisabled;
    return html`
      <div
        class="control"
        role="combobox"
        tabindex=${off ? -1 : 0 /* without any, Chromium would not announce the value */}
        aria-labelledby=${this._labelledInside ? 'label' : nothing}
        aria-label=${this.accessibleName ?? nothing}
        aria-haspopup="listbox"
        aria-controls="list"
        aria-expanded=${String(this._open)}
        aria-activedescendant=${this._open && this._active ? this._idOf(this._active) : nothing}
        aria-required=${String(this.required)}
        aria-invalid=${this.error ? 'true' : 'false'}
        aria-disabled=${String(off)}
        aria-describedby=${message ? 'message' : nothing}
        @pointerdown=${this._onPress}
        @click=${this._onClick}
        @keydown=${this._onKeyDown}
        @blur=${this._close}
      >
        <span class="value ${chosen ? '' : 'empty'}">${chosen ? chosen.label : this.placeholder}</span>
        ${CHEVRON}
      </div>
    `;
  }

  /** @param {string} message */
  _renderNative(message) {
    return html`
      <select
        class="control native ${this._chosen ? '' : 'empty'}"
        ?disabled=${this.isDisabled}
        ?required=${this.required}
        aria-labelledby=${this._labelledInside ? 'label' : nothing}
        aria-label=${this.accessibleName ?? nothing}
        aria-invalid=${this.error ? 'true' : 'false'}
        aria-describedby=${message ? 'message' : nothing}
        @input=${(e) => e.stopPropagation()}
        @change=${this._onNativeChange}
      >
        ${this.placeholder ? html`<option hidden disabled>${this.placeholder}</option>` : nothing}
        ${this._options.map((option) => html`<option ?disabled=${option.disabled}>${option.label}</option>`)}
      </select>
      ${CHEVRON}
    `;
  }

  _renderList() {
    const chosen = this._chosen;
    return html`
      <div
        class="list glass"
        id="list"
        part="list"
        role="listbox"
        popover="auto"
        aria-label=${this.ariaLabel || this.label || this.accessibleName || nothing}
        @beforetoggle=${this._onToggle}
        @mousedown=${(e) => e.preventDefault() /* the focus stays in the field */}
        @pointermove=${this._onPoint}
        @click=${this._onPick}
      >
        ${this._options.map(
          (option) => html`<div
            class="option ${option === this._active ? 'active' : ''}"
            id=${this._idOf(option)}
            part="option"
            role="option"
            aria-selected=${String(option === chosen)}
            aria-disabled=${String(option.disabled)}
            .option=${option}
          >
            <span class="text">${option.label}</span>
            <svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg>
          </div>`,
        )}
      </div>
    `;
  }

  _onNativeChange(e) {
    e.stopPropagation();
    this._pick(this._options[e.target.selectedIndex - (this.placeholder ? 1 : 0)]);
  }

  _idOf(option) {
    return `option-${this._options.indexOf(option)}`;
  }

  /** The option drawn where the event happened. */
  _optionAt(e) {
    return e.target.closest('.option')?.option;
  }

  /* ---------- Opening and closing ---------- */

  /** @param {HTMLOptionElement | null | undefined} active */
  _show(active) {
    if (this.isDisabled || this._open || !this._options.length) return;
    this._active = active ?? null;
    this._mouse = null;
    this._list.showPopover();
    // Typing or pressing an arrow with the field out of view brings it back.
    this._control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this._side = undefined;
    this._follow();
    this._reveal();
    document.addEventListener('pointerdown', this._onPressOutside, true);
    // A list without its field in sight says nothing, so it closes when the field scrolls away.
    let seen = false;
    this._visibility = new IntersectionObserver(([{ isIntersecting }]) => {
      if (seen && !isIntersecting) this._close();
      seen ||= isIntersecting;
    });
    this._visibility.observe(this._control);
  }

  _close() {
    if (this._open) this._list.hidePopover();
    // Removed from the page, the browser closes it without telling.
    if (this._open) this._onClosed();
  }

  /** The browser also closes the list by itself: a click outside, Escape or the back button on Android. */
  _onToggle(e) {
    if (e.newState === 'open') this._open = true;
    else this._onClosed();
  }

  _onClosed() {
    this._open = false;
    this._typed = '';
    cancelAnimationFrame(this._frame);
    this._visibility?.disconnect();
    document.removeEventListener('pointerdown', this._onPressOutside, true);
  }

  /** Safari on iOS did not close a popover when touching outside until 18.3. */
  _onPressOutside = (e) => {
    if (!e.composedPath().includes(this)) this._close();
  };

  /* ---------- Position ---------- */

  /** Runs on every frame while open: the field can move for many reasons, and most of them send no event. */
  _follow = () => {
    this._place();
    this._frame = requestAnimationFrame(this._follow);
  };

  /** Puts the list under the field or, if it does not fit there, on the side with more room. */
  _place() {
    const list = this._list;
    const field = this.renderRoot.querySelector('.wrap').getBoundingClientRect();
    const { scrollMarginTop, scrollMarginRight, scrollMarginBottom, scrollMarginLeft, direction } = getComputedStyle(list);
    const area = visibleArea() ?? { top: 0, height: window.innerHeight };
    const top = area.top + parseFloat(scrollMarginTop);
    const left = parseFloat(scrollMarginLeft);
    const right = document.documentElement.clientWidth - parseFloat(scrollMarginRight);
    const bottom = area.top + area.height - parseFloat(scrollMarginBottom);

    list.style.minWidth = `${Math.min(field.width, right - left)}px`;
    list.style.maxWidth = `${right - left}px`;

    const height = Math.min(list.scrollHeight + list.offsetHeight - list.clientHeight, MAX_HEIGHT);
    const room = { below: bottom - field.bottom - GAP, above: field.top - GAP - top };
    // While it fits, it stays on its side.
    if (!(height <= room[this._side])) {
      this._side = height <= room.below || room.below >= room.above ? 'below' : 'above';
    }
    list.style.maxHeight = `${clamp(room[this._side], 48, MAX_HEIGHT)}px`;

    const { offsetWidth, offsetHeight } = list;
    const x = direction === 'rtl' ? field.right - offsetWidth : field.left;
    const y = this._side === 'below' ? field.bottom + GAP : field.top - GAP - offsetHeight;
    list.style.left = `${clamp(x, left, right - offsetWidth) + window.scrollX}px`;
    list.style.top = `${clamp(y, top, bottom - offsetHeight) + window.scrollY}px`;
  }

  /** Scrolls the list, and nothing else, until the active option is in view. */
  _reveal() {
    const list = this._list;
    const row = /** @type {HTMLElement | undefined} */ (list.querySelectorAll('.option')[this._options.indexOf(this._active)]);
    if (!row) return;
    const margin = row.offsetTop - list.scrollTop;
    const space = parseFloat(getComputedStyle(list).paddingTop);
    if (margin < space) list.scrollTop = row.offsetTop - space;
    else if (margin + row.offsetHeight > list.clientHeight - space) {
      list.scrollTop = row.offsetTop + row.offsetHeight + space - list.clientHeight;
    }
  }

  /* ---------- Mouse and touch ---------- */

  /** Pressing outside the list closes it, and the field is outside: the click must not open it again. */
  _onPress() {
    this._wasOpen = this._open;
  }

  _onClick(e) {
    if (this.isDisabled) return;
    this._control.focus();
    // `detail` is 0 in clicks made from code or by a screen reader, which press nothing before.
    if (e.detail === 0 ? this._open : this._wasOpen) this._close();
    else this._show(this._chosen);
    if (e.detail) this._mouse = `${e.clientX} ${e.clientY}`;
  }

  _onPoint(e) {
    if (e.pointerType !== 'mouse') return;
    // Safari also sends this event when the list opens or scrolls under a mouse that is still.
    const place = `${e.clientX} ${e.clientY}`;
    const moved = this._mouse && this._mouse !== place;
    this._mouse = place;
    const option = this._optionAt(e);
    if (moved && option && !option.disabled) this._active = option;
  }

  _onPick(e) {
    const option = this._optionAt(e);
    if (option && !option.disabled) this._pick(option);
  }

  /** What the user chooses. The only change that sends events. */
  _pick(option) {
    this._close();
    if (!option || option.disabled || option === this._chosen) return;
    this._choose(option);
    this.requestUpdate();
    this._syncForm();
    this.emit('input');
    this.emit('change');
  }

  /* ---------- Keyboard ---------- */

  _onKeyDown(e) {
    // With Ctrl or Cmd it is a shortcut of the browser or the page.
    if (this.isDisabled || e.isComposing || e.ctrlKey || e.metaKey) return;
    if (this._open ? this._onKeyOpen(e) : this._onKeyClosed(e)) e.preventDefault();
  }

  /** Both return whether the key did something. */
  _onKeyClosed(e) {
    const enabled = this._options.filter((option) => !option.disabled);
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
      case 'Enter':
      case ' ':
        this._show(this._chosen ?? enabled[0]);
        return true;
      case 'Home':
        this._show(enabled[0]);
        return true;
      case 'End':
        this._show(enabled.at(-1));
        return true;
      default:
        if (!isTyping(e)) return false;
        this._show(this._chosen);
        this._search(e.key);
        return true;
    }
  }

  _onKeyOpen(e) {
    switch (e.key) {
      case 'ArrowDown':
        this._move(1);
        return true;
      case 'ArrowUp':
        if (e.altKey) this._pick(this._active);
        else this._move(-1);
        return true;
      case 'PageDown':
        this._move(PAGE);
        return true;
      case 'PageUp':
        this._move(-PAGE);
        return true;
      case 'Home':
        this._move(-Infinity);
        return true;
      case 'End':
        this._move(Infinity);
        return true;
      case 'Enter':
        this._pick(this._active);
        return true;
      case ' ':
        // In the middle of a search it is one more letter: "new y" finds "New York".
        if (!(this._typed && this._search(' '))) this._pick(this._active);
        return true;
      case 'Escape':
        this._close();
        return true;
      case 'Tab':
        // Chooses and lets the focus go on to the next field.
        this._pick(this._active);
        return false;
      default:
        if (!isTyping(e)) return false;
        this._search(e.key);
        return true;
    }
  }

  /** Moves through the options that can be chosen. It stops at both ends. */
  _move(steps) {
    const all = this._options;
    const enabled = all.filter((option) => !option.disabled);
    if (!enabled.length) return;
    const from = all.indexOf(this._active);
    // The current one may be disabled, or there may be none: count from its place.
    const passed = enabled.filter((option) => all.indexOf(option) < from).length;
    const index = enabled.includes(this._active) || steps < 0 ? passed + steps : passed + steps - 1;
    this._active = enabled[clamp(index, 0, enabled.length - 1)];
  }

  /** Goes to the option that starts with what was typed. Repeating one letter goes through its options. */
  _search(key) {
    clearTimeout(this._typingTimer);
    this._typingTimer = setTimeout(() => (this._typed = ''), TYPING_PAUSE);
    const typed = plain(this._typed + key);
    const current = this._options.indexOf(this._active);
    const find = (text, start) =>
      [...this._options.slice(start), ...this._options.slice(0, start)].find(
        (option) => !option.disabled && plain(option.label).startsWith(text),
      );
    const repeated = typed === typed[0].repeat(typed.length);
    const found = (typed.length > 1 && find(typed, Math.max(current, 0))) || (repeated && find(typed[0], current + 1));
    if (key !== ' ' || found) this._typed = typed;
    if (found) this._active = found;
    return Boolean(found);
  }
}

const isTyping = (e) => e.key.length === 1 && !e.altKey;
