import pptxgen from 'pptxgenjs';

/**
 * Basic PPTXGenerator class for creating PowerPoint presentations with ID cards
 * Stripped down to essential functionality only
 */
class PPTXGenerator {
  constructor(options = {}) {
    this.options = {
      slideWidth: 10,    // inches
      slideHeight: 7.5,  // inches
      backgroundColor: '#FFFFFF',
      ...options
    };

    this.presentation = null;
  }

  /**
   * Create a new PowerPoint presentation
   */
  createPresentation(presentationOptions = {}) {
    try {
      this.presentation = new pptxgen();

      // Set basic presentation properties
      this.presentation.layout = 'LAYOUT_WIDE';
      this.presentation.author = presentationOptions.author || 'ID Card Service';
      this.presentation.company = presentationOptions.company || 'ID Card Generation System';
      this.presentation.title = presentationOptions.title || 'ID Card Presentation';
      this.presentation.subject = presentationOptions.subject || 'Generated ID Cards';

      return this.presentation;
    } catch (error) {
      throw new Error(`Failed to create presentation: ${error.message}`);
    }
  }

  /**
   * Add a blank slide to the presentation
   */
  addBlankSlide(slideOptions = {}) {
    if (!this.presentation) {
      throw new Error('Presentation not initialized. Call createPresentation() first.');
    }

    try {
      const slide = this.presentation.addSlide();

      // Set slide background
      slide.background = {
        color: slideOptions.backgroundColor || this.options.backgroundColor.replace('#', '')
      };

      return slide;
    } catch (error) {
      throw new Error(`Failed to add blank slide: ${error.message}`);
    }
  }

  /**
   * Add an ID card slide with basic formatting
   */
  addIdCardSlide(donorData, photoBuffer, signatureBuffer, slideOptions = {}) {
    if (!this.presentation) {
      throw new Error('Presentation not initialized. Call createPresentation() first.');
    }

    if (!donorData || !donorData.name) {
      throw new Error('Donor data with name is required');
    }

    try {
      // Add a new slide
      const slide = this.addBlankSlide(slideOptions);

      // Add border if requested
      if (slideOptions.includeBorder) {
        slide.addShape('rect', {
          x: 0.2,
          y: 0.2,
          w: 9.6,
          h: 7.1,
          fill: { color: 'FFFFFF', transparency: 100 },
          line: { color: '000000', width: 2 }
        });
      }

      // Add photo or placeholder
      if (photoBuffer && photoBuffer.length > 0) {
        slide.addImage({
          data: photoBuffer,
          x: 0.5,
          y: 1.5,
          w: 2,
          h: 2.5,
          sizing: { type: 'cover', w: 2, h: 2.5 }
        });
      } else if (slideOptions.showPlaceholders !== false) {
        // Photo placeholder
        slide.addShape('rect', {
          x: 0.5,
          y: 1.5,
          w: 2,
          h: 2.5,
          fill: { color: 'E0E0E0' },
          line: { color: '808080', width: 1 }
        });
        slide.addText('PHOTO', {
          x: 0.5,
          y: 2.6,
          w: 2,
          h: 0.3,
          fontSize: 12,
          color: '808080',
          fontFace: 'Arial',
          align: 'center',
          valign: 'middle'
        });
      }

      // Add signature or placeholder
      if (signatureBuffer && signatureBuffer.length > 0) {
        slide.addImage({
          data: signatureBuffer,
          x: 0.5,
          y: 4.5,
          w: 2.25,
          h: 1,
          sizing: { type: 'contain', w: 2.25, h: 1 }
        });
      } else if (slideOptions.showPlaceholders !== false) {
        // Signature placeholder
        slide.addShape('rect', {
          x: 0.5,
          y: 4.5,
          w: 2.25,
          h: 1,
          fill: { color: 'E0E0E0' },
          line: { color: '808080', width: 1 }
        });
        slide.addText('SIGNATURE', {
          x: 0.5,
          y: 4.9,
          w: 2.25,
          h: 0.2,
          fontSize: 10,
          color: '808080',
          fontFace: 'Arial',
          align: 'center',
          valign: 'middle'
        });
      }

      // Add text fields with simple positioning
      let yPos = 1.5;
      const lineHeight = 0.5;

      // Name
      if (donorData.name) {
        slide.addText(donorData.name.toUpperCase(), {
          x: 3,
          y: yPos,
          w: 6,
          h: lineHeight,
          fontSize: 20,
          bold: true,
          color: '000000',
          fontFace: 'Arial',
          align: 'left',
          valign: 'middle'
        });
        yPos += lineHeight + 0.1;
      }

      // Reg ID
      if (donorData.reg_id) {
        slide.addText(`REG ID: ${donorData.reg_id}`, {
          x: 3,
          y: yPos,
          w: 6,
          h: lineHeight,
          fontSize: 16,
          bold: true,
          color: '000000',
          fontFace: 'Arial',
          align: 'left',
          valign: 'middle'
        });
        yPos += lineHeight + 0.2;
      }

      // Address
      if (donorData.address) {
        slide.addText(`Address: ${donorData.address}`, {
          x: 3,
          y: yPos,
          w: 6,
          h: lineHeight * 2,
          fontSize: 12,
          color: '000000',
          fontFace: 'Arial',
          align: 'left',
          valign: 'top',
          wrap: true
        });
        yPos += lineHeight * 2 + 0.2;
      }

      // Father/Husband and Blood Group (side by side)
      if (donorData.father_husband_name) {
        slide.addText(`Father/Husband: ${donorData.father_husband_name}`, {
          x: 3,
          y: yPos,
          w: 3,
          h: lineHeight,
          fontSize: 12,
          color: '000000',
          fontFace: 'Arial',
          align: 'left',
          valign: 'middle'
        });
      }

      if (donorData.blood_group) {
        slide.addText(`Blood Group: ${donorData.blood_group}`, {
          x: 6.2,
          y: yPos,
          w: 2.8,
          h: lineHeight,
          fontSize: 12,
          color: '000000',
          fontFace: 'Arial',
          align: 'left',
          valign: 'middle'
        });
      }
      yPos += lineHeight + 0.1;

      // Mobile
      if (donorData.mobile_no) {
        slide.addText(`Mobile: ${donorData.mobile_no}`, {
          x: 3,
          y: yPos,
          w: 6,
          h: lineHeight,
          fontSize: 12,
          color: '000000',
          fontFace: 'Arial',
          align: 'left',
          valign: 'middle'
        });
      }

      return slide;
    } catch (error) {
      throw new Error(`Failed to add ID card slide: ${error.message}`);
    }
  }

  /**
   * Generate the final PPTX file buffer
   */
  async generatePPTX(options = {}) {
    if (!this.presentation) {
      throw new Error('Presentation not initialized. Call createPresentation() first.');
    }

    try {
      // Check if presentation has slides
      if (!this.presentation.slides || this.presentation.slides.length === 0) {
        throw new Error('Presentation has no slides. Add at least one slide before generating PPTX.');
      }

      // Generate PPTX buffer
      const pptxBuffer = await this.presentation.write('nodebuffer');

      // Basic validation
      if (!pptxBuffer || pptxBuffer.length === 0) {
        throw new Error('Generated PPTX buffer is empty');
      }

      return pptxBuffer;

    } catch (error) {
      throw new Error(`PPTX generation failed: ${error.message}`);
    }
  }

  /**
   * Generate PPTX with retry mechanism
   */
  async generatePPTXWithRetry(options = {}, maxRetries = 3) {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`PPTX generation attempt ${attempt}/${maxRetries}`);

        const buffer = await this.generatePPTX(options);

        console.log(`PPTX generation successful on attempt ${attempt}`);
        return buffer;

      } catch (error) {
        lastError = error;
        console.warn(`PPTX generation attempt ${attempt} failed: ${error.message}`);

        // Don't retry on validation errors
        if (error.message.includes('Presentation has no slides') ||
          error.message.includes('Donor data') ||
          error.message.includes('not initialized')) {
          throw error;
        }

        // Wait before retry
        if (attempt < maxRetries) {
          const delay = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`PPTX generation failed after ${maxRetries} attempts. Last error: ${lastError.message}`);
  }

  /**
   * Get basic presentation statistics
   */
  getPresentationStats() {
    if (!this.presentation) {
      return { initialized: false };
    }

    return {
      initialized: true,
      slideCount: this.presentation.slides?.length || 0,
      title: this.presentation.title,
      author: this.presentation.author,
      company: this.presentation.company
    };
  }

  /**
   * Reset the generator
   */
  reset() {
    this.presentation = null;
  }
}

export default PPTXGenerator;