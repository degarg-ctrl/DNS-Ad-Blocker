// src/constants/threatColors.js
import { COLORS } from './colors';

export const THREAT_COLORS = {
  malware:      { bg: '#3A1A1A', text: COLORS.danger,  label: 'Malware'      },
  phishing:     { bg: '#3A1A1A', text: COLORS.danger,  label: 'Phishing'     },
  cryptomining: { bg: '#3A1A1A', text: COLORS.danger,  label: 'Cryptomining' },
  tracking:     { bg: '#2A2A1A', text: COLORS.warning,  label: 'Tracking'     },
  gambling:     { bg: '#2A1A2A', text: '#C06AE0',       label: 'Gambling'     },
  adult:        { bg: '#2A1A2A', text: '#C06AE0',       label: 'Adult'        },
  ads:          { bg: '#1A1A2A', text: COLORS.info,     label: 'Ads'          },
  custom:       { bg: '#1A2A1A', text: COLORS.accent,   label: 'Custom'       },
  other:        { bg: '#1A1A2A', text: COLORS.muted,    label: 'Other'        },
};

export const getThreatColor = (category) =>
  THREAT_COLORS[category] || THREAT_COLORS.other;
