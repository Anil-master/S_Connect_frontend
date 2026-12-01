import {
  firstIncompleteStep,
  incompleteSteps,
  isStepComplete,
  LIVE_EDIT_STEPS,
  missingConsents,
  missingField,
  missingLabel,
  nextStep,
  previousStep,
  problemsByField,
  progress,
  stepForMissing,
} from '../applicationWizard';

/** What GET /companion-applications/me returns for a brand-new DRAFT. */
const FRESH = [
  'display_name',
  'bio (at least 50 characters)',
  'city',
  'activities',
  'photos',
  'approximate_location',
  'consent:code_of_conduct',
  'consent:platonic_services_policy',
  'consent:privacy_notice',
  'consent:location_policy',
  'consent:payout_terms',
  'identity_verification',
];

describe('stepForMissing', () => {
  it.each([
    ['display_name', 'about'],
    ['bio (at least 50 characters)', 'about'],
    ['city', 'about'],
    ['activities', 'activities'],
    ['photos', 'photos'],
    ['approximate_location', 'area'],
    ['consent:payout_terms', 'policies'],
    ['identity_verification', 'identity'],
    ['something_new_on_the_server', 'review'],
  ])('%s -> %s', (item, step) => {
    expect(stepForMissing(item)).toBe(step);
  });

  it('extracts the field name for messages', () => {
    expect(missingField('bio (at least 50 characters)')).toBe('bio');
    expect(missingField('consent:privacy_notice')).toBe('consent');
  });
});

describe('wizard position from the backend missing list', () => {
  it('starts a fresh application at About you with no progress', () => {
    expect(firstIncompleteStep(FRESH)).toBe('about');
    expect(progress(FRESH)).toBe(0);
    expect(incompleteSteps(FRESH)).toEqual(
      new Set(['about', 'activities', 'photos', 'area', 'policies', 'identity']),
    );
  });

  it('a step is complete only when the backend reports nothing missing for it', () => {
    const missing = ['bio (at least 50 characters)', 'photos', 'consent:payout_terms'];
    expect(isStepComplete('about', missing)).toBe(false); // bio still short
    expect(isStepComplete('activities', missing)).toBe(true);
    expect(isStepComplete('policies', missing)).toBe(false); // one consent left
    expect(isStepComplete('identity', missing)).toBe(true);
    expect(firstIncompleteStep(missing)).toBe('about');
    expect(progress(missing)).toBeCloseTo(3 / 6);
  });

  it('skips completed steps and goes to the first one still missing', () => {
    expect(firstIncompleteStep(['photos', 'identity_verification'])).toBe('photos');
    expect(firstIncompleteStep(['identity_verification'])).toBe('identity');
  });

  it('goes to review when nothing is missing (e.g. after MORE_INFO_REQUIRED)', () => {
    expect(firstIncompleteStep([])).toBe('review');
    expect(progress([])).toBe(1);
    expect(isStepComplete('review', [])).toBe(true);
  });

  it('sends unknown backend items to review instead of hiding them', () => {
    expect(firstIncompleteStep(['brand_new_requirement'])).toBe('review');
    expect(isStepComplete('review', ['brand_new_requirement'])).toBe(false);
  });

  it('lists the consents the backend still needs', () => {
    expect(missingConsents(FRESH)).toEqual([
      'code_of_conduct',
      'platonic_services_policy',
      'privacy_notice',
      'location_policy',
      'payout_terms',
    ]);
    expect(missingConsents(['photos'])).toEqual([]);
  });

  it('moves between steps, also within the live-profile edit steps', () => {
    expect(nextStep('about')).toBe('activities');
    expect(nextStep('identity')).toBe('review');
    expect(nextStep('review')).toBeNull();
    expect(previousStep('about')).toBeNull();
    expect(previousStep('review')).toBe('identity');
    expect(nextStep('area', LIVE_EDIT_STEPS)).toBeNull();
    expect(nextStep('photos', LIVE_EDIT_STEPS)).toBe('area');
  });
});

describe('problemsByField', () => {
  it('groups backend content problems next to their fields', () => {
    expect(
      problemsByField([
        'bio: remove contact or payment details (phone)',
        'bio: describes a service that is not allowed on the platform',
        'interests[2]: remove contact or payment details (social)',
        'display_name: remove contact or payment details (email)',
        'inclusions/exclusions[1]: remove contact or payment details (upi)',
        'Something without a field',
      ]),
    ).toEqual({
      bio: [
        'Remove contact or payment details (phone)',
        'Describes a service that is not allowed on the platform',
      ],
      interests: ['Remove contact or payment details (social)'],
      display_name: ['Remove contact or payment details (email)'],
      inclusions: ['Remove contact or payment details (upi)'],
      _: ['Something without a field'],
    });
  });
});

describe('missingLabel', () => {
  it('words backend items for the review list', () => {
    const titles = { payout_terms: 'Payout terms' };
    expect(missingLabel('consent:payout_terms', titles)).toBe('Accept: Payout terms');
    expect(missingLabel('consent:new_policy', titles)).toBe('Accept: new policy');
    expect(missingLabel('bio (at least 50 characters)')).toBe('Bio (at least 50 characters)');
    expect(missingLabel('identity_verification')).toBe('Identity check');
    expect(missingLabel('brand_new_requirement')).toBe('Brand new requirement');
  });
});
