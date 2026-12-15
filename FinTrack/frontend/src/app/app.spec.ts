import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        { provide: AuthService, useValue: { accessToken: null } },
      ],
    })
      .compileComponents();
  });

  it('shows login at the root route', async () => {
    const harness = await RouterTestingHarness.create('/');
    const heading = harness.routeNativeElement?.querySelector('h1')?.textContent;

    expect(heading).toContain('Entre na sua conta');
  });

  it('redirects unauthenticated search requests to login', async () => {
    const harness = await RouterTestingHarness.create('/search');
    const heading = harness.routeNativeElement?.querySelector('h1')?.textContent;

    expect(heading).toContain('Entre na sua conta');
  });

  it('opens the registration side at the register route', async () => {
    const harness = await RouterTestingHarness.create('/register');
    const heading = harness.routeNativeElement?.querySelector('#register-title')?.textContent;

    expect(heading).toContain('Crie sua conta');
  });

  it('switches auth sides in place and preserves registration input', async () => {
    const harness = await RouterTestingHarness.create('/');
    const root = harness.routeNativeElement;
    const createAccount = root?.querySelector<HTMLButtonElement>('.auth-switch button');

    createAccount?.click();
    harness.detectChanges();
    const nameInput = root?.querySelector<HTMLInputElement>('#register-name');
    if (!nameInput) throw new Error('Registration name field was not rendered.');
    nameInput.value = 'Ana';
    nameInput.dispatchEvent(new Event('input'));
    harness.detectChanges();

    root?.querySelector<HTMLButtonElement>('.register-card .auth-switch button')?.click();
    harness.detectChanges();
    root?.querySelector<HTMLButtonElement>('.auth-card:not(.register-card) .auth-switch button')?.click();
    harness.detectChanges();

    expect(root?.querySelector<HTMLInputElement>('#register-name')?.value).toBe('Ana');
    expect(root?.querySelector('.auth-shell')?.classList.contains('register-mode')).toBe(true);
  });
});
