import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { FormControl } from '@angular/forms'
import { disabled, form, readonly } from '@angular/forms/signals'
import {
  chipsMaxCount,
  chipsMinCount,
  chipsPattern,
  chipsUnique
} from 'ngx-chips-field'

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

@Component({
  selector: 'ngx-libs-workspace-chips-field-demo',
  templateUrl: './chips-field.component.html',
  styleUrls: ['./chips-field.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false
})
export class ChipsFieldDemoComponent {
  protected readonly basicValue = signal(['angular', 'signals'])
  protected readonly basicDisabled = signal(false)
  protected readonly basicForm = form(this.basicValue, p => {
    chipsUnique(p)
    disabled(p, () => this.basicDisabled())
  })

  protected readonly recipients = signal<string[]>([])
  protected readonly recipientsForm = form(this.recipients, p => {
    chipsMinCount(p, 1)
    chipsMaxCount(p, 5)
    chipsPattern(p, EMAIL)
  })

  protected readonly skills = new FormControl(['typescript'], {
    nonNullable: true
  })

  protected readonly readonlyValue = signal(['stable', 'v1', 'mit'])
  protected readonly readonlyForm = form(this.readonlyValue, p => {
    readonly(p, () => true)
  })

  protected readonly basicSnippet = `readonly value = signal(['angular', 'signals'])
readonly field = form(this.value)

/*
 * template
 * <ngx-chips-field
 *   [formField]="field"
 *   label="Tags"
 *   placeholder="Add a tag"
 * />
 */`

  protected readonly recipientsSnippet = `readonly value = signal<string[]>([])
readonly field = form(this.value, p => {
  chipsMinCount(p, 1)
  chipsMaxCount(p, 5)
  chipsPattern(p, /^[^\\s@]+@[^\\s@.]+(\\.[^\\s@.]+)+$/)
})

/*
 * template
 * <ngx-chips-field
 *   [formField]="field"
 *   label="Recipients"
 * />
 */`

  protected readonly reactiveSnippet = `readonly skills = new FormControl(['typescript'], {
  nonNullable: true
})

/*
 * template
 * <ngx-chips-field
 *   [formControl]="skills"
 *   label="Skills"
 * />
 */`

  protected readonly readonlySnippet = `readonly value = signal(['stable', 'v1', 'mit'])
readonly field = form(this.value, p => {
  readonly(p, () => true)
})

/*
 * template
 * <ngx-chips-field
 *   [formField]="field"
 *   label="Release labels"
 * />
 */`

  protected resetBasic(): void {
    this.basicForm().reset(['angular', 'signals'])
    this.basicDisabled.set(false)
  }

  protected resetRecipients(): void {
    this.recipientsForm().reset([])
  }

  protected patchRecipients(): void {
    this.recipients.set(['ana@example.com', 'ivo@example.com'])
  }

  protected patchInvalidRecipients(): void {
    this.recipients.set(['ana@example.com', 'not-an-email'])
  }
}
