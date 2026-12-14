import { TestBed } from '@angular/core/testing';
import { provideDocumentBuilder } from '../../config/provide-document-builder';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  it('follows the operating system by default', () => {
    expect(TestBed.inject(ThemeService).mode()).toBe('system');
  });

  it('starts in the mode the host configures', () => {
    TestBed.configureTestingModule({ providers: [provideDocumentBuilder({ theme: 'dark' })] });

    expect(TestBed.inject(ThemeService).mode()).toBe('dark');
  });

  it('changes mode at runtime', () => {
    const service = TestBed.inject(ThemeService);

    service.setMode('light');

    expect(service.mode()).toBe('light');
  });
});
