import { Component, signal } from '@angular/core';
import { experienceSection, jobs } from '../../content';
import { RevealDirective } from '../../directives/reveal.directive';
import { SpyDirective } from '../../directives/spy.directive';
import { LocalizePipe } from '../../shared/localize.pipe';
import { SectionHeader } from '../../shared/section-header/section-header.component';

/** Experiência (DESIGN §4.5): acordeão com um signal de aberto/fechado por emprego; MXM começa aberta. */
@Component({
  selector: 'app-experience',
  imports: [LocalizePipe, RevealDirective, SectionHeader, SpyDirective],
  templateUrl: './experience.component.html',
  styleUrl: './experience.component.css',
})
export class Experience {
  protected readonly heading = experienceSection;
  protected readonly jobs = jobs.map((job) => ({
    ...job,
    panelId: `job-${job.id}`,
    open: signal(job.openByDefault),
  }));
}
