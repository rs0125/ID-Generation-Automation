import PPTXGenerator from '../lib/PPTXGenerator.js';
import googleService from '../GoogleService.js';
import config from '../../../config.js';

class IdCardService {
    constructor() {
        this.generator = null;
    }

    /**
     * Generate ID cards PPTX for selected people
     * @param {Array<number>} rowIds - Array of row IDs to generate cards for
     * @returns {Promise<Buffer>} - PPTX file as buffer
     */
    async generateIdCards(rowIds) {
        if (!rowIds || rowIds.length === 0) {
            throw new Error('No rows selected for ID card generation');
        }

        console.log(`🎫 Generating ID cards for ${rowIds.length} people:`, rowIds);

        try {
            // Create new presentation
            this.generator = new PPTXGenerator();
            this.generator.createPresentation({
                title: `ID Cards - ${new Date().toLocaleDateString()}`,
                author: 'NGO ID Maker',
                company: 'NGO Organization',
                subject: 'Member ID Cards'
            });

            // Generate a slide for each person
            let successCount = 0;
            const errors = [];

            for (const rowId of rowIds) {
                try {
                    console.log(`📄 Processing row ID: ${rowId}`);

                    // Fetch person data
                    const personData = await googleService.fetchRowById(rowId);

                    if (!personData) {
                        throw new Error(`No data found for row ID ${rowId}`);
                    }

                    console.log(`✅ Fetched data for: ${personData.name}`);

                    // Fetch photo as buffer if available
                    let photoBuffer = null;
                    if (personData.imageUrl) {
                        try {
                            photoBuffer = await googleService.fetchDriveImageAsBuffer(personData.imageUrl);
                            console.log(`📷 Photo loaded for: ${personData.name}`);
                        } catch (error) {
                            console.warn(`⚠️ Could not load photo for ${personData.name}:`, error.message);
                            // Continue without photo
                        }
                    }

                    // Prepare donor data for PPTX generator
                    const donorData = {
                        name: personData.name || '',
                        reg_id: personData.registrationId || '',
                        address: personData.address || '',
                        father_husband_name: personData.fatherName || '',
                        blood_group: personData.bloodGroup || '',
                        mobile_no: personData.mobile || ''
                    };

                    // Add ID card slide (signature placeholder for now)
                    this.generator.addIdCardSlide(donorData, photoBuffer, null, {
                        includeBorder: true,
                        showPlaceholders: true
                    });

                    successCount++;
                    console.log(`✅ Added slide ${successCount}/${rowIds.length} for: ${personData.name}`);

                } catch (error) {
                    console.error(`❌ Error processing row ${rowId}:`, error.message);
                    errors.push({ rowId, error: error.message });
                    // Continue with next person
                }
            }

            if (successCount === 0) {
                throw new Error('Failed to generate any ID cards. Errors: ' + JSON.stringify(errors));
            }

            // Generate PPTX buffer
            console.log(`🎯 Generating PPTX with ${successCount} slides...`);
            const pptxBuffer = await this.generator.generatePPTXWithRetry({}, 3);

            console.log(`✅ PPTX generated successfully! Size: ${pptxBuffer.length} bytes`);

            if (errors.length > 0) {
                console.warn(`⚠️ Completed with ${errors.length} errors:`, errors);
            }

            return {
                buffer: pptxBuffer,
                successCount,
                totalCount: rowIds.length,
                errors
            };

        } catch (error) {
            console.error('❌ ID card generation failed:', error.message);
            throw error;
        }
    }

    /**
     * Get statistics about the current presentation
     */
    getStats() {
        if (!this.generator) {
            return { initialized: false };
        }
        return this.generator.getPresentationStats();
    }

    /**
     * Reset the generator
     */
    reset() {
        if (this.generator) {
            this.generator.reset();
            this.generator = null;
        }
    }
}

export default new IdCardService();
