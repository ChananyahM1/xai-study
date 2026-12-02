// ============================================================================
//  Study settings: the only file you normally need to edit.
// ============================================================================
window.STUDY_CONFIG = {
  // ---- What participants see -------------------------------------------------
  STUDY_TITLE: 'Visual Recognition Study',
  STUDY_CODE: 'XAI-HUM-01',           // printed on every screen and in the data
  VERSION: '1.0',
  INSTITUTION: '',                    // e.g. 'Your University, Department of Computer Science'
  RESEARCHERS: '',                    // e.g. 'Prof. Name Surname (PI), Your Name'
  CONTACT_EMAIL: '',                  // shown in the consent form and footer
  ETHICS_REF: '',                     // approval number; shown as "pending" while empty
  ESTIMATED_MINUTES: 4,

  // ---- Where the data goes ---------------------------------------------------
  // 'supabase'  -> a Supabase table (current choice). Run supabase.sql once, then fill in the two values below.
  // 'datapipe'  -> OSF via DataPipe. Needs DATAPIPE_ID.
  // 'sheets'    -> a Google Sheet via Apps Script. Needs SHEETS_URL (see apps-script.gs).
  // 'none'      -> nothing is sent; participants get a backup code (for previews only).
  STORAGE: 'supabase',
  SUPABASE_URL: 'https://jxlitlspwsshilqktegh.supabase.co',                   // Project URL, e.g. 'https://abcdefgh.supabase.co'
  SUPABASE_KEY: 'sb_publishable_Bii_OR12mH1YBEbpJZiarQ_TJ6SsG3W',                   // Publishable key ('sb_publishable_...') or the legacy anon key. Never the secret key.
  SUPABASE_TABLE: 'trials',
  BALANCED_GROUPS: true,              // assign the 5 Latin-square groups in rotation (needs the next_group function from supabase.sql)
  DATAPIPE_ID: '',
  SHEETS_URL: '',

  // ---- Prolific ----------------------------------------------------------------
  // The completion code from your Prolific study ("I'll redirect them using a URL").
  PROLIFIC_COMPLETION_CODE: '',

  // ---- Task timing and data-quality rules ----------------------------------------
  FIX_MS: 500, STIM_MS: 2000, ITI_MS: 500,
  MIN_RT: 200,          // answers faster than this get a warning and are flagged
  WARN_MS: 1800,        // how long the "too fast" warning stays up
  ATTN_MIN: 0.75,       // exclude if fewer than 75% of attention checks are correct
  MAX_FAST: 0.20,       // exclude if more than 20% of answers are too fast
  MAX_STREAK: 10,       // exclude if the same answer is given 10 times in a row
  ALLOW_TOUCH: false,   // true lets phones and tablets take part
  MIN_WIDTH: 640, MIN_HEIGHT: 560
};
