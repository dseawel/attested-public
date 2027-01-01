// What counts as a phone: a narrow screen, or a phone turned sideways (wide but short, touch only). Turned sideways
// it stays the vertical reader: never the computer layout, and never Parallels. Matches the CSS breakpoints.
export const PHONE = '(max-width: 760px), (hover: none) and (pointer: coarse) and (max-height: 520px)';
export const PHONE_600 = '(max-width: 600px), (hover: none) and (pointer: coarse) and (max-height: 520px)';
