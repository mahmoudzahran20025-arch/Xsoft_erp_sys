# Accessibility Guide

This document outlines the accessibility features implemented in the Inventory ERP System to ensure compliance with WCAG 2.1 Level AA standards.

## Overview

The system is designed to be accessible to all users, including those with disabilities who use assistive technologies such as screen readers, keyboard-only navigation, or require high contrast modes.

## Key Accessibility Features

### 1. ARIA Labels and Roles (Requirement 20.1)

All interactive elements have appropriate ARIA labels and roles:

- **Navigation**: Main navigation, mobile navigation, and bottom navigation all have `role="navigation"` and descriptive `aria-label` attributes
- **Buttons**: All icon buttons include `aria-label` for screen reader users
- **Status indicators**: Use `role="status"` and `aria-live` for dynamic content
- **Data grids**: Implement proper `role="grid"`, `role="row"`, and `role="gridcell"` attributes
- **Icons**: Decorative icons are marked with `aria-hidden="true"`

### 2. Keyboard Navigation (Requirements 20.2, 20.3, 20.9)

#### Global Keyboard Shortcuts

Press `Ctrl + /` to view all available keyboard shortcuts.

| Shortcut | Action |
|----------|--------|
| `Ctrl + H` | Go to Dashboard |
| `Ctrl + P` | Go to POS |
| `Ctrl + I` | Go to Inventory |
| `Ctrl + D` | Go to Documents |
| `Ctrl + S` | Go to Sales |
| `Ctrl + T` | Go to Tasks |
| `Ctrl + N` | Go to Notifications |
| `Ctrl + /` | Show keyboard shortcuts dialog |
| `Esc` | Close dialogs |
| `Tab` | Navigate forward |
| `Shift + Tab` | Navigate backward |
| `Enter` | Activate focused element |
| `Space` | Activate buttons/checkboxes |

#### Data Grid Navigation

When focused on a data grid:

| Key | Action |
|-----|--------|
| `Arrow Up` | Move focus to cell above |
| `Arrow Down` | Move focus to cell below |
| `Arrow Left` | Move focus to cell on left |
| `Arrow Right` | Move focus to cell on right |
| `Home` | Move to first cell in row |
| `End` | Move to last cell in row |
| `Ctrl + Home` | Move to first cell in grid |
| `Ctrl + End` | Move to last cell in grid |

#### Skip Navigation

A "Skip to main content" link appears when you press `Tab` on any page, allowing keyboard users to bypass navigation and go directly to the main content.

### 3. Focus Indicators (Requirement 20.3)

All focusable elements have visible focus indicators:

- **Primary focus ring**: 2px solid ring in the primary color
- **High contrast**: Focus indicators remain visible in high contrast mode
- **Never hidden**: Focus indicators are never removed or hidden

### 4. Color Contrast (Requirement 20.4)

All text meets WCAG 2.1 Level AA contrast requirements:

- **Normal text**: Minimum 4.5:1 contrast ratio
- **Large text**: Minimum 3:1 contrast ratio
- **UI components**: Minimum 3:1 contrast ratio

Color contrast is maintained in both light and dark modes.

### 5. Screen Reader Support (Requirements 20.5, 20.6)

The system is fully compatible with screen readers:

- **Semantic HTML**: Proper use of headings, landmarks, and semantic elements
- **Alt text**: All images and icons have appropriate alternative text
- **Live regions**: Dynamic content updates are announced using `aria-live`
- **Form labels**: All form inputs have associated labels
- **Error messages**: Form errors are announced and associated with fields

### 6. Text Alternatives (Requirement 20.6)

All non-text content has text alternatives:

- **Icons**: Descriptive `aria-label` attributes
- **Images**: Alt text describing the content
- **Charts**: Text summaries of data
- **Status indicators**: Both visual and text indicators

### 7. Text Resizing (Requirement 20.7)

The interface supports text resizing up to 200% without loss of functionality:

- **Relative units**: All font sizes use relative units (rem, em)
- **Responsive layout**: Layout adapts to larger text sizes
- **No horizontal scrolling**: Content reflows without requiring horizontal scrolling
- **Touch targets**: Minimum 44x44px maintained even with larger text

### 8. Non-Color Indicators (Requirement 20.8)

Status and information are not conveyed by color alone:

- **Status badges**: Include icons (✓, ✗, ⚠, ⏱) in addition to color
- **Variance indicators**: Use icons and text labels
- **Form validation**: Error messages include text and icons
- **Charts**: Use patterns and labels in addition to colors

### 9. Reduced Motion Support

The system respects the `prefers-reduced-motion` setting:

- **Animations disabled**: All animations are disabled or reduced
- **Transitions minimal**: Transitions are set to near-instant
- **Smooth scrolling off**: Scroll behavior is set to auto

### 10. High Contrast Mode

The system adapts to high contrast mode preferences:

- **Increased contrast**: Colors adjust to maximum contrast
- **Border visibility**: All borders become more prominent
- **Focus indicators**: Enhanced visibility in high contrast

## Component-Specific Accessibility

### Buttons

All buttons include:
- Minimum 44x44px touch target
- Clear focus indicators
- Descriptive labels or `aria-label`
- Disabled state properly communicated

### Forms

All form fields include:
- Associated `<label>` elements
- Error messages linked with `aria-describedby`
- Required fields marked with `aria-required`
- Invalid fields marked with `aria-invalid`

### Data Grids

Data grids implement:
- Full keyboard navigation
- Proper ARIA grid roles
- Row and column headers
- Cell focus management

### Dialogs

Dialogs implement:
- Focus trapping
- Escape key to close
- Focus return to trigger element
- Proper `role="dialog"` and `aria-labelledby`

### Navigation

Navigation components include:
- Current page indicated with `aria-current="page"`
- Descriptive labels for all links
- Keyboard accessible dropdowns
- Mobile-friendly touch targets

## Testing Accessibility

### Automated Testing

Run accessibility tests with:

```bash
pnpm test:a11y
```

### Manual Testing Checklist

- [ ] Navigate entire application using only keyboard
- [ ] Test with screen reader (NVDA, JAWS, or VoiceOver)
- [ ] Verify focus indicators are visible
- [ ] Check color contrast with browser tools
- [ ] Test with 200% text zoom
- [ ] Verify in high contrast mode
- [ ] Test with reduced motion enabled

### Browser Extensions

Recommended tools for testing:
- **axe DevTools**: Automated accessibility testing
- **WAVE**: Web accessibility evaluation tool
- **Lighthouse**: Accessibility audit in Chrome DevTools
- **Color Contrast Analyzer**: Check contrast ratios

## Reporting Accessibility Issues

If you encounter an accessibility issue:

1. Document the issue with screenshots
2. Include your assistive technology details
3. Describe the expected behavior
4. Submit an issue with the "accessibility" label

## Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [WebAIM Resources](https://webaim.org/resources/)
- [A11y Project Checklist](https://www.a11yproject.com/checklist/)

## Compliance Statement

This application strives to meet WCAG 2.1 Level AA standards. We are committed to maintaining and improving accessibility for all users.

Last updated: January 2026
