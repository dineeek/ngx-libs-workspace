import { NgModule } from '@angular/core'
import { RouterModule, Routes } from '@angular/router'
import { provideTimePipes } from 'ngx-time-ago-pipes'
import { HomeComponent } from './home/home.component'
import { PassCodeDemoComponent } from './demos/pass-code/pass-code.component'
import { NumericRangeFormFieldDemoComponent } from './demos/numeric-range-form-field/numeric-range-form-field.component'
import { PhoneFormFieldDemoComponent } from './demos/phone-form-field/phone-form-field.component'
import { TimeRangeFormFieldDemoComponent } from './demos/time-range-form-field/time-range-form-field.component'
import { OverflowTooltipDemoComponent } from './demos/overflow-tooltip/overflow-tooltip.component'
import { ChipsFieldDemoComponent } from './demos/chips-field/chips-field.component'
import { SessionTimeoutDemoComponent } from './demos/session-timeout/session-timeout.component'
import { demoLanguage } from './demos/time-ago-pipes/demo-language'
import { TimeAgoPipesDemoComponent } from './demos/time-ago-pipes/time-ago-pipes.component'

const routes: Routes = [
  { path: '', component: HomeComponent, pathMatch: 'full' },
  { path: 'ngx-pass-code', component: PassCodeDemoComponent },
  {
    path: 'ngx-numeric-range-form-field',
    component: NumericRangeFormFieldDemoComponent
  },
  { path: 'ngx-phone-form-field', component: PhoneFormFieldDemoComponent },
  {
    path: 'ngx-time-range-form-field',
    component: TimeRangeFormFieldDemoComponent
  },
  { path: 'ngx-overflow-tooltip', component: OverflowTooltipDemoComponent },
  { path: 'ngx-chips-field', component: ChipsFieldDemoComponent },
  { path: 'ngx-session-timeout', component: SessionTimeoutDemoComponent },
  {
    path: 'ngx-time-ago-pipes',
    component: TimeAgoPipesDemoComponent,
    providers: [provideTimePipes({ locale: demoLanguage })]
  },
  { path: '**', redirectTo: '' }
]

@NgModule({
  imports: [
    RouterModule.forRoot(routes, {
      scrollPositionRestoration: 'top',
      anchorScrolling: 'enabled'
    })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule {}
