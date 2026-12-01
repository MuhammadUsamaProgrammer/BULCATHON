import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { competitionIn, contentWith, servicesWith } from '@/tests/contentFixtures';
import { renderApp } from '@/tests/renderApp';

async function openDetail(slug: string, services = servicesWith()) {
  const utils = renderApp(`/competitions/${slug}`, services);
  await screen.findByRole('heading', { level: 1 });
  return utils;
}

function keyFacts() {
  return screen.getByRole('complementary', { name: 'Key facts' });
}

describe('Competition detail template', () => {
  it('shows "Details coming soon" for every section without content', async () => {
    await openDetail('data-hackathon');
    for (const title of [
      'Overview',
      'Format and rounds',
      'Judging criteria',
      'Rules',
      'What to bring',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    }
    expect(screen.getAllByText('Details coming soon')).toHaveLength(5);
    expect(within(keyFacts()).getByText('Duration to be announced')).toBeInTheDocument();
  });

  it('renders Vibe Coding content, tagline and judging weights', async () => {
    await openDetail('vibe-coding');
    expect(screen.getByText('Think it. Prompt it. Build it.')).toBeInTheDocument();
    expect(screen.getByText('UI/UX and visual design')).toBeInTheDocument();
    expect(screen.getAllByText('25%')).toHaveLength(2);
    expect(screen.getByText('Pre-built projects are not allowed.')).toBeInTheDocument();
    expect(screen.queryByText('Details coming soon')).not.toBeInTheDocument();
  });

  it('shows Cloud Quest rounds and requirements', async () => {
    await openDetail('cloud-quest');
    expect(
      screen.getByRole('heading', { level: 3, name: 'Round 1 — Practical' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Build a Secure Google Cloud Network')).toBeInTheDocument();
    expect(screen.getByText('A stable internet connection is needed')).toBeInTheDocument();
  });

  it('shows CTF seats and fees in the key facts', async () => {
    await openDetail('ctf', servicesWith(contentWith(), { ctf: { pending: 1, confirmed: 23 } }));
    const facts = keyFacts();
    expect(await within(facts).findByText('1 of 25 seats left')).toBeInTheDocument();
    expect(within(facts).getByText('Demo count')).toBeInTheDocument();
    expect(within(facts).getByText('Optional social ticket +Rs 500')).toBeInTheDocument();
    expect(within(facts).getByText('Social ticket included')).toBeInTheDocument();
    expect(screen.getByText('Students from other universities: CNIC')).toBeInTheDocument();
  });

  it('disables registration and explains why when CTF is sold out', async () => {
    await openDetail('ctf', servicesWith(contentWith(), { ctf: { pending: 5, confirmed: 20 } }));
    await screen.findAllByRole('button', { name: 'Registration unavailable' });
    expect(
      screen.queryByRole('link', { name: 'Register for this competition' }),
    ).not.toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: 'Registration unavailable' });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button).toBeDisabled();
      expect(button).toHaveAccessibleDescription('All seats for this competition have been taken.');
    }
  });

  it('disables registration when the competition or global switch is closed', async () => {
    const closedOne = contentWith((c) => {
      competitionIn(c, 'mun').registrationOpen = false;
    });
    const { unmount } = await openDetail('mun', servicesWith(closedOne));
    expect(screen.getAllByText('Registration for this competition is closed.')).toHaveLength(2);
    unmount();

    const closedAll = contentWith((c) => {
      c.registration.globalOpen = false;
    });
    await openDetail('fifa', servicesWith(closedAll));
    expect(screen.getAllByText('Registration is currently closed.')).toHaveLength(2);
  });

  it('shows Launchpad Live team size, per-team prizes and the opportunity package', async () => {
    await openDetail('launchpad-live');
    const facts = keyFacts();
    expect(within(facts).getByText('1–4 members, including the captain')).toBeInTheDocument();
    expect(within(facts).getByText('Rs 5,000 + RIZQ opportunity package')).toBeInTheDocument();
    expect(within(facts).getByText('Prizes are awarded per team.')).toBeInTheDocument();
    expect(within(facts).getAllByText(/policy TBC|coverage TBC/)).toHaveLength(2);
    expect(
      screen.getByRole('heading', { level: 2, name: 'RIZQ opportunity package' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/not a guarantee of registration or funding/)).toBeInTheDocument();
    expect(screen.getByText('Judges to be announced.')).toBeInTheDocument();
  });

  it('shows PUBG squad rules and links to the other Gaming Arena games', async () => {
    await openDetail('pubg-mobile');
    expect(
      within(keyFacts()).getByText('Exactly 4 members, including the captain'),
    ).toBeInTheDocument();
    expect(within(keyFacts()).getByText('Prizes are awarded per squad.')).toBeInTheDocument();
    const arena = screen
      .getByRole('heading', { level: 2, name: 'More from the Gaming Arena' })
      .closest('section') as HTMLElement;
    const links = within(arena).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/competitions/chess',
      '/competitions/tekken',
      '/competitions/fifa',
    ]);
  });

  it('labels MUN awards', async () => {
    await openDetail('mun');
    const facts = keyFacts();
    expect(within(facts).getByText('Best Delegate')).toBeInTheDocument();
    expect(within(facts).getByText('Outstanding Delegate')).toBeInTheDocument();
    expect(within(facts).getByText('Certificates')).toBeInTheDocument();
  });

  it('credits Canva as "Powered by" on Graphic Designing', async () => {
    await openDetail('graphic-design');
    expect(screen.getByText(/Powered by/)).toHaveTextContent(
      'Powered by Canva Student Chapter BULC',
    );
  });
});
