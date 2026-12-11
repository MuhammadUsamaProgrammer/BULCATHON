import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { createMockServices } from '@/services/mock';
import { renderApp } from '@/tests/renderApp';

describe('application routes', () => {
  it.each([
    ['/', /BULCATHON\s*2026/],
    ['/competitions', /^Competitions$/],
    ['/competitions/ctf', /^Capture the Flag$/],
    ['/sessions', /^Sessions$/],
    ['/organizers', /^Organizers$/],
    ['/dj-night', /^DJ Night$/],
    ['/fees-prizes', /^Fees & Prizes$/],
    ['/rules', /^Rules$/],
    ['/register', /^Register$/],
    ['/faq', /^FAQ & Contact$/],
  ])('renders %s with a single page heading inside the public shell', async (path, heading) => {
    renderApp(path);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });

  it('renders every competition detail route from canonical data', async () => {
    for (const competition of eventContent.competitions) {
      const { unmount } = renderApp(`/competitions/${competition.slug}`);
      expect(
        await screen.findByRole('heading', { level: 1, name: competition.name }),
      ).toBeInTheDocument();
      const ctas = screen.getAllByRole('link', { name: 'Register for this competition' });
      expect(ctas.length).toBeGreaterThan(0);
      for (const cta of ctas) {
        expect(cta).toHaveAttribute('href', `/register?competition=${competition.slug}`);
      }
      unmount();
    }
  });

  it('shows the branded 404 for unknown routes and unknown competition slugs', async () => {
    renderApp('/does-not-exist');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Back to home/ })).toHaveAttribute('href', '/');

    renderApp('/competitions/not-a-competition');
    expect(
      await screen.findAllByRole('heading', { level: 1, name: 'Page not found' }),
    ).not.toHaveLength(0);
  });

  it('shows the confirmed event date, 16 December 2026', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getAllByText('Wednesday, 16 December 2026').length).toBeGreaterThan(0);
    expect(screen.queryByText('Date to be announced')).not.toBeInTheDocument();
  });

  it('derives home stats from content', async () => {
    renderApp('/');
    const stats = await screen.findByRole('region', { name: 'Event highlights' });
    expect(within(stats).getByText('Rs 88,000')).toBeInTheDocument();
    expect(within(stats).getByText('11')).toBeInTheDocument();
    expect(within(stats).getByText('6')).toBeInTheDocument();
  });

  it('preselects a valid competition from the query string and ignores invalid ones', async () => {
    const first = renderApp('/register?competition=vibe-coding');
    expect(
      await screen.findByText('Registering for Vibe Coding Web Dev Competition'),
    ).toBeInTheDocument();
    first.unmount();

    const { unmount } = renderApp('/register?competition=%3Cscript%3E');
    await screen.findAllByRole('heading', { level: 1, name: 'Register' });
    expect(screen.queryByText(/Registering for/)).not.toBeInTheDocument();
    unmount();
  });

  it('exposes the FAQ contact anchor', async () => {
    const { container } = renderApp('/faq');
    await screen.findByRole('heading', { level: 1 });
    expect(container.querySelector('#contact')).not.toBeNull();
  });

  it('guards the lazy-loaded admin shell and labels it as a demo', async () => {
    const signedOut = renderApp('/admin');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Organizer sign-in' }),
    ).toBeVisible();
    signedOut.unmount();

    const services = createMockServices();
    await services.auth.signInDemo();
    renderApp('/admin', services);
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    expect(screen.getByText('Demo · not real authentication')).toBeVisible();
  });

  it('shows an error state with retry when content cannot be loaded', async () => {
    const broken = structuredClone(eventContent);
    for (const competition of broken.competitions) competition.fee.bulc.amount = -1;
    renderApp('/', createMockServices({ content: { content: broken } }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Event information is unavailable');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
