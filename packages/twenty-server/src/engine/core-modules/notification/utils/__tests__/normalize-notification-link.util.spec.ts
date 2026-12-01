import { NotificationException } from 'src/engine/core-modules/notification/notification.exception';
import { normalizeNotificationLink } from 'src/engine/core-modules/notification/utils/normalize-notification-link.util';

describe('normalizeNotificationLink', () => {
  it.each([undefined, null, '', '   '])('returns null for %p', (link) => {
    expect(normalizeNotificationLink(link)).toBeNull();
  });

  it('keeps an in-app path', () => {
    expect(normalizeNotificationLink(' /object/person/123 ')).toBe(
      '/object/person/123',
    );
  });

  it('keeps an https URL', () => {
    expect(normalizeNotificationLink('https://example.com/a')).toBe(
      'https://example.com/a',
    );
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '//evil.example.com',
  ])('rejects %p', (link) => {
    expect(() => normalizeNotificationLink(link)).toThrow(
      NotificationException,
    );
  });
});
