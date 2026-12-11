import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PRIVACY_POLICY, TERMS_AND_CONDITIONS } from '@/data/legalContent';
import { contentWith, servicesWith } from '@/tests/contentFixtures';
import { renderApp } from '@/tests/renderApp';

/** The page section with this heading (the footer has headings of its own). */
async function sectionTitled(name: string): Promise<HTMLElement> {
  await screen.findByRole('heading', { level: 1 });
  return within(screen.getByRole('main'))
    .getByRole('heading', { level: 2, name })
    .closest('section') as HTMLElement;
}

describe('legal pages', () => {
  it.each([
    ['/privacy', PRIVACY_POLICY],
    ['/terms', TERMS_AND_CONDITIONS],
  ] as const)('%s renders every section with a contents link', async (path, document) => {
    renderApp(path);
    expect(
      await screen.findByRole('heading', { level: 1, name: document.title }),
    ).toBeInTheDocument();
    expect(screen.getByText('Draft for organizer approval')).toBeInTheDocument();
    expect(screen.getByText('Prepared 12 December 2026')).toBeInTheDocument();
    expect(screen.getByText('Draft, not yet approved by the organizers')).toBeInTheDocument();

    const main = within(screen.getByRole('main'));
    const contents = screen.getByRole('navigation', { name: 'On this page' });
    for (const section of document.sections) {
      expect(main.getByRole('heading', { level: 2, name: section.title })).toHaveAttribute(
        'id',
        section.id,
      );
      expect(
        within(contents).getByRole('link', { name: new RegExp(section.title) }),
      ).toHaveAttribute('href', `#${section.id}`);
    }
    expect(screen.getAllByText('Applies now').length).toBeGreaterThan(0);
    expect(screen.getAllByText('When registration opens').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/To be confirmed by the organizers:/).length).toBeGreaterThan(0);
  });

  it('privacy policy explains the Google Drive scope and links the Limited Use policy', async () => {
    renderApp('/privacy');
    const section = await sectionTitled('Google user data');
    expect(
      within(section).getByText('https://www.googleapis.com/auth/drive.file'),
    ).toBeInTheDocument();
    expect(
      within(section).getByRole('link', { name: 'Google API Services User Data Policy' }),
    ).toHaveAttribute('href', 'https://developers.google.com/terms/api-services-user-data-policy');
    expect(section).toHaveTextContent(/including the Limited Use requirements/);
    // Tokens are resolved, never shown raw.
    expect(document.body).toHaveTextContent('organized by Google Developer Groups on Campus BULC');
    expect(document.body).not.toHaveTextContent('{{');
  });

  it('terms read DJ Night prices from the fee configuration', async () => {
    renderApp('/terms');
    const section = await sectionTitled('DJ Night tickets');
    expect(section).toHaveTextContent('add a DJ Night ticket for Rs 500');
    expect(section).toHaveTextContent('Rs 500 for BULC students and Rs 1,000 for participants');
    expect(screen.getByText(/refund policy is being finalized/)).toBeInTheDocument();
  });

  it('shows the contact as pending until an event email is published', async () => {
    const view = renderApp('/privacy');
    const contact = await sectionTitled('Contact');
    expect(contact).toHaveTextContent(/To be confirmed by the organizers: A contact email/);
    view.unmount();

    const content = contentWith((draft) => {
      draft.event.contact.email = 'privacy@example.com';
    });
    renderApp('/privacy', servicesWith(content));
    const published = await sectionTitled('Contact');
    expect(within(published).getByRole('link', { name: 'privacy@example.com' })).toHaveAttribute(
      'href',
      'mailto:privacy@example.com',
    );
    expect(published).not.toHaveTextContent('To be confirmed');
  });

  it('links each document to the other', async () => {
    const user = userEvent.setup();
    renderApp('/privacy');
    await user.click(await screen.findByRole('link', { name: /Read the Terms & Conditions/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Terms & Conditions' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Read the Privacy Policy/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy Policy' }),
    ).toBeInTheDocument();
  });
});

describe('footer legal links', () => {
  it('appear on the home page and open both documents', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const legal = screen.getByRole('navigation', { name: 'Legal' });
    expect(within(legal).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy',
    );
    expect(within(legal).getByRole('link', { name: 'Terms & Conditions' })).toHaveAttribute(
      'href',
      '/terms',
    );

    await user.click(within(legal).getByRole('link', { name: 'Privacy Policy' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy Policy' }),
    ).toBeInTheDocument();
    await user.click(
      within(screen.getByRole('navigation', { name: 'Legal' })).getByRole('link', {
        name: 'Terms & Conditions',
      }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Terms & Conditions' }),
    ).toBeInTheDocument();
  });

  it('keep the preview banner on the legal pages', async () => {
    renderApp('/privacy');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getByRole('note', { name: 'Preview build' })).toBeInTheDocument();
  });
});
