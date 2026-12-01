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
  '/societies',
  '/register',
  '/faq',
  '/missing-page',
];

describe('Home page', () => {
  it('renders all sections from canonical data', async () => {
    renderApp('/');
    const competitions = await screen.findByRole('list', { name: 'All competitions' });
    expect(within(competitions).getAllByRole('listitem')).toHaveLength(11);

    expect(screen.getByRole('heading', { level: 2, name: '2 free sessions' })).toBeInTheDocument();
    expect(screen.getAllByText('Free Entry')).toHaveLength(2);

    const societies = screen
      .getByRole('heading', { level: 2, name: /Organized by students/ })
      .closest('section') as HTMLElement;
    expect(within(societies).getByText('Organizer')).toBeInTheDocument();
    expect(within(societies).getAllByText('Collaborator')).toHaveLength(4);

    const social = screen
      .getByRole('heading', { level: 2, name: 'The BULCATHON Social' })
      .closest('section') as HTMLElement;
    expect(social).toHaveTextContent('Rs 500');
    expect(social).toHaveTextContent('Rs 1,000');
    expect(within(social).getByRole('link', { name: /Get a social ticket/ })).toHaveAttribute(
      'href',
      '/register?mode=social',
    );
  });

  it('links category chips to filtered listings', async () => {
    renderApp('/');
    const nav = await screen.findByRole('navigation', { name: 'Competition categories' });
    expect(within(nav).getByRole('link', { name: /Tech\s*4/ })).toHaveAttribute(
      'href',
      '/competitions?category=tech',
    );
    expect(within(nav).getByRole('link', { name: /Gaming\s*4/ })).toHaveAttribute(
      'href',
      '/competitions?category=gaming',
    );
  });

  it('hides the countdown and RIZQ Little Stars while unconfirmed', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.queryByText('RIZQ Little Stars')).not.toBeInTheDocument();
  });

  it('shows a countdown once the date and start time are confirmed', async () => {
    const content = contentWith((c) => {
      c.event.date.confirmed = true;
      c.event.date.startsAt = '2099-12-17T09:00:00+05:00';
    });
    renderApp('/', servicesWith(content));
    expect(
      await screen.findByRole('timer', { name: /Countdown to BULCATHON 2026/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Date to be announced')).not.toBeInTheDocument();
  });

  it('shows RIZQ Little Stars without a registration action once confirmed', async () => {
    const content = contentWith((c) => {
      const program = c.community[0];
      if (program) {
        program.confirmed = true;
        program.visible = true;
      }
    });
    renderApp('/', servicesWith(content));
    const heading = await screen.findByRole('heading', { name: 'RIZQ Little Stars' });
    const card = heading.closest('section') as HTMLElement;
    expect(within(card).getByText('Informational only')).toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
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
    expect(screen.queryByText('RIZQ Little Stars')).not.toBeInTheDocument();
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
  it('shows the organizer and four collaborators with placeholders and activity links', async () => {
    renderApp('/societies');
    const organizerSection = (
      await screen.findByRole('heading', { level: 2, name: 'Organizing society' })
    ).closest('section') as HTMLElement;
    expect(
      within(organizerSection).getByRole('heading', {
        name: 'Google Developer Group on Campus BULC',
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
      .getByRole('heading', { level: 2, name: 'Collaborating societies' })
      .closest('section') as HTMLElement;
    expect(
      within(collaborators)
        .getAllByRole('listitem')
        .filter((li) => li.parentElement?.closest('li') === null),
    ).toHaveLength(4);
    expect(screen.getAllByText('Description coming soon.')).toHaveLength(5);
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
      name: "What's included in the social ticket?",
    });
    expect(question).toHaveAttribute('aria-expanded', 'false');
    await user.click(question);
    expect(question).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('region', { name: "What's included in the social ticket?" });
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
