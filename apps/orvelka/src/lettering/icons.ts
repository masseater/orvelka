const DRAWN = {
  warn: '<path d="M12 3.4L22 20.6H2Z" /><path d="M12 9.6V14.6M12 16.4V18.4" />',
  done: '<path d="M3.5 12.5L9.5 18.5L20.5 5.5" />',
  loud: '<path class="solid" d="M2.5 9H7L13 4V20L7 15H2.5Z" /><path d="M16.4 8.6Q18.8 12 16.4 15.4M19.4 5.6Q23.6 12 19.4 18.4" />',
  mute: '<path class="solid" d="M2.5 9H7L13 4V20L7 15H2.5Z" /><path d="M16 9L22 15M22 9L16 15" />',
  pad: '<path d="M6.5 6.5H17.5L21.5 18H17.5L15 14.5H9L6.5 18H2.5Z" /><path d="M9 8.4V12.4M7 10.4H11M15.4 10.4H17" />',
  eye: '<path d="M1.8 12Q12 1.6 22.2 12Q12 22.4 1.8 12Z" /><circle class="solid" cx="12" cy="12" r="3.2" />',
  clock: '<circle cx="12" cy="12" r="9.2" /><path d="M12 6.4V12.4L16 15" />',
  cut: '<path d="M2.4 9.4Q12 0.8 21.6 9.4M6.4 13.8Q12 8.8 17.6 13.8" /><path d="M4 21L20 3" /><path class="solid" d="M10.2 17.4H13.8V21H10.2Z" />',
  invite:
    '<circle cx="9.4" cy="7.4" r="4" /><path d="M2 20.6Q2 14.4 9.4 14.4Q12.4 14.4 14.2 15.4M18.4 13.4V21.4M14.4 17.4H22.4" />',
  aim: '<circle cx="12" cy="12" r="7" /><path d="M12 0.8V7.6M12 16.4V23.2M0.8 12H7.6M16.4 12H23.2" />',
  plus: '<path d="M12 4V20M4 12H20" />',
  shield:
    '<path d="M12 2.8L20.4 6V12Q20.4 18.4 12 21.6Q3.6 18.4 3.6 12V6Z" /><path d="M3 21.6L21 2.4" />',
  veil: '<path d="M1.8 12Q12 1.6 22.2 12Q12 22.4 1.8 12Z" /><path d="M4 21L20 3" />',
  link: '<circle cx="5.4" cy="12" r="3.6" /><circle cx="18.6" cy="12" r="3.6" /><path d="M9 12H15" />',
  exit: '<path d="M13.4 3H3.6V21H13.4M8.6 12H18" /><path class="solid" d="M15.8 7.2L22.4 12L15.8 16.8Z" />',
  lock: '<path d="M7 10.4V7.6Q7 2.8 12 2.8Q17 2.8 17 7.6V10.4" /><path class="solid" d="M3.8 10.4H20.2V21.2H3.8Z" />',
  dials:
    '<path d="M5 3V21M12 3V21M19 3V21" /><path class="solid" d="M1.8 13H8.2V17.4H1.8ZM8.8 5.6H15.2V10H8.8ZM15.8 11.4H22.2V15.8H15.8Z" />',
  swap: '<path d="M2.6 8.2H18.6M21.4 16H5.4" /><path class="solid" d="M16.4 3.4L22.4 8.2L16.4 13ZM7.6 11.2L1.6 16L7.6 20.8Z" />',
  film: '<path class="solid" d="M1.8 5.6H15.4V18.4H1.8ZM17 10.6L22.4 6.6V17.4L17 13.4Z" />',
  pin: '<path class="solid" d="M7.4 2.2H16.6V5L15 6.2V11.2L18.6 14.4V16.6H5.4V14.4L9 11.2V6.2L7.4 5Z" /><path d="M12 16V22.4" />',
  out: '<path d="M3.4 13.6V20.8H20.6V13.6M12 16.2V7" /><path class="solid" d="M6.6 8.8L12 1.8L17.4 8.8Z" />',
  load: '<path d="M3.4 13.6V20.8H20.6V13.6M12 2.2V10" /><path class="solid" d="M6.6 9L12 16L17.4 9Z" />',
  drop: '<path d="M3 6.2H21M8.8 6V2.8H15.2V6M5.2 6.2L6.4 21H17.6L18.8 6.2M10 10.2V17M14 10.2V17" />',
} as const;

export type Icon = keyof typeof DRAWN;

export const icon = (name: Icon): string =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${DRAWN[name]}</svg>`;
