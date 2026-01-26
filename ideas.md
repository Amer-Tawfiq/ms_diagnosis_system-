# Brainstorming: MS Diagnosis System Design (Redesign)

## <response>
<probability>0.95</probability>
<text>
**Design Movement**: "Clinical Pro" / "PACS Workstation"

**Core Principles**:
1.  **Data Density & Utility**: Prioritize the display of information and tools over decorative elements.
2.  **Radiological Focus**: Dark mode is the default for image viewing to enhance contrast; Light mode is high-contrast for reporting.
3.  **Workflow Efficiency**: Minimized clicks, keyboard shortcuts (visual cues), and always-visible toolbars.
4.  **Standardization**: UI elements should resemble standard medical equipment interfaces (GE, Siemens, Philips workstations).

**Color Philosophy**:
-   **Primary**: Hospital Blue (`#0056b3` - Strong, authoritative blue).
-   **Secondary**: Slate Grey (`#64748b` - Neutral, non-distracting).
-   **Background (Dark)**: Pure Black (`#000000`) for the viewer area, Dark Grey (`#1e1e1e`) for panels.
-   **Background (Light)**: Pure White (`#ffffff`) with light grey borders (`#e2e8f0`).
-   **Status Colors**:
    -   **Definitive**: Strong Red (`#dc2626`).
    -   **Probable**: Orange (`#f97316`).
    -   **Possible**: Yellow (`#eab308`).

**Layout Paradigm**:
-   **Three-Column Layout**: Navigation (Icon only) | List/Controls | Main Viewer.
-   **Toolbar-Driven**: Top or side toolbars for DICOM manipulation (Window/Level, Zoom, Pan).

**Signature Elements**:
-   **Squared Corners**: Minimal border radius (2px-4px) for a precise, engineered look.
-   **High Contrast Borders**: Clear separation between panels.
-   **Monospace Data**: Patient IDs and measurements in monospace fonts.

**Interaction Philosophy**:
-   **Immediate & Snappy**: No long transitions. Toggle states are instant.

**Typography System**:
-   **Headings**: `Inter` (Bold, tight tracking).
-   **Body**: `Inter` or `Roboto`.
-   **Data**: `JetBrains Mono` or `Roboto Mono`.
</text>
</response>

---

## Selected Approach: "Clinical Pro"

**Reasoning**: The user requested a redesign specifically for a "Smart Diagnosis System" that handles DICOM files. The previous "Glassmorphism" style is too artistic for a serious diagnostic tool. "Clinical Pro" mimics the actual software doctors use (PACS), making it feel more authentic and professional.

**Key Changes from Previous Version**:
-   **DICOM Support**: UI elements specifically for DICOM handling (Series selection, Windowing).
-   **Classification**: Explicit UI for "Definitive", "Probable", "Possible".
-   **Visual Style**: Removed blur effects; added solid, high-contrast borders and darker backgrounds.
</text>
