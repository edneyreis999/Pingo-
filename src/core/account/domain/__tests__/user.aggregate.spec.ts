import { HashedPassword } from '../../../shared/domain/value-objects/hashed-password.vo';
import { UserEmail } from '../../../shared/domain/value-objects/user-email.vo';
import { UserName } from '../../../shared/domain/value-objects/user-name.vo';
import {
  User,
  UserId,
  UserRegisteredEvent,
  UserEmailVerifiedEvent,
  UserLoggedInEvent,
  UserPasswordResetRequestedEvent,
} from '../user.aggregate';

const bcryptHash =
  '$2b$12$9uDm1i4wzPZX31lrT7xZGe7QC.rV2uaSg/GtLzAIXazhbugzuDUe6';

describe('User Aggregate', () => {
  const makeProps = () => ({
    name: new UserName('Maria da Silva'),
    email: new UserEmail('maria@example.com'),
    password: new HashedPassword(bcryptHash),
  });

  it('should register a new user with defaults and emit event', () => {
    const now = new Date('2024-01-01T10:00:00Z');
    const user = User.register({ ...makeProps(), now });

    expect(user.user_id).toBeInstanceOf(UserId);
    expect(user.name.value).toBe('Maria da Silva');
    expect(user.email.value).toBe('maria@example.com');
    expect(user.password.value).toBe(bcryptHash);
    expect(user.is_email_verified).toBe(false);
    expect(user.email_verified_at).toBeNull();
    expect(user.is_active).toBe(true);
    expect(user.created_at).toEqual(now);
    expect(user.updated_at).toEqual(now);
    expect(user.last_login_at).toBeNull();

    const [event] = user.getUncommittedEvents();
    expect(event).toBeInstanceOf(UserRegisteredEvent);
    const registered = event as UserRegisteredEvent;
    expect(registered.aggregate_id.equals(user.user_id)).toBe(true);
    expect(registered.email.value).toBe('maria@example.com');
    expect(registered.name.value).toBe('Maria da Silva');
  });

  it('should mark email as verified and emit event', () => {
    const user = User.register(makeProps());
    const verifiedAt = new Date('2024-01-02T12:00:00Z');

    user.markEmailAsVerified(verifiedAt);

    expect(user.is_email_verified).toBe(true);
    expect(user.email_verified_at).toEqual(verifiedAt);
    expect(user.updated_at).toEqual(verifiedAt);

    const events = user.getUncommittedEvents();
    expect(events.at(-1)).toBeInstanceOf(UserEmailVerifiedEvent);
    const event = events.at(-1) as UserEmailVerifiedEvent;
    expect(event.verified_at).toEqual(verifiedAt);
  });

  it('should record login and emit event', () => {
    const user = User.register(makeProps());
    const loginAt = new Date('2024-01-03T09:30:00Z');

    user.markLoggedIn(loginAt);

    expect(user.last_login_at).toEqual(loginAt);
    expect(user.updated_at).toEqual(loginAt);

    const events = user.getUncommittedEvents();
    expect(events.at(-1)).toBeInstanceOf(UserLoggedInEvent);
    const event = events.at(-1) as UserLoggedInEvent;
    expect(event.logged_in_at).toEqual(loginAt);
  });

  it('should record password reset request and emit event', () => {
    const user = User.register(makeProps());
    const requestedAt = new Date('2024-01-04T18:45:00Z');
    const token = 'plain-reset-token';
    const expiresAt = new Date(requestedAt.getTime() + 30 * 60 * 1000);

    user.recordPasswordResetRequest({
      reset_token: token,
      requested_at: requestedAt,
      expires_at: expiresAt,
    });

    const events = user.getUncommittedEvents();
    expect(events.at(-1)).toBeInstanceOf(UserPasswordResetRequestedEvent);
    const event = events.at(-1) as UserPasswordResetRequestedEvent;
    expect(event.reset_token).toBe(token);
    expect(event.expires_at).toEqual(expiresAt);
  });
});
