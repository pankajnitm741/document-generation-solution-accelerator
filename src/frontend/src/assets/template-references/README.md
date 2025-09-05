# Template Reference Documents

This folder contains reference PDF documents that inspire the formatting templates used in the document generation system.

## How to Use Template References

1. **Add Reference PDFs**: Place your reference PDF documents in this folder
2. **Analyze Formatting**: The system uses these PDFs to understand:
   - Font choices and sizes
   - Color schemes
   - Spacing and layout
   - Professional styling patterns

## Current Template Categories

### Corporate Legal Templates
- Traditional law firm document styling
- Conservative fonts (Times New Roman)
- Professional color schemes (blues, grays)
- Formal spacing and margins

### Modern Business Templates  
- Contemporary business document styling
- Clean fonts (Calibri, Arial)
- Modern color palettes
- Optimized readability

### Financial Services Templates
- Banking and financial industry styling
- Trust-building color schemes (greens, blues)
- Conservative but modern approach
- Compliance-friendly formatting

## Adding New Templates

To add a new formatting template based on a reference PDF:

1. Place the reference PDF in this folder
2. Update `DocumentTemplateService.ts` with the new template configuration
3. Extract key styling elements:
   - Primary colors used
   - Font families and sizes
   - Spacing patterns
   - Layout structure

## Example Reference Documents

**Recommended reference documents to add:**
- `corporate-legal-promissory-note.pdf` - Traditional legal document
- `modern-business-contract.pdf` - Contemporary business styling  
- `financial-services-agreement.pdf` - Banking industry standard
- `government-official-document.pdf` - Government formatting standards

## Technical Implementation

The `DocumentTemplateService` class converts visual elements from these reference PDFs into:
- Font specifications
- Color hex codes
- Spacing measurements (in Word document units)
- Layout configurations

This ensures that generated documents match the professional standards seen in industry reference materials.
