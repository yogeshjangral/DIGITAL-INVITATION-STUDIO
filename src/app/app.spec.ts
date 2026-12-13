import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { LoadingSpinnerComponent } from './shared/ui/loading-spinner';

describe('Studio routing', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
  });

  it.each([
    ['/', 'public', 'Every Invitation'],
    ['/templates', 'public', 'Explore Templates'],
    ['/templates/rose', 'public', 'Template Details'],
    ['/preview/rose', 'public', 'Invitation Preview'],
    ['/login', 'public', 'Login'],
    ['/register', 'public', 'Register'],
    ['/dashboard', 'customer', 'Customer Dashboard'],
    ['/editor/rose', 'customer', 'Invitation Editor'],
    ['/privacy', 'public', 'Privacy Policy'],
    ['/terms', 'public', 'Terms and Conditions'],
    ['/admin', 'admin', 'Admin Dashboard'],
    ['/unknown/path', 'public', 'Page not found'],
  ])('renders %s in the %s layout', async (url, layout, heading) => {
    const harness = await RouterTestingHarness.create(url);
    const element = harness.routeNativeElement!;
    expect(element.localName).toBe(`app-${layout}-layout`);
    expect(element.querySelector('main h1')?.textContent).toContain(heading);
    expect(!!element.querySelector('footer')).toBe(layout === 'public');
  });

  it('shows the matching artwork and editor link for a featured invitation', async () => {
    const harness = await RouterTestingHarness.create('/preview/luxury-floral');
    const preview = harness.routeNativeElement!.querySelector('main')!;
    expect(preview.querySelector('img')?.getAttribute('src')).toContain('luxury-floral.webp');
    expect(preview.querySelector('a')?.getAttribute('href')).toBe('/editor/luxury-floral');
  });

  it('opens one FAQ answer at a time and allows collapsing it', async () => {
    const harness = await RouterTestingHarness.create('/');
    const buttons = harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('app-faq-section button');
    expect(buttons).toHaveLength(7);
    buttons[0].click();
    harness.detectChanges();
    expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
    buttons[1].click();
    harness.detectChanges();
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
    expect(buttons[1].getAttribute('aria-expanded')).toBe('true');
    buttons[1].click();
    harness.detectChanges();
    expect(buttons[1].getAttribute('aria-expanded')).toBe('false');
  });

  it('validates email before adding an address to the studio list', async () => {
    const harness = await RouterTestingHarness.create('/');
    const form = harness.routeNativeElement!.querySelector('app-newsletter-section form')!;
    const input = form.querySelector('input')!;
    const button = form.querySelector('button')!;
    input.value = 'incomplete';
    button.click();
    harness.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const post = vi.spyOn(globalThis,'fetch').mockResolvedValue(Response.json({}));
    input.value = 'guest@example.com';
    button.click();
    harness.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('false');
    expect(post).toHaveBeenCalledWith('/api/subscribe', expect.objectContaining({method:'POST'}));
    post.mockRestore();
  });

  it('keeps the Templates link active on a template detail page', async () => {
    const harness = await RouterTestingHarness.create('/templates/rose?color=gold');
    const active = harness.routeNativeElement!.querySelectorAll('header [aria-current="page"]');
    expect(active).toHaveLength(1);
    expect(active[0].textContent).toContain('Explore Templates');
  });

  it('closes the menu on Escape and returns focus to its trigger', async () => {
    const harness = await RouterTestingHarness.create('/');
    const header = harness.routeNativeElement!.querySelector('header')!;
    const toggle = header.querySelector('button')!;
    toggle.click();
    harness.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    header.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    harness.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });
});

it('gives the loading indicator a configurable accessible name', () => {
  const fixture = TestBed.createComponent(LoadingSpinnerComponent);
  fixture.componentRef.setInput('label', 'Loading invitations');
  fixture.detectChanges();
  const spinner: HTMLElement = fixture.nativeElement.querySelector('[role="progressbar"]');
  expect(spinner.getAttribute('aria-label')).toBe('Loading invitations');
});
