/* Limits shared by the contact form and the route behind it, so the browser stops a
   message at the same length the server would refuse it. */
export const LIMITS = { name: 100, email: 254, message: 5000 };

/* A field people never see. Anything typed into it came from a script. */
export const TRAP_FIELD = 'referral_code';
