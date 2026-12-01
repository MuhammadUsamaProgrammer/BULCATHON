import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { competitionIn, contentWith, servicesWith } from '@/tests/contentFixtures';
import { renderApp } from '@/tests/renderApp';

async function results() {
  const list = await screen.findByRole('list', { name: 'Competition results' });
  return within(list).getAllByRole('listitem');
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
    [/^Business/, 1],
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
    const titles = items.map((item) => within(item).getByRole('heading').textContent);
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
    expect(within(items[0] as HTMLElement).getByRole('heading')).toHaveTextContent(
      'Capture the Flag',
    );

    await user.clear(search);
    await user.type(search, 'quidditch');
    expect(screen.getByText('No competitions match')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all competitions' }));
    expect(await results()).toHaveLength(11);
  });

  it('shows card fees, prizes and a demo-labelled CTF seat indicator', async () => {
    renderApp(
      '/competitions?category=tech',
      servicesWith(contentWith(), { ctf: { pending: 2, confirmed: 5 } }),
    );
    const items = await results();
    const ctf = items.find((item) => item.textContent?.includes('Capture the Flag')) as HTMLElement;
    expect(await within(ctf).findByText('18 of 25 seats left')).toBeInTheDocument();
    expect(within(ctf).getByText('Demo count')).toBeInTheDocument();
    expect(within(ctf).getByText('Rs 300')).toBeInTheDocument();
    expect(within(ctf).getByText('Rs 1,000')).toBeInTheDocument();
    expect(within(ctf).getByText('Rs 5,000')).toBeInTheDocument();
    expect(within(ctf).getByText('Fee basis: Per person')).toBeInTheDocument();
    expect(
      within(ctf).getByRole('link', { name: /View details for Capture the Flag/ }),
    ).toHaveAttribute('href', '/competitions/ctf');

    // Only capped competitions show a seat indicator.
    const others = items.filter((item) => item !== ctf);
    for (const item of others) {
      expect(within(item).queryByText(/seats left/)).not.toBeInTheDocument();
    }
  });

  it('labels closed and sold-out competitions', async () => {
    const content = contentWith((c) => {
      competitionIn(c, 'chess').registrationOpen = false;
    });
    renderApp('/competitions', servicesWith(content, { ctf: { pending: 10, confirmed: 15 } }));
    const items = await results();
    const chess = items.find((item) =>
      item.textContent?.includes('Gaming Arena: Chess'),
    ) as HTMLElement;
    const ctf = items.find((item) => item.textContent?.includes('Capture the Flag')) as HTMLElement;
    expect(within(chess).getByText('Registration closed')).toBeInTheDocument();
    expect(await within(ctf).findByText('Sold out')).toBeInTheDocument();
    expect(within(ctf).getByText('All 25 seats taken')).toBeInTheDocument();
  });
});
