import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  viewChildren
} from '@angular/core'
import { NgControl } from '@angular/forms'
import {
  FORM_FIELD,
  type FormValueControl,
  type ValidationError
} from '@angular/forms/signals'

const SEPARATOR = ','

const hasModifier = (event: KeyboardEvent): boolean =>
  event.altKey || event.ctrlKey || event.metaKey

let nextId = 0

@Component({
  selector: 'ngx-chips-field',
  templateUrl: './chips-field.component.html',
  styleUrls: ['./chips-field.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChipsFieldComponent implements FormValueControl<string[]> {
  readonly label = input('')
  readonly placeholder = input('')
  readonly allowDuplicates = input(false, { transform: booleanAttribute })
  readonly resettable = input(true, { transform: booleanAttribute })

  readonly resetLabel = input('Clear all')
  readonly removeLabel = input((chip: string) => `Remove ${chip}`)
  readonly addedMessage = input(
    (chips: readonly string[]) => `Added ${chips.join(', ')}`
  )
  readonly removedMessage = input((chip: string) => `Removed ${chip}`)
  readonly duplicateMessage = input(
    (chip: string) => `${chip} is already in the list`
  )

  readonly value = model<string[]>([])
  readonly disabled = input(false, { transform: booleanAttribute })
  readonly readonly = input(false, { transform: booleanAttribute })
  readonly required = input(false, { transform: booleanAttribute })
  readonly touched = model(false)
  readonly touch = output<void>()
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([])

  protected readonly inputId = `ngx-chips-field-${nextId++}`

  // A reactive control that is reset without a value writes null.
  protected readonly chips = computed<string[]>(() => this.value() ?? [])
  protected readonly isEditable = computed(
    () => !this.disabled() && !this.readonly()
  )
  protected readonly isInvalid = computed(
    () => this.touched() && this.errors().length > 0
  )
  protected readonly canReset = computed(
    () => this.resettable() && this.isEditable() && this.chips().length > 0
  )
  protected readonly duplicate = signal<string | null>(null)
  // Screen readers stay silent when the same text is set again, so every message is a new element.
  protected readonly announcements = signal<readonly { text: string }[]>([])

  private readonly textInput =
    viewChild.required<ElementRef<HTMLInputElement>>('textInput')
  private readonly removeButtons =
    viewChildren<ElementRef<HTMLButtonElement>>('removeButton')

  private readonly formField = inject(FORM_FIELD, {
    self: true,
    optional: true
  })
  private readonly ngControl = inject(NgControl, { self: true, optional: true })

  /** Called by Angular when `focusBoundControl()` targets this field. */
  focus(options?: FocusOptions): void {
    this.textInput().nativeElement.focus(options)
  }

  /** Called by Signal Forms when the form resets. Discards text not yet added. */
  reset(): void {
    this.textInput().nativeElement.value = ''
    this.duplicate.set(null)
    this.announcements.set([])
  }

  protected onInput(event: Event): void {
    this.duplicate.set(null)
    this.announcements.set([])

    const { value } = event.target as HTMLInputElement
    if (!(event as InputEvent).isComposing && value.includes(SEPARATOR)) {
      this.add(value.split(SEPARATOR))
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text') ?? ''
    if (!this.isEditable() || !/[\r\n]/.test(pasted)) {
      return
    }

    // The browser strips line breaks from text pasted into an input.
    event.preventDefault()
    const element = event.target as HTMLInputElement
    element.setRangeText(
      pasted.replace(/[\r\n]+/g, SEPARATOR),
      element.selectionStart ?? 0,
      element.selectionEnd ?? 0,
      'end'
    )
    this.add(element.value.split(SEPARATOR))
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    // Safari sends the Enter that ends a composition with keyCode 229.
    const isComposing = event.isComposing || event.keyCode === 229
    if (isComposing || hasModifier(event) || !this.isEditable()) {
      return
    }

    const element = event.target as HTMLInputElement
    const lastIndex = this.chips().length - 1
    const isCaretAtStart =
      element.selectionStart === 0 && element.selectionEnd === 0

    if (event.key === 'Enter' && element.value.trim()) {
      event.preventDefault()
      this.add([element.value])
    } else if (event.key === 'Backspace' && !element.value && !event.repeat) {
      this.remove(lastIndex)
    } else if (event.key === this.previousKey() && isCaretAtStart) {
      this.focusChip(lastIndex)
    }
  }

  protected onChipKeydown(event: KeyboardEvent, index: number): void {
    const isPrevious = event.key === this.previousKey()
    const isNext = event.key === this.nextKey()
    const isRemoval = event.key === 'Delete' || event.key === 'Backspace'
    if (hasModifier(event) || (!isPrevious && !isNext && !isRemoval)) {
      return
    }

    event.preventDefault()
    if (isRemoval) {
      this.onRemove(index)
    } else {
      this.focusChip(isPrevious ? Math.max(index - 1, 0) : index + 1)
    }
  }

  protected onRemove(index: number): void {
    // Move focus first: a removed element that has focus would mark the field as touched.
    if (index === this.chips().length - 1) {
      this.focus()
    } else {
      this.focusChip(index)
    }

    this.remove(index)
  }

  protected onReset(): void {
    this.focus()
    this.reset()
    this.value.set([])

    // FieldState.reset() also clears dirty, but clearing a value is a user change.
    const field = this.formField?.state()
    if (field) {
      field.reset([])
      field.markAsDirty()
    } else if (this.ngControl) {
      this.ngControl.control?.markAsUntouched()
    } else {
      this.touched.set(false)
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const control = event.currentTarget as HTMLElement
    if (control.contains(event.relatedTarget as Node | null)) {
      return
    }

    // A form decides itself when the field is touched, for example only on submit.
    if (!this.formField && !this.ngControl) {
      this.touched.set(true)
    }

    this.touch.emit()
  }

  protected onControlMousedown(event: MouseEvent): void {
    const target = event.target as HTMLElement
    if (target.closest('input, .field__chip-text')) {
      return
    }

    // Safari moves focus to the page when a button is pressed.
    event.preventDefault()
    if (!target.closest('button')) {
      this.focus()
    }
  }

  private add(texts: string[]): void {
    const next = [...this.chips()]
    const added: string[] = []
    let duplicate: string | null = null

    for (const chip of texts.map(text => text.trim()).filter(Boolean)) {
      if (!this.allowDuplicates() && next.includes(chip)) {
        duplicate = chip
      } else {
        next.push(chip)
        added.push(chip)
      }
    }

    if (added.length) {
      this.value.set(next)
    }

    this.textInput().nativeElement.value = added.length ? '' : (duplicate ?? '')
    this.duplicate.set(duplicate)
    const text = [
      added.length && this.addedMessage()(added),
      duplicate && this.duplicateMessage()(duplicate)
    ]
      .filter(Boolean)
      .join('. ')
    this.announcements.set([{ text }])
  }

  private remove(index: number): void {
    const removed = this.chips()[index]
    if (removed === undefined) {
      return
    }

    this.value.set(this.chips().filter((_, i) => i !== index))
    this.duplicate.set(null)
    this.announcements.set([{ text: this.removedMessage()(removed) }])
  }

  private focusChip(index: number): void {
    const button = this.removeButtons()[index] ?? this.textInput()
    button.nativeElement.focus()
  }

  private previousKey(): string {
    return this.isRtl() ? 'ArrowRight' : 'ArrowLeft'
  }

  private nextKey(): string {
    return this.isRtl() ? 'ArrowLeft' : 'ArrowRight'
  }

  private isRtl(): boolean {
    return getComputedStyle(this.textInput().nativeElement).direction === 'rtl'
  }
}
