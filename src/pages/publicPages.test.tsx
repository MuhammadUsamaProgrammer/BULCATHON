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
  '/societies',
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
    expect(within(mun).getByText('DJ Night included')).toBeInTheDocument();
    expect(within(mun).getByText('Honourable Mentions')).toBeInTheDocument();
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
      '/register?mode=social',
    );
    expect(within(dj).getByRole('link', { name: /Explore DJ Night/ })).toHaveAttribute(
      'href',
      '/dj-night',
    );
  });

  it('shows the organizer, five co-organizers and the host venue with logos (F01)', async () => {
    renderApp('/');
    const organizers = (
      await screen.findByRole('heading', { level: 2, name: 'Six societies, one festival' })
    ).closest('section') as HTMLElement;
    expect(within(organizers).getByText('Organizer')).toBeInTheDocument();
    expect(
      within(organizers).getByRole('heading', { level: 3, name: /Google Developer Groups/ }),
    ).toBeInTheDocument();
    for (const name of [
      'TEDx Bahria University',
      'OWASP BULC Chapter',
      'RIZQ BULC Chapter',
      'Debating Society, Bahria University',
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
  it('shows the official copy, prices and a direct ticket link', async () => {
    renderApp('/dj-night');
    expect(await screen.findByRole('heading', { level: 1, name: 'DJ Night' })).toBeInTheDocument();
    expect(document.title).toBe('DJ Night · BULCATHON 2026');
    expect(screen.getByText(/every participant and ticket holder/i)).toBeInTheDocument();
    expect(screen.getByText('DJ Night only, outsiders').closest('li')).toHaveTextContent(
      'Rs 1,000',
    );
    expect(screen.getByRole('link', { name: /Buy DJ Night Ticket/ })).toHaveAttribute(
      'href',
      '/register?mode=social',
    );
  });
});

describe('Sessions page', () => {
  it('lists both free sessions with speakers to be announced', async () => {
    renderApp('/sessions');
    expect(
      await screen.findByRole('heading', { level: 2, name: "The Professors' Panel" }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'TEDTalk Session' })).toBeInTheDocument();
    expect(screen.getAllByText('Speakers to be announced')).toHaveLength(2);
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
    expect(screen.getAllByText('Speakers to be announced')).toHaveLength(1);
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

describe('Societies page', () => {
  it('shows the organizer and five co-organizers with placeholders and activity links', async () => {
    renderApp('/societies');
    const organizerSection = (
      await screen.findByRole('heading', { level: 2, name: 'Organizer' })
    ).closest('section') as HTMLElement;
    expect(
      within(organizerSection).getByRole('heading', {
        name: 'Google Developer Groups on Campus BULC',
      }),
    ).toBeInTheDocument();
    expect(within(organizerSection).getByRole('link', { name: 'Cloud Quest' })).toHaveAttribute(
      'href',
      '/competitions/cloud-quest',
    );
    expect(
      within(organizerSection).getByRole('link', { name: "The Professors' Panel" }),
    ).toHaveAttribute('href', '/sessions#professors-panel');

    const collaborators = screen
      .getByRole('heading', { level: 2, name: 'Co-organizers' })
      .closest('section') as HTMLElement;
    expect(
      within(collaborators)
        .getAllByRole('listitem')
        .filter((li) => li.parentElement?.closest('li') === null),
    ).toHaveLength(5);
    expect(screen.getAllByText('Description coming soon.')).toHaveLength(6);
    expect(within(collaborators).getByRole('link', { name: 'TEDTalk Session' })).toHaveAttribute(
      'href',
      '/sessions#tedtalk',
    );
    expect(within(collaborators).getByRole('link', { name: 'CTF' })).toHaveAttribute(
      'href',
      '/competitions/ctf',
    );
    expect(within(collaborators).getByRole('link', { name: 'PUBG Mobile' })).toBeInTheDocument();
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

  it('marks unconfirmed contact details as coming soon under #contact', async () => {
    const { container } = renderApp('/faq');
    await screen.findByRole('heading', { level: 1 });
    const contact = container.querySelector('#contact') as HTMLElement;
    expect(within(contact).getAllByText('Coming soon')).toHaveLength(3);
    expect(
      within(contact).queryByRole('link', { name: /mailto|instagram/i }),
    ).not.toBeInTheDocument();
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
