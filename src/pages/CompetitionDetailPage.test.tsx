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
  it('follows the brief template and omits sections the organizers did not supply', async () => {
    await openDetail('data-hackathon');
    for (const title of ['Overview', 'Rules']) {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    }
    for (const title of ['Submission', 'Judging and scoring']) {
      expect(screen.queryByRole('heading', { level: 2, name: title })).not.toBeInTheDocument();
    }
    expect(screen.queryByText('Details coming soon')).not.toBeInTheDocument();
    expect(screen.queryByText(/submission\.csv/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'The challenge' })).toBeInTheDocument();
    const format = screen.getByRole('table', { name: 'Data Hackathon competition format' });
    expect(within(format).getByRole('rowheader', { name: 'Duration' })).toBeInTheDocument();
    expect(within(format).getByText('150 minutes.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download Competition Format' })).toHaveAttribute(
      'href',
      '/downloads/bulcathon-data-competition-format.docx',
    );
    // No invented durations or timings.
    expect(within(keyFacts()).queryByText(/Duration/)).not.toBeInTheDocument();
  });

  it('keeps an overview placeholder when a competition has no content yet', async () => {
    const content = contentWith((c) => {
      competitionIn(c, 'chess').sections = {
        overview: null,
        rules: null,
        submission: null,
        judging: null,
      };
    });
    await openDetail('chess', servicesWith(content));
    expect(screen.getByRole('heading', { level: 2, name: 'Overview' })).toBeInTheDocument();
    expect(screen.getAllByText('Details coming soon')).toHaveLength(1);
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
    expect(screen.getByRole('heading', { level: 3, name: 'Evidence' })).toBeInTheDocument();
    expect(screen.getByText('Google Cloud Console')).toBeInTheDocument();
    expect(screen.getByText(/one Word document named FullName_Cloud/)).toBeInTheDocument();
  });

  it('shows CTF fees in the key facts without any public seat count (F06)', async () => {
    await openDetail('ctf', servicesWith(contentWith(), { ctf: { pending: 1, confirmed: 23 } }));
    const facts = keyFacts();
    expect(await within(facts).findByText('Optional DJ Night ticket +Rs 500')).toBeInTheDocument();
    expect(screen.queryByText(/seats? left|seats? taken|Demo count/i)).not.toBeInTheDocument();
    expect(within(facts).getByText('DJ Night ticket included')).toBeInTheDocument();
    expect(screen.getByText('Hack smart. Hack fair. Stay in scope.')).toBeInTheDocument();
  });

  it('disables registration with a neutral reason when the CTF cap is reached', async () => {
    await openDetail('ctf', servicesWith(contentWith(), { ctf: { pending: 5, confirmed: 20 } }));
    await screen.findAllByRole('button', { name: 'Registration unavailable' });
    expect(
      screen.queryByRole('link', { name: 'Register for this competition' }),
    ).not.toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: 'Registration unavailable' });
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button).toBeDisabled();
      expect(button).toHaveAccessibleDescription('Registration for this competition is closed.');
    }
    expect(screen.queryByText(/seat|sold out/i)).not.toBeInTheDocument();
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
    expect(within(facts).getByText('Rs 5,000 + RIZQ mentorship')).toBeInTheDocument();
    expect(within(facts).getByText('Prizes are awarded per team.')).toBeInTheDocument();
    expect(within(facts).getByText('Optional DJ Night +Rs 500 per member')).toBeInTheDocument();
    expect(within(facts).getByText('DJ Night included for every team member')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Winning team opportunity' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/subject to mentor availability and eligibility/)).toBeInTheDocument();
    expect(screen.getByText('Social impact and relevance')).toBeInTheDocument();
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
      'Powered by Canva Student Community BULC',
    );
  });
});
