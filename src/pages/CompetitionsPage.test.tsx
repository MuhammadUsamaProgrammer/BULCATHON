import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { competitionIn, contentWith, servicesWith } from '@/tests/contentFixtures';
import { renderApp } from '@/tests/renderApp';

/** One element per competition, across the division groups. */
async function results() {
  const region = await screen.findByRole('region', { name: 'Competition results' });
  return Array.from(region.querySelectorAll<HTMLElement>('[data-competition-id]'));
}

/** A card's competition name: its first heading. */
function titleOf(item: HTMLElement) {
  return within(item).getAllByRole('heading')[0]?.textContent;
}

function filterButton(name: RegExp) {
  const group = screen.getByRole('group', { name: 'Filter by category' });
  return within(group).getByRole('button', { name });
}

describe('Competitions page', () => {
  it.each([
    [/^All/, 11],
    [/^Tech/, 4],
    [/^Creative/, 1],
    [/^Startup/, 1],
    [/^Debate/, 1],
    [/^Gaming/, 4],
  ])('filter %s shows %i cards without duplicates and keeps focus', async (name, expected) => {
    const user = userEvent.setup();
    renderApp('/competitions');
    await results();
    const button = filterButton(name);
    await user.click(button);

    const items = await results();
    expect(items).toHaveLength(expected);
    const titles = items.map(titleOf);
    expect(new Set(titles).size).toBe(titles.length);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent(`Showing ${expected} competition`);
  });

  it('keeps keyboard users on the filter when activating with Enter', async () => {
    const user = userEvent.setup();
    renderApp('/competitions');
    await results();
    filterButton(/^Gaming/).focus();
    await user.keyboard('{Enter}');
    expect(await results()).toHaveLength(4);
    expect(filterButton(/^Gaming/)).toHaveFocus();
  });

  it('applies a category from a deep link and syncs the URL', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/competitions?category=gaming');
    expect(await results()).toHaveLength(4);
    expect(filterButton(/^Gaming/)).toHaveAttribute('aria-pressed', 'true');

    await user.click(filterButton(/^Tech/));
    expect(router.state.location.search).toBe('?category=tech');
    await user.click(filterButton(/^All/));
    expect(router.state.location.search).toBe('');
  });

  it('falls back to all competitions for an invalid category', async () => {
    renderApp('/competitions?category=%3Cscript%3E');
    expect(await results()).toHaveLength(11);
    expect(filterButton(/^All/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('searches by society and offers a reset from the empty state', async () => {
    const user = userEvent.setup();
    renderApp('/competitions');
    await results();
    const search = screen.getByRole('searchbox', { name: 'Search competitions' });

    await user.type(search, 'owasp');
    const items = await results();
    expect(items).toHaveLength(1);
    expect(titleOf(items[0] as HTMLElement)).toBe('Capture the Flag');

    await user.clear(search);
    await user.type(search, 'quidditch');
    expect(screen.getByText('No competitions match')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all competitions' }));
    expect(await results()).toHaveLength(11);
  });

  it('shows card fees and the Rs 8,000 prize pool, never seat counts (F05, F06)', async () => {
    renderApp(
      '/competitions?category=tech',
      servicesWith(contentWith(), { ctf: { pending: 2, confirmed: 5 } }),
    );
    const items = await results();
    const ctf = items.find((item) => item.textContent?.includes('Capture the Flag')) as HTMLElement;
    expect(within(ctf).getByText('Rs 300')).toBeInTheDocument();
    expect(within(ctf).getByText('Rs 1,000')).toBeInTheDocument();
    expect(within(ctf).getByText('Prize pool')).toBeInTheDocument();
    expect(within(ctf).getByText('Rs 8,000')).toBeInTheDocument();
    expect(within(ctf).queryByText('Rs 5,000')).not.toBeInTheDocument();
    expect(within(ctf).getByText('Fee basis: Per person')).toBeInTheDocument();
    expect(
      within(ctf).getByRole('link', { name: /View details for Capture the Flag/ }),
    ).toHaveAttribute('href', '/competitions/ctf');

    for (const item of items) {
      expect(within(item).getByText('Rs 8,000')).toBeInTheDocument();
      expect(within(item).queryByText(/seat|Demo count/i)).not.toBeInTheDocument();
    }
  });

  it('labels closed and capped competitions with the same neutral state', async () => {
    const content = contentWith((c) => {
      competitionIn(c, 'chess').registrationOpen = false;
    });
    renderApp('/competitions', servicesWith(content, { ctf: { pending: 10, confirmed: 15 } }));
    const items = await results();
    const chess = items.find((item) => item.textContent?.includes('Chess')) as HTMLElement;
    const ctf = items.find((item) => item.textContent?.includes('Capture the Flag')) as HTMLElement;
    expect(within(chess).getByText('Registration closed')).toBeInTheDocument();
    expect(await within(ctf).findByText('Registration closed')).toBeInTheDocument();
    expect(within(ctf).queryByText(/sold out|seats/i)).not.toBeInTheDocument();
  });

  it('groups every competition by division and features Launchpad Live and MUN (F07, F08)', async () => {
    renderApp('/competitions');
    await results();
    const region = screen.getByRole('region', { name: 'Competition results' });
    const divisions = within(region)
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent?.replace(/\d+$/, ''));
    expect(divisions).toEqual(['Tech', 'Creative', 'Startup', 'Debate', 'Gaming']);
    for (const name of [/^Launchpad Live/, /^One Day MUN Committee$/]) {
      const card = screen.getByRole('heading', { level: 3, name }).closest('article');
      expect(card).toHaveTextContent('Featured');
      expect(card).toHaveTextContent('Rs 8,000');
    }
  });
});
