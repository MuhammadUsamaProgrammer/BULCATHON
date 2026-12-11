import { describe, expect, it } from 'vitest';
import { eventContent } from '@/data/eventContent';
import { getDjTicketRules } from './djNight';

describe('getDjTicketRules', () => {
  it('derives the official inclusions and prices', () => {
    const rules = getDjTicketRules(eventContent);
    expect(rules.included.map((rule) => rule.label)).toEqual(['Outsiders', 'MUN delegates']);
    expect(rules.options.map((option) => [option.id, option.amount])).toEqual([
      ['dj-only-bulc', 500],
      ['dj-only-outsider', 1000],
      ['bulc-add-on', 500],
    ]);
  });

  it('drops the outsider inclusion if any paid format stops including the ticket', () => {
    const content = structuredClone(eventContent);
    const chess = content.competitions.find((competition) => competition.id === 'chess');
    if (!chess) throw new Error('expected chess');
    chess.fee.outsider.social = 'optional_addon';
    expect(getDjTicketRules(content).included.map((rule) => rule.id)).toEqual([
      'included-competitions',
    ]);
  });
});
