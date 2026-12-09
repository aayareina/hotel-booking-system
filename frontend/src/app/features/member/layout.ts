import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  template: '<section class="shell member-content"><router-outlet /></section>',
})
export class MemberLayout {}
