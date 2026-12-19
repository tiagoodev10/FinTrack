import { DOCUMENT } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-google-callback',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="callback-page">
      <section class="callback-card" aria-live="polite">
        <h1>{{ error ? 'Não foi possível entrar' : 'Conectando sua conta...' }}</h1>
        <p>{{ error || 'Estamos finalizando sua autenticação com o Google.' }}</p>
        @if (error) {
          <a routerLink="/">Voltar para o login</a>
        }
      </section>
    </main>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; color: #edf5ef; background: #0d1511; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
    .callback-page { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
    .callback-card { width: min(440px, 100%); border: 1px solid rgba(210, 228, 216, .16); border-radius: 16px; padding: 32px; background: #121d17; }
    h1 { margin: 0 0 12px; font-size: 24px; }
    p { margin: 0 0 20px; color: #b6c4bb; }
    a { color: #9ce0ad; }
  `],
})
export class GoogleCallbackComponent implements OnInit {
  error = '';

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  ngOnInit(): void {
    const window = this.document.defaultView;
    const parameters = new URLSearchParams(window?.location.hash.slice(1) ?? '');
    const code = parameters.get('code');
    const error = parameters.get('error');
    window?.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);

    if (error) {
      this.error = error === 'google_not_configured'
        ? 'O acesso com Google ainda não está configurado.'
        : 'Verifique sua conexão e tente novamente.';
      return;
    }
    if (!code) {
      this.error = 'Não foi possível validar a resposta do Google. Tente novamente.';
      return;
    }

    this.auth.exchangeGoogleCode(code).subscribe({
      next: () => void this.router.navigateByUrl('/search'),
      error: () => {
        this.error = 'Não foi possível concluir o acesso. Tente novamente.';
      },
    });
  }
}
