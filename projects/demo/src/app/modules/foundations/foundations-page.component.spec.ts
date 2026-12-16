import { TestBed } from '@angular/core/testing';
import { customIcons, provideDocumentBuilder } from 'document-builder';
import { FoundationsPageComponent } from './foundations-page.component';

describe('FoundationsPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [FoundationsPageComponent],
      providers: [provideDocumentBuilder()],
    });
  });

  it('shows every plugin icon', async () => {
    const fixture = TestBed.createComponent(FoundationsPageComponent);
    await fixture.whenStable();

    const icons = fixture.nativeElement.querySelectorAll('.icon-item');

    expect(icons.length).toBe(Object.keys(customIcons).length);
  });

  it('switches to right-to-left when an Arabic locale is chosen', async () => {
    const fixture = TestBed.createComponent(FoundationsPageComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const select: HTMLSelectElement = element.querySelector('select')!;

    select.value = 'ar-EG';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(element.querySelector('.direction')?.textContent?.trim()).toBe('rtl');
  });
});
