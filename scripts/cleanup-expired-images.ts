import db from '../lib/db.js';

async function cleanupExpiredImages() {
    console.log('🧹 Cleaning up expired OpenAI image URLs...');

    // Find all image messages with OpenAI URLs
    const imageMessages = await db.chatMessage.findMany({
        where: {
            type: 'image',
            content: {
                contains: 'oaidalleapiprodscus.blob.core.windows.net'
            }
        }
    });

    console.log(`Found ${imageMessages.length} expired OpenAI image URLs`);

    if (imageMessages.length > 0) {
        // Delete them
        const result = await db.chatMessage.deleteMany({
            where: {
                id: {
                    in: imageMessages.map(m => m.id)
                }
            }
        });

        console.log(`✅ Deleted ${result.count} expired image messages`);
    } else {
        console.log('✅ No expired images found');
    }

    await db.$disconnect();
}

cleanupExpiredImages().catch(console.error);
