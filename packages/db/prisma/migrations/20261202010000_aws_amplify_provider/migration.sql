-- AlterTable
ALTER TABLE `integrations` MODIFY `provider` ENUM('vercel', 'netlify', 'railway', 'github', 'aws_amplify') NOT NULL;

