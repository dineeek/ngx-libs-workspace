import {
  ChangeDetectionStrategy,
  Component,
  signal,
  viewChild
} from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import {
  FormControl,
  FormGroup,
  FormsModule,
  NgModel,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import { disabled, form, FormField, readonly } from '@angular/forms/signals'
import { ChipsFieldComponent } from './chips-field.component'
import { chipsMinCount } from './validators/chips-count'

@Component({
  imports: [ChipsFieldComponent],
  template: `
    <ngx-chips-field
      [(value)]="value"
      [(touched)]="touched"
      [label]="label()"
      placeholder="Add a tag"
      [allowDuplicates]="allowDuplicates()"
      [resettable]="resettable()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class DirectHostComponent {
  readonly value = signal<string[]>([])
  readonly touched = signal(false)
  readonly label = signal('Tags')
  readonly allowDuplicates = signal(false)
  readonly resettable = signal(true)
  readonly disabled = signal(false)
  readonly readonly = signal(false)
}

@Component({
  imports: [ChipsFieldComponent, FormField],
  template: `<ngx-chips-field [formField]="field" label="Tags" />`,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class SignalFormHostComponent {
  readonly value = signal<string[]>([])
  readonly isDisabled = signal(false)
  readonly isReadonly = signal(false)
  readonly field = form(this.value, path => {
    chipsMinCount(path, 1)
    disabled(path, () => this.isDisabled())
    readonly(path, () => this.isReadonly())
  })
}

@Component({
  imports: [ChipsFieldComponent, ReactiveFormsModule],
  template: `<ngx-chips-field [formControl]="control" label="Tags" />`,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class ReactiveHostComponent {
  readonly control = new FormControl<string[] | null>(
    ['a'],
    Validators.required
  )
}

@Component({
  imports: [ChipsFieldComponent, FormsModule],
  template: `
    <ngx-chips-field
      [(ngModel)]="tags"
      #model="ngModel"
      label="Tags"
      [required]="true"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class NgModelHostComponent {
  readonly tags = signal(['a'])
  readonly model = viewChild.required<NgModel>('model')
}

@Component({
  imports: [ChipsFieldComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="group">
      <ngx-chips-field formControlName="tags" label="Tags" />
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class FormControlNameHostComponent {
  readonly group = new FormGroup({
    tags: new FormControl<string[]>([], {
      nonNullable: true,
      validators: Validators.required,
      updateOn: 'submit'
    })
  })
}

@Component({
  imports: [ChipsFieldComponent],
  template: `
    <ngx-chips-field
      required
      allowDuplicates
      label="Oznake"
      resetLabel="Obriši sve"
      [value]="['a', 'b']"
      [removeLabel]="removeLabel"
      [addedMessage]="addedMessage"
      [removedMessage]="removedMessage"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
class TranslatedHostComponent {
  readonly removeLabel = (chip: string) => `Ukloni ${chip}`
  readonly addedMessage = (chips: readonly string[]) =>
    `Dodano: ${chips.length}`
  readonly removedMessage = (chip: string) => `Uklonjeno ${chip}`
}

const create = <T>(type: new () => T): ComponentFixture<T> => {
  const fixture = TestBed.createComponent(type)
  document.body.appendChild(fixture.nativeElement)
  fixture.detectChanges()
  return fixture
}

const query = <T extends HTMLElement>(
  fixture: ComponentFixture<unknown>,
  selector: string
) => (fixture.nativeElement as HTMLElement).querySelector<T>(selector)

const inputOf = (fixture: ComponentFixture<unknown>) =>
  query<HTMLInputElement>(fixture, 'input') as HTMLInputElement

const removeButtonsOf = (fixture: ComponentFixture<unknown>) =>
  Array.from(
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      '.field__remove'
    )
  )

const chipsOf = (fixture: ComponentFixture<unknown>) =>
  Array.from(
    (fixture.nativeElement as HTMLElement).querySelectorAll('.field__chip-text')
  ).map(chip => chip.textContent)

const announcementOf = (fixture: ComponentFixture<unknown>) =>
  query(fixture, '[role="status"]')?.textContent

const type = (
  fixture: ComponentFixture<unknown>,
  text: string,
  options: InputEventInit = {}
) => {
  const input = inputOf(fixture)
  input.value = text
  input.dispatchEvent(new InputEvent('input', { bubbles: true, ...options }))
  fixture.detectChanges()
}

const press = (
  fixture: ComponentFixture<unknown>,
  key: string,
  options: KeyboardEventInit = {},
  target: HTMLElement = inputOf(fixture)
) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...options
  })
  target.dispatchEvent(event)
  fixture.detectChanges()
  return event
}

const paste = (fixture: ComponentFixture<unknown>, text: string) => {
  const event = new Event('paste', { bubbles: true, cancelable: true })
  Object.assign(event, { clipboardData: { getData: () => text } })
  inputOf(fixture).dispatchEvent(event)
  fixture.detectChanges()
  return event
}

describe('ChipsFieldComponent', () => {
  let fixture: ComponentFixture<DirectHostComponent>
  let host: DirectHostComponent

  beforeEach(() => {
    fixture = create(DirectHostComponent)
    host = fixture.componentInstance
  })

  afterEach(() => (fixture.nativeElement as HTMLElement).remove())

  const setValue = (chips: string[]) => {
    host.value.set(chips)
    fixture.detectChanges()
  }

  describe('adding', () => {
    it('adds trimmed text on Enter and clears the input', () => {
      type(fixture, '  angular ')
      const event = press(fixture, 'Enter')

      expect(host.value()).toEqual(['angular'])
      expect(chipsOf(fixture)).toEqual(['angular'])
      expect(inputOf(fixture).value).toBe('')
      expect(event.defaultPrevented).toBe(true)
      expect(announcementOf(fixture)).toBe('Added angular')
    })

    it('adds on a comma', () => {
      type(fixture, 'angular,')

      expect(host.value()).toEqual(['angular'])
      expect(inputOf(fixture).value).toBe('')
    })

    it('ignores empty parts and lets Enter submit when there is no text', () => {
      type(fixture, ' , ,')
      expect(host.value()).toEqual([])

      expect(press(fixture, 'Enter').defaultPrevented).toBe(false)
      expect(host.value()).toEqual([])
    })

    it('does not add on blur', () => {
      type(fixture, 'angular')
      inputOf(fixture).focus()
      inputOf(fixture).blur()

      expect(host.value()).toEqual([])
      expect(inputOf(fixture).value).toBe('angular')
    })

    it('splits pasted lines and commas', () => {
      const event = paste(fixture, 'a\r\nb, c\n')

      expect(event.defaultPrevented).toBe(true)
      expect(host.value()).toEqual(['a', 'b', 'c'])
      expect(announcementOf(fixture)).toBe('Added a, b, c')
    })

    it('leaves a paste without line breaks to the browser', () => {
      expect(paste(fixture, 'a b').defaultPrevented).toBe(false)
    })

    it('waits until composition ends', () => {
      type(fixture, 'に,', { isComposing: true })
      press(fixture, 'Enter', { isComposing: true })
      press(fixture, 'Enter', { keyCode: 229 })
      expect(host.value()).toEqual([])

      inputOf(fixture).dispatchEvent(
        new CompositionEvent('compositionend', { bubbles: true })
      )
      expect(host.value()).toEqual(['に'])
    })

    it('does not mutate the bound array', () => {
      const initial = ['a']
      setValue(initial)

      type(fixture, 'b,')

      expect(initial).toEqual(['a'])
      expect(host.value()).toEqual(['a', 'b'])
    })
  })

  describe('duplicates', () => {
    beforeEach(() => setValue(['a']))

    it('keeps a duplicate in the input and highlights the chip', () => {
      type(fixture, 'a,')

      expect(host.value()).toEqual(['a'])
      expect(inputOf(fixture).value).toBe('a')
      expect(announcementOf(fixture)).toBe('a is already in the list')
      expect(query(fixture, '.field__chip--duplicate')).not.toBeNull()

      type(fixture, 'ab')
      expect(query(fixture, '.field__chip--duplicate')).toBeNull()
    })

    it('announces the same duplicate again', () => {
      type(fixture, 'a,')
      const announced = query(fixture, '[role="status"]')?.firstElementChild
      press(fixture, 'Enter')

      expect(announcementOf(fixture)).toBe('a is already in the list')
      expect(query(fixture, '[role="status"]')?.firstElementChild).not.toBe(
        announced
      )
    })

    it('does not write the value when nothing is added', () => {
      const value = host.value()

      type(fixture, 'a,')

      expect(host.value()).toBe(value)
    })

    it('adds the new chips of a mixed paste', () => {
      type(fixture, 'a,b,b')

      expect(host.value()).toEqual(['a', 'b'])
      expect(inputOf(fixture).value).toBe('')
      expect(announcementOf(fixture)).toBe('Added b. b is already in the list')
    })

    it('adds duplicates when allowed', () => {
      host.allowDuplicates.set(true)
      fixture.detectChanges()

      type(fixture, 'a,')

      expect(host.value()).toEqual(['a', 'a'])
    })
  })

  describe('removing', () => {
    beforeEach(() => setValue(['a', 'b', 'c']))

    it('removes the last chip with Backspace in an empty input', () => {
      press(fixture, 'Backspace')

      expect(host.value()).toEqual(['a', 'b'])
      expect(announcementOf(fixture)).toBe('Removed c')
    })

    it('announces a second removal of the same text', () => {
      setValue(['a', 'a'])
      press(fixture, 'Backspace')
      const announced = query(fixture, '[role="status"]')?.firstElementChild
      press(fixture, 'Backspace')

      expect(announcementOf(fixture)).toBe('Removed a')
      expect(query(fixture, '[role="status"]')?.firstElementChild).not.toBe(
        announced
      )
    })

    it('keeps the chips while Backspace edits text or repeats', () => {
      press(fixture, 'Backspace', { repeat: true })
      type(fixture, 'x')
      press(fixture, 'Backspace')

      expect(host.value()).toEqual(['a', 'b', 'c'])
    })

    it('focuses the next chip after a click, then the input', () => {
      removeButtonsOf(fixture)[1].click()
      fixture.detectChanges()

      expect(host.value()).toEqual(['a', 'c'])
      expect(document.activeElement?.getAttribute('aria-label')).toBe(
        'Remove c'
      )

      removeButtonsOf(fixture)[1].click()
      fixture.detectChanges()

      expect(host.value()).toEqual(['a'])
      expect(document.activeElement).toBe(inputOf(fixture))
      expect(host.touched()).toBe(false)
    })

    it('removes one of two equal chips', () => {
      setValue(['a', 'a', 'b'])

      removeButtonsOf(fixture)[0].click()

      expect(host.value()).toEqual(['a', 'b'])
    })

    it('clears everything and returns to the input', () => {
      host.touched.set(true)
      type(fixture, 'draft')
      query(fixture, '.field__reset')?.click()
      fixture.detectChanges()

      expect(host.value()).toEqual([])
      expect(host.touched()).toBe(false)
      expect(inputOf(fixture).value).toBe('')
      expect(document.activeElement).toBe(inputOf(fixture))
      expect(query(fixture, '.field__reset')).toBeNull()
    })
  })

  describe('keyboard navigation', () => {
    beforeEach(() => {
      setValue(['a', 'b'])
      inputOf(fixture).focus()
    })

    const activeLabel = () =>
      document.activeElement?.getAttribute('aria-label') ?? 'input'
    const pressActive = (key: string) =>
      press(fixture, key, {}, document.activeElement as HTMLElement)

    it('moves between the chips and the input', () => {
      const visited = [
        'ArrowLeft',
        'ArrowLeft',
        'ArrowLeft',
        'ArrowRight',
        'ArrowRight'
      ].map(key => {
        pressActive(key)
        return activeLabel()
      })

      expect(visited).toEqual([
        'Remove b',
        'Remove a',
        'Remove a',
        'Remove b',
        'input'
      ])
      expect(host.touched()).toBe(false)
    })

    it('stays in the input when the caret is inside text', () => {
      type(fixture, 'text')
      inputOf(fixture).setSelectionRange(2, 2)

      pressActive('ArrowLeft')

      expect(activeLabel()).toBe('input')
    })

    it('mirrors the arrows in a right-to-left field', () => {
      inputOf(fixture).style.direction = 'rtl'

      pressActive('ArrowRight')

      expect(activeLabel()).toBe('Remove b')
    })

    it('leaves shortcuts with a modifier key to the browser', () => {
      const back = press(fixture, 'ArrowLeft', { altKey: true })
      expect(back.defaultPrevented).toBe(false)
      expect(activeLabel()).toBe('input')

      pressActive('ArrowLeft')
      const chip = document.activeElement as HTMLElement
      press(fixture, 'ArrowLeft', { metaKey: true }, chip)
      expect(activeLabel()).toBe('Remove b')
    })

    it.each(['Delete', 'Backspace'])('removes the focused chip: %s', key => {
      pressActive('ArrowLeft')
      pressActive('ArrowLeft')
      pressActive(key)

      expect(host.value()).toEqual(['b'])
      expect(activeLabel()).toBe('Remove b')
    })
  })

  describe('states', () => {
    beforeEach(() => setValue(['a']))

    it('locks a readonly field', () => {
      host.readonly.set(true)
      fixture.detectChanges()

      press(fixture, 'Backspace')
      paste(fixture, 'b\nc')

      expect(host.value()).toEqual(['a'])
      expect(removeButtonsOf(fixture)).toEqual([])
      expect(query(fixture, '.field__reset')).toBeNull()
    })

    it('disables the input and hides the buttons', () => {
      host.disabled.set(true)
      fixture.detectChanges()

      expect(inputOf(fixture).disabled).toBe(true)
      expect(removeButtonsOf(fixture)).toEqual([])
    })

    it('hides the clear button when resettable is off', () => {
      host.resettable.set(false)
      fixture.detectChanges()

      expect(query(fixture, '.field__reset')).toBeNull()
    })

    it('names the input with the label', () => {
      expect(inputOf(fixture).labels?.[0].textContent?.trim()).toBe('Tags')

      host.label.set('')
      fixture.detectChanges()
      expect(query(fixture, 'label')).toBeNull()
    })

    it('focuses the input when the empty area is pressed', () => {
      query(fixture, '.field__control')?.dispatchEvent(
        new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      )

      expect(document.activeElement).toBe(inputOf(fixture))
    })

    it.each(['.field__remove', '.field__reset'])(
      'keeps focus in the field while %s is pressed',
      selector => {
        const event = new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true
        })
        query(fixture, selector)?.dispatchEvent(event)

        expect(event.defaultPrevented).toBe(true)
      }
    )

    it('keeps chip text selectable and the buttons out of the tab order', () => {
      const event = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true
      })
      query(fixture, '.field__chip-text')?.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(false)
      expect(removeButtonsOf(fixture)[0].tabIndex).toBe(-1)
      expect(removeButtonsOf(fixture)[0].type).toBe('button')
    })

    it('becomes touched only when focus leaves the field', () => {
      inputOf(fixture).focus()
      removeButtonsOf(fixture)[0].focus()
      expect(host.touched()).toBe(false)

      removeButtonsOf(fixture)[0].blur()
      expect(host.touched()).toBe(true)
    })
  })
})

describe('ChipsFieldComponent texts', () => {
  it('uses the translated labels and messages', () => {
    const fixture = create(TranslatedHostComponent)
    expect(query(fixture, '.field__reset')?.getAttribute('aria-label')).toBe(
      'Obriši sve'
    )
    expect(removeButtonsOf(fixture)[0].getAttribute('aria-label')).toBe(
      'Ukloni a'
    )

    type(fixture, 'a,b,')
    expect(announcementOf(fixture)).toBe('Dodano: 2')

    press(fixture, 'Backspace')
    expect(announcementOf(fixture)).toBe('Uklonjeno b')
    fixture.nativeElement.remove()
  })

  it('accepts boolean inputs as plain attributes', () => {
    const fixture = create(TranslatedHostComponent)

    expect(query(fixture, '.field__required')).not.toBeNull()
    expect(inputOf(fixture).getAttribute('aria-required')).toBe('true')
    fixture.nativeElement.remove()
  })
})

describe('ChipsFieldComponent in a signal form', () => {
  let fixture: ComponentFixture<SignalFormHostComponent>
  let host: SignalFormHostComponent

  beforeEach(() => {
    fixture = create(SignalFormHostComponent)
    host = fixture.componentInstance
  })

  afterEach(() => (fixture.nativeElement as HTMLElement).remove())

  it('shows the required marker and the error after a visit', () => {
    expect(query(fixture, '.field__required')).not.toBeNull()
    expect(query(fixture, '.field--invalid')).toBeNull()

    inputOf(fixture).focus()
    inputOf(fixture).blur()
    fixture.detectChanges()

    expect(host.field().touched()).toBe(true)
    expect(query(fixture, '.field--invalid')).not.toBeNull()
    expect(inputOf(fixture).getAttribute('aria-invalid')).toBe('true')

    type(fixture, 'a,')

    expect(host.field().valid()).toBe(true)
    expect(host.field().dirty()).toBe(true)
    expect(query(fixture, '.field--invalid')).toBeNull()
  })

  it('returns to untouched and stays dirty after clearing', () => {
    type(fixture, 'a,')
    host.field().markAsTouched()
    fixture.detectChanges()

    query(fixture, '.field__reset')?.click()
    fixture.detectChanges()

    expect(host.value()).toEqual([])
    expect(host.field().touched()).toBe(false)
    expect(host.field().dirty()).toBe(true)
  })

  it('drops unfinished text when the form resets', () => {
    type(fixture, 'draft')

    host.field().reset(['x'])
    fixture.detectChanges()

    expect(inputOf(fixture).value).toBe('')
    expect(chipsOf(fixture)).toEqual(['x'])
  })

  it('focuses the input on request', () => {
    host.field().focusBoundControl()

    expect(document.activeElement).toBe(inputOf(fixture))
  })

  it('does not look invalid while the form field is untouched', () => {
    host.isReadonly.set(true)
    fixture.detectChanges()
    inputOf(fixture).focus()
    inputOf(fixture).blur()
    host.isReadonly.set(false)
    fixture.detectChanges()

    expect(query(fixture, '.field--invalid') !== null).toBe(
      host.field().touched()
    )
  })

  it('follows disabled and readonly from the schema', () => {
    host.isDisabled.set(true)
    fixture.detectChanges()
    expect(inputOf(fixture).disabled).toBe(true)

    host.isDisabled.set(false)
    host.isReadonly.set(true)
    fixture.detectChanges()
    expect(inputOf(fixture).disabled).toBe(false)
    expect(inputOf(fixture).readOnly).toBe(true)
  })
})

describe('ChipsFieldComponent in classic forms', () => {
  it('works with formControl', () => {
    const fixture = create(ReactiveHostComponent)
    const { control } = fixture.componentInstance
    expect(chipsOf(fixture)).toEqual(['a'])

    type(fixture, 'b,')
    expect(control.value).toEqual(['a', 'b'])
    expect(control.dirty).toBe(true)

    inputOf(fixture).focus()
    inputOf(fixture).blur()
    fixture.detectChanges()
    expect(control.touched).toBe(true)

    query(fixture, '.field__reset')?.click()
    fixture.detectChanges()
    expect(control.value).toEqual([])
    expect(control.valid).toBe(false)
    expect(control.touched).toBe(false)

    control.disable()
    fixture.detectChanges()
    expect(inputOf(fixture).disabled).toBe(true)
    fixture.nativeElement.remove()
  })

  it('works with formControlName and waits for submit', () => {
    const fixture = create(FormControlNameHostComponent)
    const { group } = fixture.componentInstance

    inputOf(fixture).focus()
    inputOf(fixture).blur()
    fixture.detectChanges()
    expect(group.touched).toBe(false)
    expect(query(fixture, '.field--invalid')).toBeNull()

    type(fixture, 'a,')
    query(fixture, 'form')?.dispatchEvent(new Event('submit'))
    expect(group.value).toEqual({ tags: ['a'] })
    fixture.nativeElement.remove()
  })

  it('accepts the null of a reactive reset', () => {
    const fixture = create(ReactiveHostComponent)
    const { control } = fixture.componentInstance

    control.reset()
    fixture.detectChanges()
    expect(chipsOf(fixture)).toEqual([])

    type(fixture, 'b,')
    expect(control.value).toEqual(['b'])
    fixture.nativeElement.remove()
  })

  it('works with ngModel', async () => {
    const fixture = create(NgModelHostComponent)
    await fixture.whenStable()
    fixture.detectChanges()
    expect(chipsOf(fixture)).toEqual(['a'])

    type(fixture, 'b,')
    expect(fixture.componentInstance.tags()).toEqual(['a', 'b'])
    expect(fixture.componentInstance.model().valid).toBe(true)

    query(fixture, '.field__reset')?.click()
    expect(fixture.componentInstance.tags()).toEqual([])
    expect(fixture.componentInstance.model().valid).toBe(false)
    fixture.nativeElement.remove()
  })
})
