import { ApiError } from '@/api/errors';

import { fieldError, formErrors } from '../formErrors';

const err = (details: Record<string, unknown>, message = 'Please fix the highlighted text') =>
  new ApiError(400, { code: 'VALIDATION_ERROR', message, details });

describe('formErrors', () => {
  it('puts content problems next to their fields', () => {
    const e = formErrors(
      err({ problems: ['bio: remove contact or payment details (phone)', 'title: not allowed'] }),
    );
    expect(e.message).toBe('Please fix the highlighted text');
    expect(fieldError(e, 'bio')).toBe('Remove contact or payment details (phone)');
    expect(fieldError(e, 'title')).toBe('Not allowed');
    expect(fieldError(e, 'city')).toBeUndefined();
  });

  it('reads request validation errors (loc lists)', () => {
    const e = formErrors(
      err(
        {
          fields: [
            { loc: ['body', 'display_name'], msg: 'String should have at most 40 characters' },
          ],
        },
        'Invalid request',
      ),
    );
    expect(fieldError(e, 'display_name')).toBe('String should have at most 40 characters');
  });

  it('reads service field errors (objects)', () => {
    expect(fieldError(formErrors(err({ fields: { cursor: 'invalid' } })), 'cursor')).toBe(
      'invalid',
    );
  });

  it('keeps errors without fields as a message only', () => {
    const e = formErrors(
      new ApiError(409, { code: 'CONFLICT', message: 'Overlaps another window', details: {} }),
    );
    expect(e).toEqual({ message: 'Overlaps another window', fields: {} });
    expect(formErrors(new Error('boom')).message).toBe('boom');
  });
});
