import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SpeakerCard } from '@/components/event/SpeakerCard';
import { contentWith, servicesWith } from '@/tests/contentFixtures';
import { renderApp } from '@/tests/renderApp';

const PUBLIC_ROUTES = [
  '/',
  '/competitions',
  '/competitions/launchpad-live',
  '/sessions',
  '/dj-night',
  '/organizers',
  '/fees-prizes',
  '/rules',
  '/register',
  '/faq',
  '/missing-page',
];

describe('Home page', () => {
  it('renders the hero and stats without the removed "Who" claim (F02, F03)', async () => {
    renderApp('/');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest(
      'section',
    ) as HTMLElement;
    expect(hero).toHaveTextContent('Wednesday, 16 December 2026');
    expect(hero).toHaveTextContent('Bahria University Lahore Campus');
    expect(within(hero).getByRole('link', { name: 'Register Now' })).toBeInTheDocument();
    expect(within(hero).queryByText('Who')).not.toBeInTheDocument();
    expect(screen.queryByText(/Students from all universities/i)).not.toBeInTheDocument();

    const stats = screen.getByRole('region', { name: 'Event highlights' });
    expect(stats).toHaveTextContent('Rs 88,000');
    for (const [value, label] of [
      ['11', 'Competitions'],
      ['5', 'Divisions'],
      ['6', 'Societies'],
    ]) {
      expect(stats).toHaveTextContent(`${label}${value}`);
    }
    expect(stats).not.toHaveTextContent(/open/i);
  });

  it('credits both official organizers in the hero and footer, with both logos', async () => {
    renderApp('/');
    const hero = (await screen.findByRole('heading', { level: 1 })).closest(
      'section',
    ) as HTMLElement;
    expect(hero).toHaveTextContent('GDGoC BULC & Debating Society present the first edition');
    const heroLogos = [...hero.querySelectorAll('img[src^="/assets/societies/"]')];
    expect(heroLogos.map((img) => img.getAttribute('src'))).toEqual([
      expect.stringContaining('gdg-on-campus-bulc'),
      expect.stringContaining('debating-society-bulc'),
    ]);

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(
      'BULCATHON 2026 is organized by Google Developer Groups on Campus BULC & Debating Society, Bahria University.',
    );
    const footerOrganizers = within(footer)
      .getByRole('heading', { level: 2, name: 'Organizers' })
      .closest('div') as HTMLElement;
    const entries = within(footerOrganizers)
      .getAllByRole('link')
      .map((link) => link.textContent);
    expect(entries.filter((text) => text?.includes('Debating Society'))).toHaveLength(1);
    expect(entries.filter((text) => text?.endsWith('Organizer'))).toEqual([
      'GDGoC BULCOrganizer',
      'Debating SocietyOrganizer',
    ]);
    expect(entries).toHaveLength(6);
  });

  it('shows the official about and invitation copy', async () => {
    renderApp('/');
    const about = (
      await screen.findByRole('heading', { level: 2, name: /About BULCATHON/ })
    ).closest('section') as HTMLElement;
    expect(about).toHaveTextContent(/first edition of a one-day inter-university festival/);
    expect(about).toHaveTextContent(/Pick your format, register, and come ready/);
    expect(about).not.toHaveTextContent(/register your seat|every other university are welcome/);
  });

  it('shows every division with its competitions linked and a Rs 8,000 pool (F05)', async () => {
    renderApp('/');
    const section = (
      await screen.findByRole('heading', { level: 2, name: '11 competitions in 5 divisions' })
    ).closest('section') as HTMLElement;
    for (const division of ['Tech', 'Creative', 'Gaming']) {
      expect(
        within(section).getByRole('heading', { level: 3, name: division }),
      ).toBeInTheDocument();
    }
    for (const slug of [
      'cloud-quest',
      'data-hackathon',
      'vibe-coding',
      'ctf',
      'graphic-design',
      'chess',
      'tekken',
      'fifa',
      'pubg-mobile',
    ]) {
      expect(
        within(section)
          .getAllByRole('link')
          .some((link) => link.getAttribute('href') === `/competitions/${slug}`),
      ).toBe(true);
    }
    expect(within(section).getAllByText('Rs 8,000')).toHaveLength(11);
    expect(within(section).queryByText(/seats?/i)).not.toBeInTheDocument();
  });

  it('features Launchpad Live and MUN in larger cards (F07, F08)', async () => {
    renderApp('/');
    const launchpad = (
      await screen.findByRole('heading', { level: 3, name: /^Launchpad Live/ })
    ).closest('article') as HTMLElement;
    expect(within(launchpad).getByText('Startup division')).toBeInTheDocument();
    expect(within(launchpad).getByText('Team of 1–4')).toBeInTheDocument();
    expect(
      within(launchpad).getByRole('heading', { level: 4, name: 'Winning team opportunity' }),
    ).toBeInTheDocument();
    expect(launchpad).toHaveTextContent(/Musa Aamir/);
    expect(launchpad).toHaveTextContent(/3 Zero Club/);
    expect(launchpad).toHaveTextContent(/subject to mentor availability and eligibility/);
    expect(
      within(launchpad).getByRole('link', { name: /Register for Launchpad Live/ }),
    ).toHaveAttribute('href', '/register?competition=launchpad-live');

    const mun = screen
      .getByRole('heading', { level: 3, name: 'One Day MUN Committee' })
      .closest('article') as HTMLElement;
    expect(mun).toHaveTextContent('Rs 1,000 BULC');
    expect(mun).toHaveTextContent('Rs 1,500 outsiders');
    expect(mun).toHaveTextContent('Rs 8,000');
    const awards = within(mun)
      .getByRole('heading', { level: 4, name: 'Awards' })
      .closest('section') as HTMLElement;
    expect(awards).toHaveTextContent(/Rs 5,000\s*Best Delegate/);
    expect(awards).toHaveTextContent(/Rs 3,000\s*Outstanding Delegate/);
    expect(awards).toHaveTextContent(/Certificates\s*Honourable Mentions/);
    expect(awards).toHaveTextContent(/Included\s*DJ Night ticket, both tiers/);
    expect(within(mun).getByRole('list', { name: 'Format' })).toHaveTextContent('Crisis Committee');
    expect(
      within(mun).getByRole('link', { name: 'Full details and rules for One Day MUN Committee' }),
    ).toHaveAttribute('href', '/competitions/mun');
  });

  it('features DJ Night with separate ticket actions (F04)', async () => {
    renderApp('/');
    const dj = (await screen.findByRole('heading', { level: 2, name: 'DJ Night' })).closest(
      'section',
    ) as HTMLElement;
    expect(dj).toHaveTextContent(/closes with a DJ Night/);
    expect(dj).toHaveTextContent('Rs 500');
    expect(dj).toHaveTextContent('Rs 1,000');
    expect(within(dj).getAllByText('Included')).toHaveLength(2);
    expect(within(dj).getByRole('link', { name: /Buy DJ Night Ticket/ })).toHaveAttribute(
      'href',
      '/register?mode=dj-night',
    );
    expect(within(dj).getByRole('link', { name: /Explore DJ Night/ })).toHaveAttribute(
      'href',
      '/dj-night',
    );
  });

  it('shows both organizers equally, four co-organizers and the host venue with logos (F01)', async () => {
    renderApp('/');
    const organizers = (
      await screen.findByRole('heading', { level: 2, name: 'Six societies, one festival' })
    ).closest('section') as HTMLElement;
    const leads = within(organizers).getByRole('list', { name: 'Organizers' });
    expect(within(leads).getAllByText('Organizer')).toHaveLength(2);
    expect(
      within(leads)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(['Google Developer Groups on Campus BULC', 'Debating Society, Bahria University']);
    // Equal prominence: both marks are drawn at the same size.
    const sizes = [...leads.querySelectorAll('img')].map((img) =>
      img.parentElement?.className.match(/(?:sm:)?size-\S+/g),
    );
    expect(sizes).toEqual([
      ['size-32', 'sm:size-36'],
      ['size-32', 'sm:size-36'],
    ]);
    for (const name of [
      'TEDx Bahria University',
      'OWASP BULC Chapter',
      'RIZQ BULC Chapter',
      'Canva Student Community BULC',
    ]) {
      expect(within(organizers).getByText(name)).toBeInTheDocument();
    }
    const logos = organizers.querySelectorAll('img');
    expect(logos).toHaveLength(7);
    for (const logo of logos) {
      expect(logo.getAttribute('src')).toMatch(/^\/assets\/societies\//);
      expect(logo).toHaveAttribute('width');
      expect(logo).toHaveAttribute('height');
    }
    expect(organizers).toHaveTextContent('Hosted at Bahria University Lahore Campus');
    expect(screen.getByRole('heading', { level: 2, name: '2 free sessions' })).toBeInTheDocument();
  });

  it('hides the countdown while the date is unconfirmed', async () => {
    const content = contentWith((c) => {
      c.event.date.confirmed = false;
    });
    renderApp('/', servicesWith(content));
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.getAllByText('Date to be announced').length).toBeGreaterThan(0);
  });

  it('counts down to the event day while no start time is announced', async () => {
    const content = contentWith((c) => {
      c.event.date.proposedDate = '2099-12-16';
    });
    renderApp('/', servicesWith(content));
    expect(
      await screen.findByRole('timer', {
        name: /Countdown to event day, Wednesday, 16 December 2099/,
      }),
    ).toBeInTheDocument();
  });

  it('counts down to an announced start time once one is confirmed', async () => {
    const content = contentWith((c) => {
      c.event.date.startsAt = '2099-12-17T09:00:00+05:00';
    });
    renderApp('/', servicesWith(content));
    expect(
      await screen.findByRole('timer', { name: /Countdown to BULCATHON 2026/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Date to be announced')).not.toBeInTheDocument();
  });
});

describe('DJ Night page', () => {
  it('shows the official copy, every ticket price and direct ticket links (F04)', async () => {
    renderApp('/dj-night');
    expect(await screen.findByRole('heading', { level: 1, name: 'DJ Night' })).toBeInTheDocument();
    expect(document.title).toBe('DJ Night · BULCATHON 2026');
    expect(screen.getByText(/closes with a DJ Night/)).toBeInTheDocument();

    const tickets = screen
      .getByRole('heading', { level: 2, name: 'Get your ticket' })
      .closest('section') as HTMLElement;
    const cards = within(tickets).getAllByRole('article');
    expect(cards.map((card) => card.textContent)).toEqual([
      expect.stringMatching(/DJ Night only.*BULC students.*Rs 500/),
      expect.stringMatching(/DJ Night only.*Outsiders.*Rs 1,000/),
      expect.stringMatching(/Add-on.*BULC students in competitions other than MUN.*Rs 500/),
    ]);
    expect(
      within(tickets).getByRole('link', { name: 'Buy DJ Night ticket, Outsiders, Rs 1,000' }),
    ).toHaveAttribute('href', '/register?mode=dj-night');
    const included = within(tickets)
      .getByRole('heading', { name: /Already included/ })
      .closest('section') as HTMLElement;
    expect(included).toHaveTextContent('Outsiders');
    expect(included).toHaveTextContent('MUN delegates');
    expect(
      screen.getAllByRole('link', { name: /Buy DJ Night ticket/i }).length,
    ).toBeGreaterThanOrEqual(4);
  });

  it('states no performer, time or room', async () => {
    renderApp('/dj-night');
    const main = await screen.findByRole('main');
    expect(main).not.toHaveTextContent(
      /\b\d{1,2}(:\d{2})?\s?(am|pm)\b|DJ [A-Z][a-z]+ (performs|live)|room|hall/i,
    );
  });

  it('redirects the old social URL to the DJ Night page', async () => {
    const { router } = renderApp('/social');
    expect(await screen.findByRole('heading', { level: 1, name: 'DJ Night' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/dj-night');
  });
});

describe('Organizers page', () => {
  it('shows GDGoC BULC and the Debating Society as organizers, four co-organizers, formats and socials (F01, F09)', async () => {
    renderApp('/organizers');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Organizers' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Organized by GDGoC BULC & Debating Society with 4 co-organizing societies at Bahria University Lahore Campus.',
      ),
    ).toBeInTheDocument();
    const organizer = screen
      .getByRole('heading', { level: 3, name: /Google Developer Groups on Campus BULC/ })
      .closest('article') as HTMLElement;
    expect(organizer).toHaveTextContent('Organizer');
    for (const name of ['Cloud Quest', 'Data Hackathon', 'Vibe Coding Web Dev Competition']) {
      expect(within(organizer).getByRole('link', { name: new RegExp(name) })).toBeInTheDocument();
    }
    const organizersSection = within(screen.getByRole('main'))
      .getByRole('heading', { level: 2, name: 'Organizers' })
      .closest('section') as HTMLElement;
    expect(within(organizersSection).getAllByRole('article')).toHaveLength(2);
    const coOrganizers = screen
      .getByRole('heading', { level: 2, name: 'Co-organizers' })
      .closest('section') as HTMLElement;
    expect(within(coOrganizers).getAllByRole('article')).toHaveLength(4);
    expect(within(coOrganizers).queryByText(/Debating Society/)).not.toBeInTheDocument();
    expect(within(coOrganizers).getByRole('link', { name: /TEDTalk Session/ })).toHaveAttribute(
      'href',
      '/sessions#tedtalk',
    );
    expect(screen.queryByText('Social links coming soon')).not.toBeInTheDocument();
    const debating = screen
      .getByRole('heading', { level: 3, name: 'Debating Society, Bahria University' })
      .closest('article') as HTMLElement;
    expect(debating).toHaveTextContent('Organizer');
    expect(debating).not.toHaveTextContent('Co-organizer');
    expect(
      within(debating).getByRole('link', { name: /One Day MUN Committee/ }),
    ).toBeInTheDocument();
    // Equal prominence: both organizer cards use the same featured layout.
    expect(debating.className).toBe(organizer.className);
    const instagram = within(debating).getByRole('link', {
      name: 'Debating Society on Instagram (opens in a new tab)',
    });
    expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/bulc.debatingsociety');
    expect(instagram).toHaveAttribute('target', '_blank');
    expect(instagram).toHaveAttribute('rel', 'noreferrer noopener');
    expect(screen.getAllByRole('link', { name: /on Instagram/ })).toHaveLength(6);
    expect(screen.getByText('Bahria University Lahore Campus, Lahore')).toBeInTheDocument();
  });

  it('keeps old /societies links working', async () => {
    const { router } = renderApp('/societies');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Organizers' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/organizers');
  });
});

describe('Fees & Prizes page', () => {
  it('lists every competition with both fees, basis and prizes, plus totals', async () => {
    renderApp('/fees-prizes');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fees & Prizes' }),
    ).toBeInTheDocument();
    const totals = screen.getByRole('region', { name: 'Prize pool' });
    expect(totals).toHaveTextContent('Rs 88,000');
    expect(totals).toHaveTextContent('Rs 55,000');
    expect(totals).toHaveTextContent('Rs 33,000');

    const table = screen.getByRole('table');
    const row = (name: RegExp) =>
      within(table).getByRole('rowheader', { name }).closest('tr') as HTMLElement;
    expect(row(/^Launchpad Live/)).toHaveTextContent(
      /Per team of 1–4.*Rs 1,000.*Rs 2,500.*Rs 5,000.*RIZQ mentorship.*Rs 3,000/,
    );
    expect(row(/^One Day MUN/)).toHaveTextContent(
      /Rs 1,000DJ Night included.*Rs 1,500DJ Night included.*Best Delegate/,
    );
    expect(row(/^PUBG Mobile/)).toHaveTextContent(/Per squad of 4.*per squad/);
    expect(within(table).getAllByRole('rowheader')).toHaveLength(11);
    expect(
      screen.getByText(/Chess, Tekken and FIFA \/ EA FC fees are per game entered/),
    ).toBeInTheDocument();
    expect(screen.getByText(/MUN Honourable Mentions receive certificates/)).toBeInTheDocument();

    const dj = screen
      .getByRole('heading', { level: 2, name: /DJ Night ticket only/ })
      .closest('section') as HTMLElement;
    expect(dj).toHaveTextContent(/BULC studentsRs 500/);
    expect(dj).toHaveTextContent(/OutsidersRs 1,000/);
    const free = screen
      .getByRole('heading', { level: 2, name: 'Free sessions' })
      .closest('section') as HTMLElement;
    expect(within(free).getAllByText('Free')).toHaveLength(2);
  });
});

describe('Rules page', () => {
  it('lists the ten general rules with anchors and resolved prices', async () => {
    renderApp('/rules');
    expect(await screen.findByRole('heading', { level: 1, name: 'Rules' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Rules contents' });
    expect(within(nav).getAllByRole('link')).toHaveLength(10);
    expect(within(nav).getByRole('link', { name: /Integrity/ })).toHaveAttribute(
      'href',
      '#integrity',
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Fees' }).id).toBe('fees');
    expect(screen.getByText(/DJ Night ticket for Rs 500/)).toBeInTheDocument();
    expect(screen.queryByText(/\{\{/)).not.toBeInTheDocument();
  });

  it('is linked from every competition page', async () => {
    renderApp('/competitions/chess');
    const section = (
      await screen.findByRole('heading', { level: 2, name: 'General rules also apply' })
    ).closest('section') as HTMLElement;
    expect(within(section).getByRole('link', { name: 'Read all general rules' })).toHaveAttribute(
      'href',
      '/rules',
    );
  });
});

describe('Navigation', () => {
  it('links every public page from the header and footer', async () => {
    renderApp('/');
    const primary = await screen.findByRole('navigation', { name: 'Primary' });
    expect(
      within(primary)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/competitions',
      '/dj-night',
      '/sessions',
      '/organizers',
      '/fees-prizes',
      '/rules',
      '/faq',
    ]);
    const footer = screen.getByRole('navigation', { name: 'Footer' });
    expect(within(footer).getByRole('link', { name: 'Rules' })).toHaveAttribute('href', '/rules');
  });
});

describe('Sessions page', () => {
  it('lists both free sessions and hides empty speaker cards', async () => {
    renderApp('/sessions');
    expect(
      await screen.findByRole('heading', { level: 2, name: "The Professors' Panel" }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'TEDTalk Session' })).toBeInTheDocument();
    expect(screen.queryByText(/to be announced/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Speakers' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Free Entry')).toHaveLength(2);
  });

  it('renders confirmed speakers with the reusable speaker card', async () => {
    const content = contentWith((c) => {
      const panel = c.sessions[0];
      if (panel) {
        panel.speakersConfirmed = true;
        panel.speakers = [
          {
            id: 's1',
            name: 'Test Speaker',
            title: 'Professor',
            organization: 'Example University',
            photo: null,
          },
        ];
      }
    });
    renderApp('/sessions', servicesWith(content));
    expect(await screen.findByText('Test Speaker')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3, name: 'Speakers' })).toHaveLength(1);
  });
});

describe('SpeakerCard', () => {
  it('uses the approved photo with alt text, or initials without one', () => {
    const { rerender } = render(
      <SpeakerCard
        speaker={{
          id: 'a',
          name: 'Ayesha Khan',
          title: 'Dean',
          organization: 'Uni',
          photo: '/p.jpg',
        }}
      />,
    );
    expect(screen.getByRole('img', { name: 'Ayesha Khan' })).toHaveAttribute('src', '/p.jpg');
    rerender(
      <SpeakerCard
        speaker={{ id: 'a', name: 'Ayesha Khan', title: 'Dean', organization: 'Uni', photo: null }}
      />,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('AK')).toBeInTheDocument();
  });
});

describe('FAQ & Contact page', () => {
  it('uses an accessible accordion with config-derived prices', async () => {
    const user = userEvent.setup();
    renderApp('/faq');
    const question = await screen.findByRole('button', {
      name: 'Is the DJ Night included?',
    });
    expect(question).toHaveAttribute('aria-expanded', 'false');
    await user.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('region', { name: 'Is the DJ Night included?' });
    expect(panel).toHaveTextContent('Rs 500');
    expect(panel).toHaveTextContent('Rs 1,000');
    expect(panel).not.toHaveTextContent('{{');
    await user.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows the official event email under #contact and marks the rest as coming soon', async () => {
    const { container } = renderApp('/faq');
    await screen.findByRole('heading', { level: 1 });
    const contact = container.querySelector('#contact') as HTMLElement;
    expect(within(contact).getByRole('link', { name: 'gdgoc.bulc@bahria.edu.pk' })).toHaveAttribute(
      'href',
      'mailto:gdgoc.bulc@bahria.edu.pk',
    );
    expect(within(contact).getAllByText('Coming soon')).toHaveLength(2);
    expect(within(contact).getAllByRole('link', { name: /on Instagram/ })).toHaveLength(6);
  });
});

describe('public link hygiene', () => {
  it.each(PUBLIC_ROUTES)('%s has no dead, empty or "#" links', async (path) => {
    const { container } = renderApp(path);
    await screen.findByRole('heading', { level: 1 });
    for (const anchor of container.querySelectorAll('a')) {
      const href = anchor.getAttribute('href');
      expect(href, anchor.outerHTML).toBeTruthy();
      expect(href).not.toBe('#');
      expect(href?.startsWith('javascript:')).toBe(false);
      expect(anchor).toHaveAccessibleName();
    }
  });
});

describe('preview banner', () => {
  it('warns testers while live registration is disabled', async () => {
    renderApp('/');
    expect(await screen.findByRole('note', { name: 'Preview build' })).toHaveTextContent(
      'please don’t enter real personal or payment details',
    );
  });

  it('disappears once live registration is enabled with approved payment details', async () => {
    const content = contentWith((c) => {
      c.registration.liveRegistrationEnabled = true;
      c.payment.methods = [
        {
          kind: 'bank',
          label: 'Bank transfer',
          accountTitle: 'Test Account',
          accountNumber: '0000-TEST',
          bankName: null,
          instructions: null,
        },
      ];
    });
    renderApp('/', servicesWith(content));
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('note', { name: 'Preview build' })).not.toBeInTheDocument();
  });
});
