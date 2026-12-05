import { describe, expect, it } from 'vitest';

import { wouldCreateReportingCycle } from 'src/utils/reporting-lines';

const node = (id: string, reportsToId: string | null) => ({ id, reportsToId });

// ceo <- vp <- manager <- rep
const MEMBERS = [
  node('ceo', null),
  node('vp', 'ceo'),
  node('manager', 'vp'),
  node('rep', 'manager'),
  node('other', null),
];

describe('wouldCreateReportingCycle', () => {
  it('blocks a member reporting to themselves', () => {
    expect(wouldCreateReportingCycle('rep', 'rep', MEMBERS)).toBe(true);
  });

  it('blocks a manager choosing a direct report', () => {
    expect(wouldCreateReportingCycle('manager', 'rep', MEMBERS)).toBe(true);
  });

  it('blocks a manager choosing an indirect report', () => {
    expect(wouldCreateReportingCycle('ceo', 'rep', MEMBERS)).toBe(true);
  });

  it('allows a manager further up the chain', () => {
    expect(wouldCreateReportingCycle('rep', 'ceo', MEMBERS)).toBe(false);
  });

  it('allows someone outside the chain', () => {
    expect(wouldCreateReportingCycle('ceo', 'other', MEMBERS)).toBe(false);
  });

  it('stops at an existing loop that does not involve the member', () => {
    const looping = [node('a', 'b'), node('b', 'a'), node('c', null)];

    expect(wouldCreateReportingCycle('c', 'a', looping)).toBe(false);
  });

  it('treats an unknown manager as having no reporting line', () => {
    expect(wouldCreateReportingCycle('rep', 'stranger', MEMBERS)).toBe(false);
  });
});
