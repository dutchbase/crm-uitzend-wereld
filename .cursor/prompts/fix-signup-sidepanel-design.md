# Fix Signup Sidepanel Design Alignment with Figma Specifications

## 1. Context & Goal

The signup sidepanel component (`astro-site/src/components/ui/SignupSidepanel.astro`) currently has several design discrepancies when compared to the Figma design specifications. The component needs to be updated to match the exact positioning, spacing, typography, and layout as defined in the Figma designs for both desktop and mobile breakpoints.

**Figma References:**
- Desktop: `https://www.figma.com/design/AqzvvXICSRhRTuiLhUtIpJ/VA-New?node-id=1-90030&m=dev`
- Mobile: `https://www.figma.com/design/AqzvvXICSRhRTuiLhUtIpJ/VA-New?node-id=1-90569&m=dev`

The goal is to achieve pixel-perfect alignment with the Figma designs while maintaining all existing functionality (form validation, submission, animations, accessibility).

## 2. Task Description

Update the SignupSidepanel component to match the Figma design specifications exactly. This includes:

- **Desktop layout**: Fix positioning, spacing, and typography to match desktop design (node-id: 1-90030)
- **Mobile layout**: Fix positioning, spacing, typography, and layout direction to match mobile design (node-id: 1-90569)
- **Responsive behavior**: Ensure proper breakpoint transitions between mobile and desktop layouts
- **Visual consistency**: Match all colors, shadows, borders, and visual effects exactly as specified

**Scope:**
- Update CSS classes and positioning values
- Adjust typography (font sizes, line heights, weights)
- Fix spacing and gaps between elements
- Correct layout direction (flex-col vs flex-row) for benefits cards
- Update padding values for benefits cards
- Ensure footer layout matches design (full-width button on mobile, side-by-side on desktop)
- Maintain all existing JavaScript functionality (form validation, submission, animations)

**Out of scope:**
- Changing form field structure or validation logic
- Modifying API submission behavior
- Adding new features or functionality
- Changing content or text (unless required by design)

## 3. Technical Specifications

**Framework & Language:**
- Astro (`.astro` files)
- TypeScript (for script sections)
- Tailwind CSS (utility classes)

**File to modify:**
- `astro-site/src/components/ui/SignupSidepanel.astro`

**Design Specifications:**

### Desktop (lg breakpoint and above):

1. **Close Button:**
   - Position: `left-[47px] top-[37px]` (currently `lg:left-12 lg:top-9`)
   - Size: `32px × 32px` (currently `w-8 h-8` which is correct)
   - Icon: Dark X icon (currently correct)

2. **Title Section:**
   - Position: Centered horizontally, `top-[70px]` from top of panel
   - Width: `501px` max-width (currently `max-w-[501px]` - verify centering)
   - Font: `font-semibold text-[32px] leading-[1.2]` (currently correct)
   - Text alignment: Centered (currently `text-center lg:text-left` - should be centered on desktop too)

3. **Description Paragraph:**
   - Position: Centered horizontally, `top-[162px]` from top of panel
   - Width: `629px` max-width
   - Font: `text-base opacity-60` (currently correct)
   - Text alignment: Centered (currently `text-center lg:text-left` - should be centered on desktop)

4. **Benefits Section:**
   - Position: `left-[80px] top-[260px]` from top of panel
   - Width: `687px`
   - Title: Centered, `text-base mb-4` (currently correct)
   - Cards layout: `flex-row` with `gap-[8px]` (currently `lg:flex-row gap-2 lg:gap-2` - gap-2 is 8px, correct)
   - Card padding: `p-[12px]` (currently `p-3` which is 12px, correct)
   - Card content: Number `text-[32px]`, text `text-xs` (currently `text-[21px] lg:text-[32px]` and `text-xs` - correct)

5. **Footer:**
   - Padding: `px-[80px] py-[32px]` (currently `lg:px-[80px] lg:py-8` - py-8 is 32px, correct)
   - Gap between terms and button: `gap-[60px]` (currently `lg:gap-[60px]` - correct)
   - Layout: `flex-row` with `justify-between` (currently correct)

6. **Submit Button:**
   - When disabled: `opacity-20 bg-[#181818]` (currently correct)
   - When enabled: `opacity-100 bg-[var(--color-primary)]` (currently correct)

### Mobile (below lg breakpoint):

1. **Close Button:**
   - Position: `left-[calc(83.33%+4px)] top-[19px]` (currently `-top-14 right-6`)
   - Should be positioned relative to panel, not outside it
   - Icon: White X icon (currently correct)

2. **Title Section:**
   - Position: `top-[124px] left-[32px]` from top of panel
   - Width: `326px`
   - Font: `font-semibold text-[26px] leading-[34px]` (currently `text-[26px] leading-[1.2]` - line-height is wrong)
   - Text alignment: Left-aligned (currently `text-center` - should be left on mobile)

3. **Description Paragraph:**
   - Position: Centered horizontally, `top-[204px]` from top of panel
   - Width: `346px` max-width
   - Font: `text-base opacity-60` (currently correct)
   - Text alignment: Centered (currently correct)

4. **Benefits Section:**
   - Position: `top-[332px] left-[24px]` from top of panel
   - Width: `342px`
   - Title: Centered, `text-base` (currently correct)
   - Cards layout: `flex-col` with `gap-[6px]` (currently `flex-col lg:flex-row gap-2 lg:gap-2` - gap-2 is 8px, should be 6px)
   - Card padding: `px-[6px] py-[12px]` (currently `p-3` which is 12px all around - should be `px-[6px] py-[12px]`)
   - Card content: Number `text-[21px]`, text `text-xs` (currently correct)
   - Card layout: Vertical stack (number above text) (currently `flex lg:flex-row items-center lg:items-end` - should be `flex-col` on mobile)

5. **Form Fields:**
   - Gap between fields: `gap-[24px]` (currently `gap-6` which is 24px, correct)
   - Field gap (label to input): `gap-[8px]` (currently `gap-2` which is 8px, correct)

6. **Footer:**
   - Padding: `px-[24px] py-[32px]` (currently `px-6 py-6` - px-6 is 24px correct, py-6 is 24px should be 32px)
   - Layout: `flex-col` (currently correct)
   - Button: Full width (currently `w-full lg:w-auto` - correct)

**CSS Variables:**
- Use existing CSS variables: `--color-primary`, `--color-dark`, `--color-gray-light`, `--color-white`
- Ensure all color values match design exactly

**Breakpoints:**
- Mobile: default (below `lg`)
- Desktop: `lg:` prefix (1024px and above)

## 4. Constraints & Conditions

**Performance:**
- Do not add any new JavaScript libraries or dependencies
- Maintain existing animation performance (400ms transitions)
- Keep form validation logic unchanged

**Accessibility:**
- Maintain all existing ARIA attributes
- Keep keyboard navigation working (Escape key, form submission)
- Ensure focus states remain visible

**Browser Compatibility:**
- Support modern browsers (Chrome, Firefox, Safari, Edge)
- Ensure Tailwind CSS classes are valid and supported

**Code Quality:**
- Follow existing code style and formatting
- Maintain TypeScript type safety in script sections
- Keep component structure and organization consistent

**Design Fidelity:**
- Match Figma specifications exactly (pixel-perfect where possible)
- Ensure visual consistency across breakpoints
- Verify all spacing, typography, and colors match design

## 5. Verification Criteria

**Desktop (≥1024px):**
1. Close button is positioned at `left-[47px] top-[37px]` relative to panel
2. Title is centered horizontally, positioned at `top-[70px]`, max-width `501px`
3. Description is centered horizontally, positioned at `top-[162px]`, max-width `629px`
4. Benefits section is positioned at `left-[80px] top-[260px]`, width `687px`
5. Benefits cards are in horizontal row (`flex-row`) with `gap-[8px]`
6. Benefits cards have padding `p-[12px]`
7. Footer has padding `px-[80px] py-[32px]` and gap `gap-[60px]`
8. All typography matches design (font sizes, line heights, weights)

**Mobile (<1024px):**
1. Close button is positioned at `left-[calc(83.33%+4px)] top-[19px]` relative to panel
2. Title is positioned at `top-[124px] left-[32px]`, width `326px`, font `text-[26px] leading-[34px]`
3. Description is centered horizontally, positioned at `top-[204px]`, max-width `346px`
4. Benefits section is positioned at `top-[332px] left-[24px]`, width `342px`
5. Benefits cards are in vertical column (`flex-col`) with `gap-[6px]`
6. Benefits cards have padding `px-[6px] py-[12px]`
7. Benefits cards display number above text (vertical stack)
8. Footer has padding `px-[24px] py-[32px]`
9. Submit button is full width on mobile
10. All typography matches design (font sizes, line heights, weights)

**Functional:**
1. Form validation still works correctly
2. Form submission still works correctly
3. Panel open/close animations work smoothly
4. Escape key closes panel
5. Backdrop click closes panel
6. Submit button enables/disables based on form validation
7. All form fields maintain their functionality

**Visual:**
1. All colors match Figma design exactly
2. All shadows match design (`shadow-[6px_0px_24px_0px_rgba(0,0,0,0.55)]` for panel)
3. All borders match design (`border-[rgba(24,24,24,0.1)]`)
4. All spacing matches design specifications
5. Typography matches design (Poppins font family, correct weights and sizes)

## 6. Dependencies

**Required:**
- Existing content structure from `astro-site/src/content/page.ts` (sidepanel content)
- Existing CSS variables defined in global styles
- Tailwind CSS configuration
- Existing form submission endpoint `/api/lead.php`

**No new dependencies required:**
- All changes are CSS/Tailwind class updates only
- No new npm packages needed
- No changes to build configuration

## 7. Deliverables

**Code Changes:**
1. Updated `astro-site/src/components/ui/SignupSidepanel.astro` with corrected positioning, spacing, and typography
2. All CSS classes updated to match Figma specifications exactly
3. Responsive breakpoints properly configured for mobile and desktop

**Documentation:**
- Update `docs/changelog.md` with entry under "Fixed" section:
  ```
  ### Fixed
  - [Date] Fixed signup sidepanel design alignment with Figma specifications for desktop and mobile breakpoints
    - Corrected close button positioning on desktop and mobile
    - Fixed title and description positioning and typography
    - Updated benefits section layout and spacing (vertical on mobile, horizontal on desktop)
    - Corrected footer padding and spacing
    - Matched all typography, colors, and spacing to design specifications
  ```

**Testing:**
- Visual inspection: Compare rendered component with Figma designs at both breakpoints
- Functional testing: Verify all form interactions work correctly
- Responsive testing: Test at mobile (375px, 390px) and desktop (1024px, 1440px) viewports
- Browser testing: Verify in Chrome, Firefox, Safari, Edge

**Example Visual Checks:**
- Desktop: Open sidepanel, verify close button position matches Figma (47px from left, 37px from top)
- Desktop: Verify title is centered and positioned correctly
- Mobile: Verify close button is positioned correctly (83.33% + 4px from left, 19px from top)
- Mobile: Verify benefits cards stack vertically with correct spacing
- Both: Verify footer layout matches design (full-width button on mobile, side-by-side on desktop)

## 8. Known Pitfalls / Edge Cases

**Positioning Challenges:**
- Absolute positioning values need to account for panel padding and scrollable content area
- Mobile close button positioning (`calc(83.33%+4px)`) may need adjustment if panel width changes
- Benefits section positioning uses absolute values that must account for content above it

**Responsive Breakpoints:**
- Ensure smooth transition between mobile and desktop layouts at `lg` breakpoint (1024px)
- Test edge cases at exactly 1024px width to ensure no layout jumps
- Verify that flex direction changes (`flex-col` to `flex-row`) work correctly

**Typography:**
- Line height `leading-[34px]` for mobile title must be exact (not `leading-[1.2]` which calculates differently)
- Font sizes must match exactly: `text-[26px]` mobile, `text-[32px]` desktop
- Ensure Poppins font family is loaded and applied correctly

**Spacing:**
- Gap values must be exact: `gap-[6px]` mobile, `gap-[8px]` desktop
- Padding values must match: `px-[6px] py-[12px]` for mobile benefits cards
- Footer padding must be exact: `px-[24px] py-[32px]` mobile, `px-[80px] py-[32px]` desktop

**Form Functionality:**
- Do not break existing form validation logic
- Ensure form submission still works after layout changes
- Verify that form field focus states remain visible and accessible

**Content Overflow:**
- Long benefit text may wrap differently - ensure cards accommodate text properly
- Form fields should remain accessible when content is long
- Footer should remain sticky at bottom regardless of content length

**Browser Differences:**
- `calc()` values may render slightly differently across browsers - test thoroughly
- Flexbox behavior should be consistent, but verify in all target browsers
- Ensure Tailwind CSS classes compile correctly and don't conflict
