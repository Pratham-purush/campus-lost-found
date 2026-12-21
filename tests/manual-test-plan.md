# Campus Lost & Found Portal — Test Plan

## Stage 1: Homepage and project infrastructure

### Environment

- Browser:
- Browser version:
- Operating system:
- Screen resolution:
- Test date:
- Tester:

## Test Cases

### TC-001: Homepage loads

Steps:
1. Run npm run dev.
2. Open the local website.

Expected:
- Homepage renders.
- Navigation appears.
- Hero section appears.
- Footer appears.

Result: NOT RUN

### TC-002: Mobile navigation

Steps:
1. Open browser developer tools.
2. Set viewport width to 375px.
3. Click the hamburger menu.
4. Click it again.

Expected:
- Navigation expands.
- Navigation collapses.
- No horizontal scrolling occurs.

Result: NOT RUN

### TC-003: Search navigation

Steps:
1. Enter "black wallet" into the search field.
2. Submit the form.

Expected:
- Browser navigates to browse.html?q=black+wallet.
- Search query is correctly encoded.

Dependency:
- Browse destination is implemented in Stage 4.

Result: NOT RUN

### TC-004: Special characters in search

Steps:
1. Search for "Keys & Wallet".
2. Inspect the destination URL.

Expected:
- Special characters are URL encoded.
- The complete query remains intact.

Result: NOT RUN

### TC-005: Missing database configuration

Steps:
1. Leave Supabase environment variables empty.
2. Build and open the website.

Expected:
- No fake statistics appear.
- Configuration message appears.
- Homepage remains usable.

Result: NOT RUN

### TC-006: Responsive layouts

Test viewport widths:

- 320px
- 375px
- 425px
- 768px
- 1024px
- 1440px
- 1920px

Expected:
- Text remains readable.
- Cards do not overlap.
- Images remain contained.
- Navigation remains accessible.
- No unintended horizontal scrolling occurs.

Result: NOT RUN

### TC-007: Accessibility

Steps:
1. Navigate using the Tab key.
2. Check keyboard focus indicators.
3. Activate navigation using Enter.
4. Enable reduced motion in system preferences.

Expected:
- Interactive elements receive visible focus.
- Navigation works with a keyboard.
- Decorative animation is reduced.

Result: NOT RUN

### TC-008: Public statistics

Dependency:
- Stage 2 database configuration.

Expected:
- Statistics match database values.
- No personal student records are returned.

Result: BLOCKED

### TC-009: Approved report visibility

Dependency:
- Stages 2, 4 and 7.

Expected:
- Approved reports appear.
- Pending reports do not appear.
- Rejected reports do not appear.
- Private information is excluded.

Result: BLOCKED