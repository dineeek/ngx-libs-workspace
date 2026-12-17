import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import {
  debounce,
  disabled,
  form,
  FormField,
  readonly,
  required,
  submit,
  ValidationError
} from '@angular/forms/signals'
import { NumericRangeFormFieldComponent } from './numeric-range-form-field.component'
import { INumericRange } from './numeric-range.model'
import { numericRangeOrderValid } from './validators/numeric-range-order'

@Component({
  standalone: true,
  imports: [NumericRangeFormFieldComponent],
  template: `
    <ngx-numeric-range-form-field
      [(value)]="value"
      [label]="label()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [minReadonly]="minReadonly()"
      [maxReadonly]="maxReadonly()"
      [resettable]="resettable()"
      [required]="required()"
      [errors]="errors()"
      [minLabel]="minLabel()"
      [maxLabel]="maxLabel()"
      [resetLabel]="resetLabel()"
      [(touched)]="touched"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class DirectHostComponent {
  value = signal<INumericRange | null>(null)
  touched = signal(false)
  label = signal('')
  disabled = signal(false)
  readonly = signal(false)
  minReadonly = signal(false)
  maxReadonly = signal(false)
  resettable = signal(true)
  required = signal(false)
  errors = signal<readonly ValidationError.WithOptionalFieldTree[]>([])
  minLabel = signal<string | null>(null)
  maxLabel = signal<string | null>(null)
  resetLabel = signal('Reset range')
}

@Component({
  standalone: true,
  imports: [NumericRangeFormFieldComponent, FormField],
  template: `
    <ngx-numeric-range-form-field [formField]="field" label="range" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class RequiredHostComponent {
  value = signal<INumericRange | null>(null)
  field = form<INumericRange | null>(this.value, p => {
    required(p)
    numericRangeOrderValid(p)
  })
}

@Component({
  standalone: true,
  imports: [NumericRangeFormFieldComponent, FormField],
  template: `
    <ngx-numeric-range-form-field [formField]="field" label="range" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class ReadonlyHostComponent {
  value = signal<INumericRange | null>({ minimum: 1, maximum: 9 })
  field = form<INumericRange | null>(this.value, p => {
    readonly(p, () => true)
  })
}

@Component({
  standalone: true,
  imports: [NumericRangeFormFieldComponent, FormField],
  template: `
    <ngx-numeric-range-form-field [formField]="field" label="range" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class DisabledHostComponent {
  value = signal<INumericRange | null>({ minimum: 1, maximum: 9 })
  flag = signal(true)
  field = form<INumericRange | null>(this.value, p => {
    disabled(p, () => this.flag())
  })
}

@Component({
  standalone: true,
  imports: [NumericRangeFormFieldComponent, FormField],
  template: `<ngx-numeric-range-form-field [formField]="field" />`,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class DebouncedHostComponent {
  value = signal<INumericRange | null>({ minimum: 1, maximum: 5 })
  field = form<INumericRange | null>(this.value, p => {
    debounce(p, 1000)
  })
}

function createDirect(
  setup?: (host: DirectHostComponent) => void
): ComponentFixture<DirectHostComponent> {
  const fixture = TestBed.createComponent(DirectHostComponent)
  if (setup) {
    setup(fixture.componentInstance)
  }
  fixture.detectChanges()
  return fixture
}

function inputsOf<T>(fixture: ComponentFixture<T>): HTMLInputElement[] {
  return Array.from(
    (fixture.nativeElement as HTMLElement).querySelectorAll('input')
  )
}

function typeInto(input: HTMLInputElement, raw: string): void {
  input.value = raw
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

function blur(input: HTMLInputElement): void {
  input.dispatchEvent(new Event('blur', { bubbles: true }))
}

describe('NumericRangeFormFieldComponent — direct binding', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DirectHostComponent]
    }).compileComponents()
  })

  it('renders two inputs', () => {
    const fixture = createDirect()
    expect(inputsOf(fixture)).toHaveLength(2)
  })

  it('shows the label when provided', () => {
    const fixture = createDirect(h => h.label.set('Range'))
    const label = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__label'
    )
    expect(label?.textContent?.trim()).toContain('Range')
  })

  it('renders the required asterisk when required=true', () => {
    const fixture = createDirect(h => {
      h.label.set('Range')
      h.required.set(true)
    })
    const marker = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__required'
    )
    expect(marker).not.toBeNull()
  })

  it('writes value from minimum input typing', () => {
    const fixture = createDirect()
    const [min] = inputsOf(fixture)
    typeInto(min, '42')
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toEqual({
      minimum: 42,
      maximum: null
    })
  })

  it('writes value from maximum input typing', () => {
    const fixture = createDirect()
    const [, max] = inputsOf(fixture)
    typeInto(max, '99')
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toEqual({
      minimum: null,
      maximum: 99
    })
  })

  it('rejects Infinity as input — emits null for that side', () => {
    const fixture = createDirect()
    const [min] = inputsOf(fixture)
    typeInto(min, 'Infinity')
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toBeNull()
  })

  it('rejects -Infinity as input — emits null for that side', () => {
    const fixture = createDirect()
    const [, max] = inputsOf(fixture)
    typeInto(max, '-Infinity')
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toBeNull()
  })

  it('emits null when both inputs are cleared', () => {
    const fixture = createDirect(h => h.value.set({ minimum: 1, maximum: 2 }))
    const [min, max] = inputsOf(fixture)
    typeInto(min, '')
    typeInto(max, '')
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toBeNull()
  })

  it('reflects incoming value on the inputs', () => {
    const fixture = createDirect(h => h.value.set({ minimum: 10, maximum: 50 }))
    const [min, max] = inputsOf(fixture)
    expect(min.value).toBe('10')
    expect(max.value).toBe('50')
  })

  it('does not re-write the DOM when an input event arrives with an unchanged numeric value', () => {
    // Simulates the transient "1." state during decimal typing: the string
    // changed but Number("1.") === Number("1") so the signal shouldn't move.
    // The effect must not clobber the user's in-flight text.
    const fixture = createDirect()
    const [, max] = inputsOf(fixture)

    typeInto(max, '1')
    fixture.detectChanges()
    expect(max.value).toBe('1')

    // Force the DOM into a string state jsdom can hold (type='number'
    // normalizes "1."), then fire an input event that parses to the same
    // numeric value. Nothing should re-write the DOM.
    max.value = '01'
    max.dispatchEvent(new Event('input', { bubbles: true }))
    fixture.detectChanges()
    expect(max.value).toBe('01')
    expect(fixture.componentInstance.value()).toEqual({
      minimum: null,
      maximum: 1
    })
  })

  it('marks touched on blur', () => {
    const fixture = createDirect()
    blur(inputsOf(fixture)[0])
    fixture.detectChanges()
    expect(fixture.componentInstance.touched()).toBe(true)
  })

  it('propagates disabled to inputs', () => {
    const fixture = createDirect(h => h.disabled.set(true))
    for (const input of inputsOf(fixture)) {
      expect(input.disabled).toBe(true)
    }
  })

  it('propagates readonly to inputs and hides the reset button', () => {
    const fixture = createDirect(h => {
      h.readonly.set(true)
      h.value.set({ minimum: 1, maximum: 2 })
    })
    for (const input of inputsOf(fixture)) {
      expect(input.readOnly).toBe(true)
    }
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset).toBeNull()
  })

  it('shows the reset button when value is present and resettable', () => {
    const fixture = createDirect(h => h.value.set({ minimum: 1, maximum: 2 }))
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    ) as HTMLButtonElement | null
    expect(reset).not.toBeNull()
  })

  it('hides the reset button when resettable=false', () => {
    const fixture = createDirect(h => {
      h.value.set({ minimum: 1, maximum: 2 })
      h.resettable.set(false)
    })
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset).toBeNull()
  })

  it('clears value and touched when reset button is clicked', () => {
    const fixture = createDirect(h => {
      h.value.set({ minimum: 1, maximum: 2 })
      h.touched.set(true)
    })
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    ) as HTMLButtonElement
    reset.click()
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toBeNull()
    expect(fixture.componentInstance.touched()).toBe(false)
  })

  it('adds field--invalid class when touched with errors', () => {
    const fixture = createDirect(h => {
      h.errors.set([
        { kind: 'invalidRange' } as ValidationError.WithoutFieldTree
      ])
      h.touched.set(true)
    })
    const field = (fixture.nativeElement as HTMLElement).querySelector('.field')
    expect(field?.classList.contains('field--invalid')).toBe(true)
  })

  it('does not add field--invalid class when errors exist but untouched', () => {
    const fixture = createDirect(h =>
      h.errors.set([
        { kind: 'invalidRange' } as ValidationError.WithoutFieldTree
      ])
    )
    const field = (fixture.nativeElement as HTMLElement).querySelector('.field')
    expect(field?.classList.contains('field--invalid')).toBe(false)
  })

  it('falls back to placeholders for input aria-labels by default', () => {
    const fixture = createDirect()
    const [min, max] = inputsOf(fixture)
    expect(min.getAttribute('aria-label')).toBe('From')
    expect(max.getAttribute('aria-label')).toBe('To')
  })

  it('uses resetLabel as the reset button aria-label', () => {
    const fixture = createDirect(h => h.value.set({ minimum: 1, maximum: 2 }))
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset?.getAttribute('aria-label')).toBe('Reset range')
  })

  it('forwards step / autocomplete / per-side min,max,name attributes to the inputs', async () => {
    @Component({
      standalone: true,
      imports: [NumericRangeFormFieldComponent],
      template: `
        <ngx-numeric-range-form-field
          [step]="0.5"
          autocomplete="off"
          [minMin]="0"
          [minMax]="100"
          [maxMin]="0"
          [maxMax]="100"
          minName="rangeFrom"
          maxName="rangeTo"
        />
      `,
      changeDetection: ChangeDetectionStrategy.OnPush
    })
    class AttrHostComponent {}

    await TestBed.configureTestingModule({
      imports: [AttrHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(AttrHostComponent)
    fixture.detectChanges()

    const [min, max] = inputsOf(fixture)
    expect(min.getAttribute('step')).toBe('0.5')
    expect(min.getAttribute('autocomplete')).toBe('off')
    expect(min.getAttribute('min')).toBe('0')
    expect(min.getAttribute('max')).toBe('100')
    expect(min.getAttribute('name')).toBe('rangeFrom')
    expect(max.getAttribute('name')).toBe('rangeTo')
  })

  it('omits step / autocomplete / min / max / name attributes by default', () => {
    const fixture = createDirect()
    const [min, max] = inputsOf(fixture)
    for (const attr of ['step', 'autocomplete', 'min', 'max', 'name']) {
      expect(min.getAttribute(attr)).toBeNull()
      expect(max.getAttribute(attr)).toBeNull()
    }
  })

  it('associates the visible label with the group via aria-labelledby and composes per-input aria-labels', () => {
    const fixture = createDirect(h => h.label.set('Price range'))
    const group = (fixture.nativeElement as HTMLElement).querySelector(
      '.field'
    ) as HTMLElement
    const labelEl = group.querySelector('.field__label')

    expect(labelEl?.id).toBeTruthy()
    expect(group.getAttribute('aria-labelledby')).toBe(labelEl?.id ?? '')

    const [min, max] = inputsOf(fixture)
    expect(min.id).toBe(`${labelEl?.id}-min`)
    expect(max.id).toBe(`${labelEl?.id}-max`)
    expect(min.getAttribute('aria-label')).toBe('Price range From')
    expect(max.getAttribute('aria-label')).toBe('Price range To')
  })

  it('does not set aria-labelledby on the group when no visible label is given', () => {
    const fixture = createDirect()
    const group = (fixture.nativeElement as HTMLElement).querySelector('.field')
    expect(group?.getAttribute('aria-labelledby')).toBeNull()
  })

  it('minReadonly disables only the minimum input and hides the reset button', () => {
    const fixture = createDirect(h => {
      h.minReadonly.set(true)
      h.value.set({ minimum: 1, maximum: 9 })
    })
    const [min, max] = inputsOf(fixture)
    expect(min.readOnly).toBe(true)
    expect(max.readOnly).toBe(false)
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset).toBeNull()
  })

  it('maxReadonly disables only the maximum input and hides the reset button', () => {
    const fixture = createDirect(h => {
      h.maxReadonly.set(true)
      h.value.set({ minimum: 1, maximum: 9 })
    })
    const [min, max] = inputsOf(fixture)
    expect(min.readOnly).toBe(false)
    expect(max.readOnly).toBe(true)
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset).toBeNull()
  })

  it('reset button stays visible when neither side is readonly and a value exists', () => {
    const fixture = createDirect(h => h.value.set({ minimum: 1, maximum: 9 }))
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset).not.toBeNull()
  })

  it('hides the reset button when the field is disabled', () => {
    const fixture = createDirect(h => {
      h.value.set({ minimum: 1, maximum: 9 })
      h.disabled.set(true)
    })
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset).toBeNull()
  })

  it('parses scientific notation as a finite number', () => {
    const fixture = createDirect()
    const [min] = inputsOf(fixture)
    typeInto(min, '1e3')
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toEqual({
      minimum: 1000,
      maximum: null
    })
  })

  it('parses decimal input', () => {
    const fixture = createDirect()
    const [, max] = inputsOf(fixture)
    typeInto(max, '3.14')
    fixture.detectChanges()
    expect(fixture.componentInstance.value()).toEqual({
      minimum: null,
      maximum: 3.14
    })
  })

  it('honours custom minLabel / maxLabel / resetLabel overrides', () => {
    const fixture = createDirect(h => {
      h.value.set({ minimum: 1, maximum: 2 })
      h.minLabel.set('Lower bound')
      h.maxLabel.set('Upper bound')
      h.resetLabel.set('Clear range')
    })
    const [min, max] = inputsOf(fixture)
    expect(min.getAttribute('aria-label')).toBe('Lower bound')
    expect(max.getAttribute('aria-label')).toBe('Upper bound')
    const reset = (fixture.nativeElement as HTMLElement).querySelector(
      '.field__reset'
    )
    expect(reset?.getAttribute('aria-label')).toBe('Clear range')
  })
})

describe('NumericRangeFormFieldComponent — schema-driven [formField]', () => {
  it('reports invalid when required and value is null', async () => {
    await TestBed.configureTestingModule({
      imports: [RequiredHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(RequiredHostComponent)
    fixture.detectChanges()

    expect(fixture.componentInstance.field().valid()).toBe(false)
  })

  it('reports invalidRange when max < min', async () => {
    await TestBed.configureTestingModule({
      imports: [RequiredHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(RequiredHostComponent)
    fixture.componentInstance.value.set({ minimum: 10, maximum: 5 })
    fixture.detectChanges()

    const kinds = fixture.componentInstance
      .field()
      .errors()
      .map(e => e.kind)
    expect(kinds).toContain('invalidRange')
  })

  it('honours schema-driven readonly', async () => {
    await TestBed.configureTestingModule({
      imports: [ReadonlyHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(ReadonlyHostComponent)
    fixture.detectChanges()

    for (const input of inputsOf(fixture)) {
      expect(input.readOnly).toBe(true)
    }
  })

  it('honours schema-driven disabled', async () => {
    await TestBed.configureTestingModule({
      imports: [DisabledHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(DisabledHostComponent)
    fixture.detectChanges()

    for (const input of inputsOf(fixture)) {
      expect(input.disabled).toBe(true)
    }

    fixture.componentInstance.flag.set(false)
    fixture.detectChanges()
    for (const input of inputsOf(fixture)) {
      expect(input.disabled).toBe(false)
    }
  })

  it('marks the form field touched and shows its error on blur', async () => {
    await TestBed.configureTestingModule({
      imports: [RequiredHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(RequiredHostComponent)
    const host: HTMLElement = fixture.nativeElement
    const { field } = fixture.componentInstance
    fixture.detectChanges()
    expect(field().touched()).toBe(false)
    expect(host.querySelector('.field--invalid')).toBeNull()

    host.querySelector('.field__input')?.dispatchEvent(new Event('blur'))
    fixture.detectChanges()

    expect(field().touched()).toBe(true)
    expect(host.querySelector('.field--invalid')).not.toBeNull()
  })

  it('returns the form field to untouched but dirty on reset', async () => {
    await TestBed.configureTestingModule({
      imports: [RequiredHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(RequiredHostComponent)
    const host: HTMLElement = fixture.nativeElement
    const { field, value } = fixture.componentInstance
    value.set({ minimum: 1, maximum: 5 })
    fixture.detectChanges()

    host.querySelector('.field__input')?.dispatchEvent(new Event('blur'))
    fixture.detectChanges()
    host.querySelector<HTMLButtonElement>('.field__reset')?.click()
    fixture.detectChanges()

    expect(value()).toBeNull()
    expect(field().touched()).toBe(false)
    expect(field().dirty()).toBe(true)
  })

  it('has no reset method for Angular 22 to call on a form reset', () => {
    const fixture = TestBed.createComponent(NumericRangeFormFieldComponent)

    expect('reset' in fixture.componentInstance).toBe(false)
  })

  it('keeps the value the form resets the field to', () => {
    const fixture = TestBed.createComponent(RequiredHostComponent)
    const { field, value } = fixture.componentInstance
    value.set({ minimum: 1, maximum: 5 })
    fixture.detectChanges()
    field().reset({ minimum: 2, maximum: 8 })
    fixture.detectChanges()

    expect(value()).toEqual({ minimum: 2, maximum: 8 })
  })

  it('shows the error when the form is submitted after a reset', async () => {
    await TestBed.configureTestingModule({
      imports: [RequiredHostComponent]
    }).compileComponents()
    const fixture = TestBed.createComponent(RequiredHostComponent)
    const host: HTMLElement = fixture.nativeElement
    const { field, value } = fixture.componentInstance
    value.set({ minimum: 1, maximum: 5 })
    fixture.detectChanges()

    host.querySelector('.field__input')?.dispatchEvent(new Event('blur'))
    fixture.detectChanges()
    host.querySelector<HTMLButtonElement>('.field__reset')?.click()
    fixture.detectChanges()

    expect(host.querySelector('.field--invalid')).toBeNull()

    await submit(field, async () => undefined)
    fixture.detectChanges()

    expect(host.querySelector('.field--invalid')).not.toBeNull()
  })

  it('emits touch on blur', () => {
    const fixture = TestBed.createComponent(NumericRangeFormFieldComponent)
    const onTouch = jest.fn()
    fixture.componentInstance.touch.subscribe(onTouch)
    fixture.detectChanges()
    fixture.nativeElement
      .querySelector('input')
      .dispatchEvent(new Event('blur'))

    expect(onTouch).toHaveBeenCalledTimes(1)
  })

  it('clears a debounced form value on reset', () => {
    const fixture = TestBed.createComponent(DebouncedHostComponent)
    const host: HTMLElement = fixture.nativeElement
    fixture.detectChanges()
    host.querySelector<HTMLButtonElement>('.field__reset')?.click()
    fixture.detectChanges()

    expect(fixture.componentInstance.value()).toBeNull()
    expect(host.querySelector<HTMLInputElement>('.field__input')?.value).toBe(
      ''
    )
  })
})
